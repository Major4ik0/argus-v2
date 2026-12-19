import React from 'react';

const showcase = [
  ['🐺', 'Вожак леса', 'ЗВЕРЬ · УРОВЕНЬ II'],
  ['🐉', 'Древний чешуекрыл', 'ДРАКОН · УРОВЕНЬ V'],
  ['🤖', 'Медный помощник', 'МЕХАНИЗМ · УРОВЕНЬ I'],
];

export function TribeTags({ types }) {
  return <div className="tribe-tags">
    {types.map(([id, type]) => <span className="tribe-tag" key={id}><span>{type.icon}</span>{type.name}</span>)}
  </div>;
}

function CreateOptions({ seconds }) {
  const presets = new Map([[45,'быстрый стол'],[75,'обычный стол'],[120,'без спешки']]);
  if (!presets.has(seconds)) presets.set(seconds,'настройка таверны');
  const options = [...presets].sort(([a],[b])=>a-b);
  return <>
    <label className="field">
      <span>Время на сбор армии</span>
      <select name="seconds" defaultValue={seconds}>
        {options.map(([value, name])=><option key={value} value={value}>{value} сек. · {name}</option>)}
      </select>
    </label>
    <fieldset className="feature-settings">
      <legend>Правила партии</legend>
      <label><input type="radio" name="special-mode" value="anomalies" defaultChecked /> Аномалия · 10 вариантов</label>
      <label><input type="radio" name="special-mode" value="quests" /> Квесты · с 4-го хода</label>
      <small>Аномалии или квесты. Остальные режимы можно сочетать.</small>
      <label><input type="checkbox" name="buddies" /> Компаньоны · персональная кнопка</label>
      <label><input type="checkbox" name="timewarp" defaultChecked /> Хрономалии · 6-й и 9-й ходы</label>
      <label><input type="checkbox" name="trinkets" /> Аксессуары · 6-й и 9-й ходы</label>
    </fieldset>
  </>;
}

export function Home({ data, entryTab, lastName, network, onSubmit }) {
  const create = entryTab === 'create';
  const folder = network.mode === 'folder';
  return <>
    <section className="landing">
      <div className="intro">
        <div className="eyebrow">Ваш столик уже ждёт</div>
        <h1>Восемь героев.<br /><em>Одна таверна.</em></h1>
        <p>Набирайте существ, собирайте тройки и находите свою стратегию. Каждый матч — пять случайных типов и личный выбор из четырёх героев. За этим столом останется только один.</p>
        <TribeTags types={Object.entries(data.tribes)} />
        <div className="tavern-art" aria-hidden="true">
          {showcase.map(([icon, name, subtitle]) => <div className="showcase-card" key={name}>
            <span className="art-icon">{icon}</span><strong>{name}</strong><small>{subtitle}</small>
          </div>)}
        </div>
      </div>
      <form className="entry-panel" id="entry-form" key={entryTab} onSubmit={onSubmit}>
        <div className="connection-summary"><div><small>Сервер АРГУСа</small><strong>Создайте комнату или войдите по коду</strong></div></div>
        <button type="button" className="secondary tutorial-entry" data-cmd="tutorial-open">Учебный ход</button>
        <div className="tabs">
          <button type="button" className={'tab '+(create?'active':'')} data-cmd="tab" data-tab="create">Создать комнату</button>
          <button type="button" className={'tab '+(!create?'active':'')} data-cmd="tab" data-tab="join">Войти по коду</button>
        </div>
        <h2>{create?'Вечер начинается здесь':'Присоединиться к друзьям'}</h2>
        <p>{create?'Пригласите друзей в вашу локальную сеть. Остальные места займут боты.':folder?
          'Выберите ту же общую папку и введите код комнаты друга.':
          'Откройте адрес ведущего и введите код его комнаты. До восьми игроков за столом.'}</p>
        <label className="field">
          <span>Ваше имя</span>
          <input id="player-name" name="name" autoComplete="nickname" maxLength={20} placeholder="Как вас представить?" required readOnly={location.pathname.startsWith('/tavern/')} defaultValue={lastName} />
        </label>
        {create?<CreateOptions seconds={data.rules.seconds} />:<label className="field">
          <span>Код комнаты</span>
          <input id="room-input" name="code" minLength={5} maxLength={5} autoComplete="off" placeholder="Например, A7F3C" required style={{textTransform:'uppercase',letterSpacing:3}} />
        </label>}
        <button className="primary" type="submit" disabled={folder&&!network.folderReady}>
          {create?'Открыть таверну':'Занять место'} <span aria-hidden="true">→</span>
        </button>
        <p className="hint">{create?'Без регистрации. Только ваша компания.':'Ведущий должен держать игру запущенной.'}</p>
      </form>
    </section>
    <div className="feature-strip"><span><b>◈</b> Автоматические бои</span><span><b>♜</b> Пять случайных типов в матче</span><span><b>✦</b> Золотые тройки</span><span><b>⌂</b> Игра по локальной сети</span></div>
  </>;
}
