type WindowsHint = { platform?: string; getHighEntropyValues?: (keys: string[]) => Promise<{ platformVersion?: string }> }

export function desktopEligible(agent: string, version?: string) {
  if (/Android|Mobile|iPhone|iPad|IEMobile/i.test(agent)) return false
  if (/Windows NT 6\.1\b/i.test(agent)) return true
  return /Windows NT 10\.0\b/i.test(agent) && !(version && /^\d+\./.test(version) && parseInt(version, 10) >= 13)
}

export async function platformAvailable(browser: Navigator & { userAgentData?: WindowsHint }) {
  if (!desktopEligible(browser.userAgent)) return false
  const hints = browser.userAgentData
  if (hints?.platform && hints.platform !== 'Windows') return false
  let version: string | undefined
  try { version = (await hints?.getHighEntropyValues?.(['platformVersion']))?.platformVersion }
  catch { /* Older and privacy-restricted browsers expose only the user agent. */ }
  return desktopEligible(browser.userAgent, version)
}
