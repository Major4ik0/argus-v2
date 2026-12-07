import { ageOf, chooseTradition, daysPerYear, isAdult, ticksPerDay, traditionEffects, traditions } from './society.ts'
import type { Tradition } from './society.ts'
import { portLabel } from './sailing.ts'
import { buildingName, capacity, improvement, personName, phase, professions, resourceNames, toolLabel, traitEffects, traits } from './industry.ts'
import type { Building, Profession, Trait } from './industry.ts'
import { reach, size, stateName, villageName } from './world.ts'
import type { Settler, Village, World } from './world.ts'

export function date(tick: number) {
  const days = Math.floor(tick / ticksPerDay)
  return `Год ${Math.floor(days / daysPerYear)} · День ${days % daysPerYear}`
}

export function assignable(building: Building) {
  return building.work > 0 || ['farm', 'mine', 'workshop', 'forge'].includes(building.kind)
}

type Selection =
  | { kind: 'person'; id: number }
  | { kind: 'building'; at: number }
  | { kind: 'village'; id: number }

function action(text: string, key: string, value: string) {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = text
  button.dataset[key] = value
  return button
}

export function inspector(panel: HTMLElement, editor: HTMLDialogElement, dirty: () => void) {
  let world: World | undefined
  let selection: Selection | undefined
  let signature = ''
  let editing: number | undefined
  const title = document.createElement('strong')
  const description = document.createElement('span')
  const buttons = document.createElement('div')
  buttons.className = 'li-inspect-actions'
  panel.append(title, description, buttons, action('Закрыть', 'inspectClose', '1'))

  const form = editor.querySelector('form')!
  const profession = form.elements.namedItem('profession') as HTMLSelectElement
  const trait = form.elements.namedItem('trait') as HTMLSelectElement
  const workplace = form.elements.namedItem('workplace') as HTMLSelectElement
  const health = form.elements.namedItem('health') as HTMLInputElement
  const effects = editor.querySelector('.li-trait-effect')!
  for (const [id, label] of Object.entries(professions)) profession.add(new Option(label, id))
  for (const [id, label] of Object.entries(traits)) trait.add(new Option(label, id))
  trait.addEventListener('change', () => { effects.textContent = traitEffects[trait.value as Trait] })
  editor.querySelector('[data-cancel]')!.addEventListener('click', () => editor.close())
  form.addEventListener('submit', event => {
    event.preventDefault()
    const person = world?.people.find(p => p.id === editing)
    if (!world || !person) { editor.close(); return }
    const at = workplace.value === '' ? null : Number(workplace.value)
    if (at !== null && (!world.houses.some(b => b.at === at && b.village === person.village && assignable(b)) ||
        !reach(world, person.at, 34, point => point === at))) {
      effects.textContent = 'Рабочее место недоступно. Выбери другое или оставь автовыбор.'
      return
    }
    person.profession = profession.value as Profession
    person.trait = trait.value as Trait
    person.health = Math.max(1, Math.min(100, Number(health.value)))
    person.assigned = at
    person.route = []
    person.work = null
    dirty()
    editor.close()
  })

  function select(next?: Selection) {
    selection = next
    signature = ''
  }

  panel.addEventListener('click', event => {
    const button = (event.target as HTMLElement).closest('button')
    if (!button || !world) return
    if (button.dataset.inspectClose) select()
    if (button.dataset.tradition && selection?.kind === 'village' && Object.hasOwn(traditions, button.dataset.tradition)) {
      const current = selection.id
      const village = world.villages.find(v => v.id === current)
      if (village && (!village.culture || village.culture.knowledge === 0 ||
          window.confirm('Сменить традицию? Накопленные знания этой традиции будут сброшены.')) &&
          chooseTradition(world, village, button.dataset.tradition as Tradition)) dirty()
    }
    if (button.dataset.inspectPerson) select({ kind: 'person', id: Number(button.dataset.inspectPerson) })
    if (button.dataset.inspectBuilding) select({ kind: 'building', at: Number(button.dataset.inspectBuilding) })
    if (button.dataset.inspectVillage) select({ kind: 'village', id: Number(button.dataset.inspectVillage) })
    if (button.dataset.inspectPriority) {
      const building = world.houses.find(b => b.at === Number(button.dataset.inspectPriority))
      if (building?.work) { building.priority = !building.priority; dirty() }
    }
    if (button.dataset.inspectEdit) {
      const p = world.people.find(item => item.id === Number(button.dataset.inspectEdit))
      if (!p) return
      editing = p.id
      editor.querySelector('h2')!.textContent = `Изменить жителя · ${personName(p)}`
      profession.value = p.profession
      trait.value = p.trait
      health.value = String(p.health)
      effects.textContent = traitEffects[p.trait]
      workplace.replaceChildren(new Option('По профессии или автовыбор', ''))
      for (const building of world.houses) {
        if (building.village === p.village && assignable(building)) {
          workplace.add(new Option(`${buildingName(building)} · ${building.at % size}, ${Math.floor(building.at / size)}`, String(building.at)))
        }
      }
      workplace.value = p.assigned === null ? '' : String(p.assigned)
      editor.showModal()
    }
  })

  function villageCard(next: World, v: Village) {
    const people = next.people.filter(p => p.village === v.id)
    const buildings = next.houses.filter(b => b.village === v.id)
    title.textContent = villageName(v.id)
    description.textContent = `${stateName(v.state)} · ${phase(next, v)} Население ${people.length}/${buildings.reduce((n, b) => n + capacity(b), 0)} · еда ${v.food} · дерево ${v.wood} · камень ${v.stone} · руда ${v.ore} · самоцветы ${v.gem}`
    if (v.culture) description.textContent += ` · Традиция «${traditions[v.culture.kind]}», знания ${v.culture.knowledge}/100. ${v.culture.knowledge >= 24 ? traditionEffects[v.culture.kind] : 'Бонус откроется при 24 знаниях.'}`
    const key = `v${v.id}:${v.culture?.kind ?? ''}:${people.map(p => p.id)}:${buildings.map(b => `${b.at}/${b.level}/${!!b.work}`)}`
    if (signature === key) return
    buttons.replaceChildren(...[
      ...Object.entries(traditions).map(([id, name]) => {
        const button = action(name, 'tradition', id)
        button.disabled = v.culture?.kind === id
        button.title = traditionEffects[id as Tradition]
        return button
      }),
      ...buildings.map(b => action(`${buildingName(b)}${b.work ? ' · в работе' : ''}`, 'inspectBuilding', String(b.at))),
      ...people.map(p => action(personName(p), 'inspectPerson', String(p.id))),
    ])
    signature = key
  }

  function buildingCard(next: World, b: Building) {
    const deposit = next.deposits.find(d => d.at === b.deposit)
    const workers = next.people.filter(p => p.village === b.village && (p.work === b.at || p.assigned === b.at))
    let housing = ''
    if (b.kind === 'house') {
      const homes = next.houses.filter(other => other.village === b.village && capacity(other))
      const preceding = homes.slice(0, Math.max(0, homes.indexOf(b))).reduce((n, home) => n + capacity(home), 0)
      const occupants = next.people.filter(p => p.village === b.village).slice(preceding, preceding + capacity(b))
      const cost = improvement(b)
      housing = ` · уровень ${b.level} · жильцы ${occupants.length}/${capacity(b)}${occupants.length ? ' (' + occupants.map(personName).join(', ') + ')' : ''}${b.level > 0 && b.level < 3 && !b.work ? ` · улучшение: дерево ${cost.wood}, камень ${cost.stone}` : ''}`
    }
    const total = b.kind === 'house' ? [5, 7, 10][b.level] || 10 : 8
    title.textContent = buildingName(b)
    description.textContent = `${villageName(b.village)}${housing}${b.work ? ` · готовность ${Math.round((total - b.work) / total * 100)}%` : ''}${deposit ? ` · ${resourceNames[deposit.kind]}: осталось ${deposit.remaining}` : ''}${b.kind === 'mine' ? ` · шахтёры: ${workers.length ? workers.map(personName).join(', ') : 'нет'}` : ''}`
    if (b.kind === 'port' && b.level) description.textContent += portLabel(next, b)
    const key = `b${b.at}:${!!b.work}:${b.priority}`
    if (signature === key) return
    buttons.replaceChildren(action('Поселение', 'inspectVillage', String(b.village)))
    if (b.work) buttons.append(action(b.priority ? 'Снять приоритет' : 'Повысить приоритет', 'inspectPriority', String(b.at)))
    signature = key
  }

  function personCard(next: World, p: Settler) {
    const age = ageOf(next, p)
    const adult = isAdult(next, p)
    const experience = (Object.keys(p.skills) as (keyof Settler['skills'])[])
      .filter(key => p.skills[key] > 0).map(key => `${professions[key]} ${p.skills[key]}`)
    title.textContent = personName(p)
    description.textContent = `${age} лет · здоровье ${p.health}/100${next.fever[p.id] > 0 ? ' · лихорадка' : ''} · занятие: ${adult ? professions[p.job] : 'детство'} · профессия: ${professions[p.profession]} · ${traits[p.trait]} · навыки: ${experience.join(', ') || 'начальные'} · инструмент: ${p.tool ? toolLabel(p.tool) : 'нет'}`
    const nameFor = (id: number) => {
      const relative = next.people.find(item => item.id === id)
      return relative ? personName(relative) : `житель №${id}`
    }
    const children = next.people.filter(person => person.parents.includes(p.id))
    if (p.parents.length) description.textContent += ` · Родители: ${p.parents.map(nameFor).join(' и ')}`
    if (p.partner !== null) description.textContent += ` · Партнёр: ${nameFor(p.partner)}`
    if (children.length) description.textContent += ` · Дети: ${children.map(personName).join(', ')}`
    const key = `p${p.id}:${adult}`
    if (signature === key) return
    buttons.replaceChildren(action('Поселение', 'inspectVillage', String(p.village)))
    if (adult) buttons.prepend(action('Изменить жителя', 'inspectEdit', String(p.id)))
    signature = key
  }

  return {
    select,
    render(next: World) {
      world = next
      const building = selection?.kind === 'building' && next.houses.find(b => selection?.kind === 'building' && b.at === selection.at)
      const person = selection?.kind === 'person' && next.people.find(p => selection?.kind === 'person' && p.id === selection.id)
      const village = selection?.kind === 'village' && next.villages.find(v => selection?.kind === 'village' && v.id === selection.id)
      panel.hidden = !building && !person && !village
      if (building) buildingCard(next, building)
      if (person) personCard(next, person)
      if (village) villageCard(next, village)
      if (editor.open && !next.people.some(p => p.id === editing)) editor.close()
    },
  }
}
