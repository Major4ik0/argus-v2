import React, { useEffect, useState } from 'react';

const sections = {cards: 'Существа', heroes: 'Герои', spells: 'Заклинания', rules: 'Правила матча'};
const ruleFields = [
  ['seconds', 'Время на сбор, сек.', 10, 300],
  ['heroHealth', 'Общее стартовое здоровье', 1, 200, true],
  ['heroArmor', 'Общая стартовая броня', 0, 100, true],
  ['startingGold', 'Золото в первом раунде', 0, 30],
  ['maxGold', 'Предел золота за раунд', 1, 30],
  ['goldPerRound', 'Прирост золота за раунд', 0, 10],
  ['buyCost', 'Базовая цена существа', 0, 20],
  ['rollCost', 'Базовая цена обновления', 0, 20],
];
const triggers = {play: 'При розыгрыше', end: 'В конце хода', death: 'После гибели в бою'};
const effects = {self: 'Усилить себя', army: 'Усилить армию', gold: 'Дать золото'};

async function catalog(body, signal) {
  const response = await fetch('api/editor/catalog', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(body), signal,
  });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.error || data.detail || 'Запрос не выполнен.');
    error.needsLogin = response.status === 401;
    throw error;
  }
  return data;
}

function NumberField({ label, min, max, value, onChange, optional = false }) {
  return <label>{label}<input type="number" min={min} max={max} value={value ?? ''}
    required={!optional} placeholder={optional ? 'По умолчанию для героя' : undefined}
    onChange={event => onChange(event.target.value === '' ? null : Number(event.target.value))} /></label>;
}

