const startArgusZip = (() => {
  const descriptor = document.documentElement.dataset
  const base = "https://argus-game.invalid/"
  const entry = new URL(descriptor.entry.split("/").map(encodeURIComponent).join("/"), base)
  const nativeFetch = window.fetch.bind(window)
  const localModules = new Map()
  const objectUrls = new Map()
  const replies = new Map()
  let sequence = 0

  const connection = new Promise((resolve, reject) => {
    if (parent === window) {
      reject(new Error("Запустите игру из библиотеки."))
      return
    }
    function connected(event) {
      if (event.source !== parent || event.data?.type !== "argus-zip-connected" || !event.ports[0]) return
      clearTimeout(timeout)
      window.removeEventListener("message", connected)
      const port = event.ports[0]
      port.onmessage = ({ data }) => {
        const done = replies.get(data?.id)
        if (!done) return
        replies.delete(data.id)
        done(data)
      }
      resolve(port)
    }
    const timeout = setTimeout(() => {
      window.removeEventListener("message", connected)
      reject(new Error("Связь с библиотекой игр недоступна."))
    }, 10000)
    window.addEventListener("message", connected)
    parent.postMessage({ type: "argus-zip-ready", revision: descriptor.revision, view: descriptor.view }, "*")
  })

  async function gameFetch(input, options) {
    const url = new URL(input instanceof Request ? input.url : input, entry)
    if (url.protocol === "blob:" || url.protocol === "data:") return nativeFetch(input, options)
    if (url.origin !== entry.origin) throw new TypeError("Внешние ресурсы недоступны.")
    const method = options?.method ?? (input instanceof Request ? input.method : "GET")
    if (!["GET", "HEAD"].includes(method.toUpperCase())) throw new TypeError("Поддерживается чтение файлов игры.")
    const inline = localModules.get(url.href)
    let response
    if (inline !== undefined) {
      response = new Response(inline, { headers: { "content-type": "text/javascript" } })
    } else {
      const port = await connection
      const id = ++sequence
      const resource = await new Promise(resolve => {
        replies.set(id, resolve)
        port.postMessage({ id, path: decodeURIComponent(url.pathname.slice(1)) })
      })
      response = new Response(method.toUpperCase() === "HEAD" ? null : resource.body, {
        status: resource.status,
        headers: resource.type ? { "content-type": resource.type } : {},
      })
    }
    Object.defineProperty(response, "url", { value: url.href })
    return response
  }
  window.esmsInitOptions = { shimMode: true, fetch: gameFetch }
  window.fetch = gameFetch

  async function read(url) {
    const response = await gameFetch(url)
    if (!response.ok) throw new Error("Не удалось загрузить файл игры: " + decodeURIComponent(url.pathname))
    return response
  }

  async function asset(value, owner = entry) {
    if (!value || value.startsWith("#")) return value
    const url = new URL(value, owner)
    if (url.protocol === "blob:" || url.protocol === "data:") return url.href
    if (!objectUrls.has(url.href)) {
      const pending = read(url).then(response => response.blob()).then(blob => URL.createObjectURL(blob))
      objectUrls.set(url.href, pending)
      pending.catch(() => objectUrls.delete(url.href))
    }
    return objectUrls.get(url.href)
  }

  async function replace(text, pattern, resolve) {
    const matches = [...text.matchAll(pattern)]
    const values = await Promise.all(matches.map(resolve))
    let start = 0
    return matches.map((match, index) => {
      const prefix = text.slice(start, match.index)
      start = match.index + match[0].length
      return prefix + values[index]
    }).join("") + text.slice(start)
  }

  async function styleText(text, owner, visited = new Set()) {
    const imports = /@import\s+(?:url\(\s*(?:"([^"]*)"|'([^']*)'|([^\s)]+))\s*\)|"([^"]*)"|'([^']*)')([^;]*);/gi
    const withImports = await replace(text, imports, async match => {
      const url = new URL(match[1] ?? match[2] ?? match[3] ?? match[4] ?? match[5], owner)
      if (visited.has(url.href)) return ""
      const css = await (await read(url)).text()
      const nested = await styleText(css, url, new Set([...visited, url.href]))
      return '@import url("' + URL.createObjectURL(new Blob([nested], { type: "text/css" })) + '")' + match[6] + ";"
    })
    return replace(withImports, /url\(\s*(?:"([^"]*)"|'([^']*)'|([^\s)]+))\s*\)/gi, async match => {
      const value = await asset(match[1] ?? match[2] ?? match[3], owner)
      return 'url("' + value.replaceAll('"', "%22") + '")'
    })
  }

  async function preparePage(page) {
    const attributes = [
      ["img[src], audio[src], video[src], source[src], track[src], input[type=image][src]", "src"],
      ["video[poster]", "poster"],
      ["link[rel~=icon][href]", "href"],
    ]
    const tasks = []
    for (const [selector, name] of attributes) {
      for (const el of page.querySelectorAll(selector)) {
        tasks.push(asset(el.getAttribute(name)).then(value => {
          if (value) el.setAttribute(name, value)
        }).catch(() => el.removeAttribute(name)))
      }
    }
    for (const link of page.querySelectorAll('link[rel~="stylesheet"][href]')) {
      const owner = new URL(link.getAttribute("href"), entry)
      tasks.push(read(owner).then(response => response.text()).then(css => styleText(css, owner, new Set([owner.href])))
        .then(css => link.setAttribute("href", URL.createObjectURL(new Blob([css], { type: "text/css" }))))
        .catch(() => link.removeAttribute("href")))
    }
    for (const style of page.querySelectorAll("style")) {
      tasks.push(styleText(style.textContent, entry).then(css => { style.textContent = css }))
    }
    for (const el of page.querySelectorAll("[style]")) {
      tasks.push(styleText(el.getAttribute("style"), entry).then(css => el.setAttribute("style", css)))
    }
    await Promise.all(tasks)
  }

  const scriptTypes = new Set(["", "text/javascript", "application/javascript", "module", "importmap"])
  async function runScript(source, position) {
    const type = (source.getAttribute("type") || "").trim().toLowerCase()
    const src = source.getAttribute("src")
    if (type === "importmap") {
      const map = JSON.parse(source.textContent)
      const rewrite = (entries) => Object.fromEntries(Object.entries(entries || {}).map(([key, value]) => [
        /^(?:\.{1,2}\/|\/)/.test(key) ? new URL(key, entry).href : key,
        typeof value === "string" ? new URL(value, entry).href : value,
      ]))
      window.importShim.addImportMap({
        imports: rewrite(map.imports),
        scopes: Object.fromEntries(Object.entries(map.scopes || {}).map(([scope, entries]) => [
          new URL(scope, entry).href, rewrite(entries),
        ])),
      })
      return
    }
    if (type === "module") {
      const url = src ? new URL(src, entry) : new URL(".argus-inline-" + sequence++ + ".js", entry)
      if (!src) localModules.set(url.href, source.textContent)
      await window.importShim(url.href)
      return
    }
    const script = document.createElement("script")
    if (src) {
      script.src = await asset(src)
      await new Promise((resolve, reject) => {
        script.onload = resolve
        script.onerror = reject
        position.replaceWith(script)
      })
    } else {
      script.textContent = source.textContent
      position.replaceWith(script)
    }
  }

  // Elements created by the game can read their own package through the same authenticated channel.
  function bridgeMediaSource(Class, name = "src") {
    const property = Object.getOwnPropertyDescriptor(Class.prototype, name)
    const assignments = new WeakMap()
    Object.defineProperty(Class.prototype, name, {
      ...property,
      set(value) {
        const stamp = {}
        assignments.set(this, stamp)
        const text = String(value)
        if (!text || text.startsWith("blob:") || text.startsWith("data:")) {
          property.set.call(this, value)
          return
        }
        asset(text).then(url => {
          if (assignments.get(this) === stamp) property.set.call(this, url)
        }).catch(() => {
          if (assignments.get(this) === stamp) this.dispatchEvent(new Event("error"))
        })
      },
    })
  }

  return async function start() {
    try {
      await connection
      const page = new DOMParser().parseFromString(await (await read(entry)).text(), "text/html")
      const scripts = []
      for (const script of page.querySelectorAll("script")) {
        const type = (script.getAttribute("type") || "").trim().toLowerCase()
        if (!scriptTypes.has(type)) continue
        const position = page.createComment("game script")
        script.replaceWith(position)
        scripts.push([script, position])
      }
      await preparePage(page)
      for (const [target, original] of [[document.documentElement, page.documentElement], [document.body, page.body]]) {
        for (const attr of original.attributes) target.setAttribute(attr.name, attr.value)
      }
      document.head.replaceChildren(...page.head.childNodes)
      document.body.replaceChildren(...page.body.childNodes)
      bridgeMediaSource(HTMLImageElement)
      bridgeMediaSource(HTMLMediaElement)
      bridgeMediaSource(HTMLVideoElement, "poster")
      const deferred = []
      for (const [script, position] of scripts) {
        if (script.getAttribute("type") === "module" || (script.hasAttribute("defer") && script.hasAttribute("src"))) {
          deferred.push([script, position])
        } else {
          await runScript(script, position)
        }
      }
      for (const [script, position] of deferred) await runScript(script, position)
      document.dispatchEvent(new Event("DOMContentLoaded", { bubbles: true }))
      window.dispatchEvent(new Event("load"))
    } catch (error) {
      document.body.textContent = error instanceof Error ? error.message : "Не удалось открыть ZIP-игру."
    }
  }
})()