function AbilityField({ ability, onChange }) {
  const trigger = ability?.trigger ?? '';
  const action = ability?.action;
  return <fieldset>
    <legend>Дополнительная способность</legend>
    <div className="editor-fields">
      <label>Когда срабатывает<select value={trigger} onChange={event => {
        const next = event.target.value;
        onChange(next ? {trigger: next, action: next === 'death' ? 'army' : action || 'self', attack: 1, health: 1, amount: 1} : null);
      }}>
        <option value="">Без дополнительной способности</option>
        {Object.entries(triggers).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select></label>
      {ability && <>
        <label>Эффект<select value={action} onChange={event => onChange({attack: 1, health: 1, amount: 1, ...ability, action: event.target.value})}>
          {Object.entries(effects).filter(([id]) => trigger !== 'death' || id === 'army').map(([id, label]) =>
            <option key={id} value={id}>{label}</option>)}
        </select></label>
        {action === 'gold' ?
          <NumberField label="Золото" min={1} max={20} value={ability.amount ?? 1}
            onChange={amount => onChange({...ability, amount})} /> :
          <>
            <NumberField label="Прибавка к атаке" min={0} max={99} value={ability.attack ?? 1}
              onChange={attack => onChange({...ability, attack})} />
            <NumberField label="Прибавка к здоровью" min={0} max={99} value={ability.health ?? 1}
              onChange={health => onChange({...ability, health})} />
          </>}
      </>}
    </div>
    {ability && <p className="editor-note">{TAVERN_GAME_SETTINGS.abilityText(ability)}</p>}
  </fieldset>;
}

function fileData(file) {
  return new Promise((resolve, reject) => {
    if (file.size > 1024 * 1024) {
      reject(new Error('Размер изображения должен быть до 1 МБ.'));
      return;
    }
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      reject(new Error('Выберите PNG, JPEG или WebP.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Не удалось открыть выбранное изображение.'));
    reader.readAsDataURL(file);
  });
}

function statusFromError(error) {
  return {message: error.message, error: true, needsLogin: error.needsLogin};
}

const tribeName = (id, data) => data.tribes?.[id]?.name || ({neutral:'Нейтральное',all:'Все типы'}[id] ?? id);
const parameterNames = {a:'Атака',h:'Здоровье',attack:'Атака',health:'Здоровье',amount:'Количество',count:'Количество',gold:'Золото',maxGold:'Максимум золота',targets:'Цели',repeats:'Повторы',cost:'Стоимость',multiplier:'Множитель',tier:'Уровень',damage:'Урон'};
function parameterLabel(key) {
  if (key.startsWith('gold') && key.length > 4) {
    const name=key[4].toLowerCase()+key.slice(5);
    return (parameterNames[name] || name)+' · золотая';
  }
  return parameterNames[key] || key;
}

function NativeParameters({ value, change }) {
  const groups = [['params','Общие параметры'],['normalParams','Обычная карта'],['goldParams','Золотая карта']]
    .filter(([id]) => Object.values(value[id] || {}).some(Number.isInteger));
  if (!groups.length) return null;
  return <div className="native-parameters"><h3>Числовые параметры способности</h3>
    <p className="editor-note">Значения обновляют эффект карты. Переключите предпросмотр, чтобы проверить обычную и золотую версии.</p>
    {groups.map(([id,label]) => <fieldset key={id}><legend>{label}</legend><div className="editor-fields">
      {Object.entries(value[id]).filter(([,n])=>Number.isInteger(n)).map(([key,n])=>
        <NumberField key={key} label={parameterLabel(key)} value={n} min={Math.min(0,n)} max={Math.max(99,n)}
          onChange={next=>change(id,{...value[id],[key]:next})} />)}
    </div></fieldset>)}
  </div>;
}

function Preview({ group, entry, fields, art, data, golden, setGolden }) {
  const value={...entry,...fields};
  const portrait=art===null?(golden?entry.originalGoldenArt||entry.originalArt:entry.originalArt):art??(golden?entry.goldenArt||entry.art:entry.art);
  const multiplier=golden&&group==='cards'?2:1;
  const ability=TAVERN_GAME_SETTINGS.abilityText(value.editorAbility,golden);
  return <aside className="editor-panel preview-panel">
    <h2>Предпросмотр</h2>
    {group==='cards'&&<div className="preview-switch"><button type="button" aria-pressed={!golden} onClick={()=>setGolden(false)}>Обычная</button><button type="button" aria-pressed={golden} onClick={()=>setGolden(true)}>Золотая</button></div>}
    <article className={'preview-card '+(golden&&group==='cards'?'golden':'')} style={{'--card-accent':data.tribes?.[value.tribe]?.color||'#ccc19d'}}>
      <div className="preview-picture">{portrait?<img src={portrait} alt={value.name}/>:<span>✦</span>}
        {group==='cards'&&<b className="preview-level">★ {value.tier}</b>}
        {group==='spells'&&<b className="preview-level">🪙 {value.cost}</b>}
      </div>
      <h3>{value.name||'Название карты'}</h3>
      <div className="preview-description">{group==='cards' ? TAVERN_GAME_SETTINGS.effectDescription(entry.baseEffect,value,golden) : value.editorText??entry.text}{ability&&<p>{ability}</p>}</div>
      {group==='cards'&&<><div className="preview-type">{tribeName(value.tribe,data)}</div><div className="preview-stats"><b>⚔ {value.attack*multiplier}</b><b>♥ {value.health*multiplier}</b></div></>}
      {group==='heroes'&&<div className="preview-stats"><b>◇ {value.armor}</b><b>♥ {value.health}</b></div>}
    </article>
    {group==='cards'&&<div className="preview-keywords">{(value.keywords||[]).map(id=><span key={id}>{data.keywords[id]||id}</span>)}</div>}
    <small className="editor-note">ID: {entry.id}</small>
  </aside>;
}

function ItemFields({ group, section, entry, fields, change, catalogData, art, changeArt, report, golden }) {
  const value = {...entry, ...fields};
  const number = (id, label, min, max) => <NumberField label={label} min={min} max={max}
    value={value[id]} onChange={next => change(id, next)} />;
  const keywords = value.keywords || [];
  const textField = group==='cards'&&golden?'editorGoldenText':'editorText';
  const defaultText = group==='cards' ? TAVERN_GAME_SETTINGS.effectDescription(entry.baseEffect,{...value,[textField]:null},golden) : entry.text;
  return <>
    {section === 'basic' && <>
    {group==='cards'&&<div className="rotation-control"><span>{entry.canRotate?'Участие в ротации таверны':'Специальная карта вне обычного пула'}</span>
      {entry.canRotate&&<label><input type="checkbox" checked={!value.season15Rotated} onChange={event=>change('season15Rotated',!event.target.checked)}/> В игре</label>}</div>}
    <div className="editor-fields">
      <label>Название<input value={value.name} maxLength={100} required onChange={event => change('name', event.target.value)} /></label>
      {group === 'cards' && <>
        {number('attack', 'Атака', 0, 999)}
        {number('health', 'Здоровье', 1, 999)}
        {number('tier', 'Уровень таверны', 1, 7)}
        {Number.isInteger(entry.activationCost)&&number('activationCost','Цена активации',0,30)}
        <label>Тип<select value={value.tribe ?? 'neutral'} onChange={event => change('tribe', event.target.value)}>
          <option value="neutral">Нейтральное</option><option value="all">Все типы</option>
          {Object.entries(catalogData.tribes).map(([id, tribe]) => <option key={id} value={id}>{tribe.name}</option>)}
        </select></label>
      </>}
      {group === 'heroes' && <>
        {number('health', 'Стартовое здоровье', 1, 200)}
        {number('armor', 'Стартовая броня', 0, 100)}
        {!entry.passive&&number('cost','Цена силы героя',0,30)}
      </>}
      {group === 'spells' && number('cost', 'Цена заклинания', 0, 30)}
      {group === 'spells'&&[['a','Прибавка к атаке'],['h','Прибавка к здоровью'],['amount','Количество']].filter(([id])=>Number.isInteger(entry[id])).map(([id,label])=><NumberField key={id} label={label} min={Math.min(0,entry[id])} max={Math.max(99,entry[id])} value={value[id]} onChange={next=>change(id,next)}/>)}
    </div>
    {group !== 'heroes' && <fieldset>
      <legend>{group==='cards'?(golden?'Описание золотой карты':'Описание обычной карты'):'Описание на карте'}</legend>
      <label>Свой текст<textarea rows={2} maxLength={600} value={value[textField] ?? ''} placeholder={defaultText}
        onChange={event => change(textField, event.target.value || null)} /></label>
    </fieldset>}
    </>}
    {section === 'abilities' && group === 'cards' && <>
      <fieldset><legend>Боевые свойства</legend><div className="editor-fields">
        {Object.entries(catalogData.keywords).map(([id, label]) => <label key={id}>
          <input type="checkbox" checked={keywords.includes(id)} onChange={event =>
            change('keywords', event.target.checked ? [...keywords, id] : keywords.filter(key => key !== id))} />{label}
        </label>)}
      </div></fieldset>
    </>}
    {section === 'extra' && group === 'cards' && <AbilityField ability={value.editorAbility} onChange={next => change('editorAbility', next)} />}
    {section === 'parameters' && <>
      <NativeParameters value={value} change={change}/>
    </>}
    {section === 'art' && <fieldset>
      <legend>Иллюстрация</legend>
      <p className="editor-note">PNG, JPEG или WebP · до 1 МБ</p>
      <label>Новый файл<input type="file" accept="image/png,image/jpeg,image/webp" onChange={async event => {
        const file = event.target.files?.[0];
        if (!file) return;
        try { changeArt(await fileData(file)); }
        catch (error) { report(error.message); }
      }} /></label>
      {(art || entry.overrides.art) && art !== null && <button type="button" onClick={() => changeArt(null)}>Вернуть исходную иллюстрацию</button>}
    </fieldset>}
  </>;
}

export function Editor() {
  const [group, setGroup] = useState('cards');
  const [response, setResponse] = useState(null);
  const [reload, setReload] = useState(0);
  const [selected, setSelected] = useState('');
  const [query, setQuery] = useState('');
  const [tribe,setTribe] = useState('');
  const [tier,setTier] = useState('');
  const [availability,setAvailability] = useState('all');
  const [fields, setFields] = useState({});
  const [art, setArt] = useState(undefined);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null);
  const [section, setSection] = useState('basic');
  const [golden, setGolden] = useState(false);
  const [page, setPage] = useState(0);
  const [compact, setCompact] = useState(false);
  const [pageSize, setPageSize] = useState(() => Math.max(2, Math.min(9, Math.floor((window.innerHeight - 340) / 55))));
  useEffect(() => {
    const resize = () => setPageSize(Math.max(2, Math.min(9, Math.floor((window.innerHeight - 340) / 55))));
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  const change = (field, value) => setFields(current => ({...current, [field]: value}));
  const discardDraft = () => { setFields({}); setArt(undefined); };
  useEffect(() => {
    const controller = new AbortController();
    catalog({group}, controller.signal).then(setResponse).catch(error => {
      if (!controller.signal.aborted) setStatus(statusFromError(error));
    });
    return () => controller.abort();
  }, [group, reload]);
  const entries = response?.entries || [];
  const entry = entries.find(item => item.id === selected);
  const search = query.trim().toLowerCase();
  const results = entries.filter(item => (item.name.toLowerCase().includes(search) || item.id.toLowerCase().includes(search)) &&
    (group!=='cards'||(!tribe||item.tribe===tribe||item.tribes?.includes(tribe))&&(!tier||item.tier===Number(tier))) &&
    (availability==='all'||availability==='edited'&&Object.keys(item.overrides).length>0||availability==='active'&&item.active||availability==='inactive'&&!item.active));
  const hasDraft = Object.keys(fields).length > 0 || art !== undefined;
  const totalPages = Math.max(1, Math.ceil(results.length / pageSize));
  const currentPage = Math.min(page, totalPages - 1);
  const visible = results.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
  const canEditParameters = entry && ['params','normalParams','goldParams'].some(key => Object.values(entry[key] || {}).some(Number.isInteger));
  const editSections = [['basic','Характеристики'], ...(group === 'cards' ? [['abilities','Боевые свойства'],['extra','Эффект']] : []), ...(canEditParameters ? [['parameters','Параметры']] : []), ['art','Иллюстрация']];
  const allowNavigation=()=>!hasDraft||window.confirm('Отменить несохранённые изменения?');
  useEffect(() => { setPage(0); }, [query, tribe, tier, availability, group, pageSize]);
  useEffect(()=>{
    if (!response || group === 'rules' || hasDraft || results.some(item => item.id === selected)) return;
    const next = results[0]?.id || '';
    if (next !== selected) { setSelected(next); setSection('basic'); setGolden(false); }
  },[response,group,selected,query,tribe,tier,availability,hasDraft]);
  useEffect(()=>{
    if(!hasDraft)return;
    const prevent=event=>{event.preventDefault();event.returnValue='';};
    window.addEventListener('beforeunload',prevent);return ()=>window.removeEventListener('beforeunload',prevent);
  },[hasDraft]);

  function switchGroup(next) {
    if (next === group || busy || !allowNavigation()) return;
    setResponse(null); setSelected(''); setQuery(''); setStatus(null); discardDraft();
    setTribe('');setTier('');setAvailability('all');
    setGroup(next); setSection('basic'); setGolden(false); setCompact(false);
  }

  async function save(reset) {
    if (busy || (reset&&!window.confirm('Восстановить исходные настройки этой записи?'))) return;
    setBusy(true); setStatus(null);
    try {
      const saved = await catalog({
        group, id: entry?.id, revision: response.revision, save: true, reset, fields,
        art: art === null ? null : art?.split(',')[1],
      });
      setResponse(saved); discardDraft();
      setStatus({message: reset ? 'Восстановлены исходные значения.' : 'Сохранено. Изменения действуют в новых комнатах.'});
    } catch (error) {
      setStatus(statusFromError(error));
    } finally { setBusy(false); }
  }

  return <>
    <header className="editor-header"><div><a href="hub/">← К играм</a><h1>Редактор таверны</h1></div><span className="editor-note">Янтарная таверна</span></header>
    <nav className="editor-tabs" aria-label="Разделы редактора">
      {Object.entries(sections).map(([id, label]) =>
        <button type="button" key={id} disabled={busy} aria-pressed={group === id} onClick={() => switchGroup(id)}>{label}</button>)}
    </nav>
    <p className={'editor-status'+(status?.error ? ' editor-error' : '')} role="status">{status?.message || (!response ? 'Загрузка…' : '')}</p>
    {status?.needsLogin && <a href="editor-login">Подтвердить пароль</a>}
    {status?.error && !status.needsLogin && <button type="button" disabled={busy} onClick={() => {
      setResponse(null); setStatus(null); discardDraft(); setReload(value => value + 1);
    }}>Обновить данные</button>}
    {response && <div className={group === 'rules' ? 'rules-layout' : 'editor-grid'+(compact?' catalog-hidden':'')}>
      {group !== 'rules' && <aside className="editor-panel catalog-panel">
        <div className="catalog-heading"><h2>Каталог</h2><button className="mobile-only" type="button" onClick={()=>setCompact(true)}>К настройкам →</button></div>
        <label><input aria-label="Поиск карты" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Найти карту…" /></label>
        {group==='cards'&&<div className="filter-fields"><select aria-label="Тип существа" value={tribe} onChange={event=>setTribe(event.target.value)}><option value="">Все типы</option><option value="neutral">Нейтральные</option><option value="all">Все расы</option>{Object.entries(response.tribes).map(([id,t])=><option key={id} value={id}>{t.name}</option>)}</select><select aria-label="Уровень" value={tier} onChange={event=>setTier(event.target.value)}><option value="">Все уровни</option>{[1,2,3,4,5,6,7].map(n=><option key={n}>{n}</option>)}</select></div>}
        <select aria-label="Статус карты" value={availability} onChange={event=>setAvailability(event.target.value)}><option value="all">Все карты</option><option value="edited">Изменённые</option>{group==='cards'&&<><option value="active">В ротации</option><option value="inactive">Вне ротации</option></>}</select>
        <div className="catalog-count">{results.length} / {entries.length} карт</div>
        <ul className="editor-list">
          {visible.map(item => <li key={item.id}><button type="button" disabled={busy} aria-pressed={selected === item.id}
            onClick={() => {if(selected===item.id){setCompact(true);return;}if(allowNavigation()){setSelected(item.id); setSection('basic'); setGolden(false); discardDraft(); setStatus(null);setCompact(true);}}}>
              {item.art&&<img src={item.art} alt="" loading="lazy"/>}<span><strong>{item.name}</strong><small>{group==='cards'?tribeName(item.tribe,response)+' · '+item.tier:group==='heroes'?item.powerTitle:item.subtype||'Заклинание'}</small></span>{Object.keys(item.overrides).length>0&&<i title="Изменена">●</i>}</button></li>)}
        </ul>
        {!results.length && <p>Совпадений нет.</p>}
        <div className="catalog-pagination"><button type="button" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)} aria-label="Предыдущая страница">←</button><span>{currentPage+1} / {totalPages}</span><button type="button" disabled={currentPage+1>=totalPages} onClick={()=>setPage(currentPage+1)} aria-label="Следующая страница">→</button></div>
      </aside>}
      {group === 'rules' || entry ? <form key={`form:${group}:${entry?.id ?? 'rules'}`} className="editor-panel edit-form" onSubmit={event => {event.preventDefault(); save(false);}}>
        <div className="selection-heading"><button className="mobile-only" type="button" onClick={()=>setCompact(false)}>← Каталог</button><div><small>{group==='rules'?'Настройки игры':'Редактируется'}</small><h2>{fields.name??entry?.name??sections.rules}</h2></div></div>
        {group !== 'rules' && <nav className="detail-tabs" aria-label="Настройки карты">{editSections.map(([id,label])=><button type="button" key={id} aria-pressed={section===id} onClick={()=>setSection(id)}>{label}</button>)}</nav>}
        <div className="form-content">
        {group === 'rules' ? <>
          <p className="editor-note">Индивидуальные настройки героя имеют приоритет. Пустое поле здоровья или брони сохраняет значения из каталога.</p>
          <div className="editor-fields">
            {ruleFields.map(([id, label, min, max, optional]) => <NumberField key={id} label={label} min={min} max={max}
              optional={optional} value={Object.hasOwn(fields, id) ? fields[id] : response.rules[id]} onChange={next => change(id, next)} />)}
          </div>
        </> : <ItemFields group={group} section={section} entry={entry} fields={fields} change={change} golden={golden}
          catalogData={response} art={art} changeArt={setArt} report={message => setStatus({message, error: true})} />}
        </div>
        <div className="editor-actions">
          <span className="draft-label">{hasDraft?'Есть несохранённые изменения':'Все изменения сохранены'}</span>
          <button type="submit" disabled={busy || !hasDraft}>Сохранить</button>
          <button type="button" disabled={busy||!hasDraft} onClick={discardDraft}>Отменить</button>
          <button type="button" disabled={busy} onClick={() => save(true)}>Сбросить к исходным</button>
        </div>
      </form> : <p className="editor-panel">Выберите запись из списка.</p>}
      {group!=='rules'&&entry&&<Preview key={`preview:${group}:${entry.id}`} group={group} entry={entry} fields={fields} art={art} data={response} golden={golden} setGolden={setGolden}/>}
    </div>}
  </>;
}
