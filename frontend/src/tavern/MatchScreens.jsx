import React from 'react';
import { TribeTags } from './Home.jsx';

const features = [
  ['anomalies','Аномалии'], ['quests','Квесты'], ['trinkets','Аксессуары'],
  ['buddies','Компаньоны'], ['timewarp','Хрономалии'],
];

function HeroArt({ hero, full = false }) {
  const size = full?'hero-art full-card':'hero-art';
  if (!hero.image)
    return <span className={size+' hero-art-symbol'} aria-hidden="true">{hero.icon||'✦'}</span>;
  return <img className={size} src={(full&&hero.cardImage)||hero.image} alt={hero.name} loading="lazy" />;
}

export function Lobby({ match, tribes, hero }) {
  const isHost = match.host === match.me.id;
  const allChosen = match.players.every(player=>player.hero);
  const title = !isHost?'Ожидаем ведущего…':allChosen?'Начать сражение →':'Ждём выбора героев…';
  return <section className="room-wrap">
    <div className="room-heading">
      <div><div className="eyebrow">Личный выбор · 4 из {match.totalHeroes} героев</div><h1>Выберите одного из четырёх</h1>
        <p>Ваша четвёрка зарезервирована. Соперникам выпадут другие герои.</p></div>
      <div className="room-code"><div><small>КОД КОМНАТЫ</small><strong>{match.code}</strong></div>
        <button className="text-button" data-cmd="copy-code">Копировать ⧉</button></div>
    </div>
    <div className="match-tribes">
      <div className="eyebrow">Типы существ в этом матче · {match.activeTribes.length} из {Object.keys(tribes).length}</div>
      <TribeTags types={match.activeTribes.map(id=>[id,tribes[id]])} />
      <p>Один набор для всех игроков. Нейтральные существа доступны при любом наборе типов.</p>
    </div>
    <div className="lobby-features">
      <strong>Режим партии</strong>
      {features.map(([id,label])=>{
        const enabled=!!match.features?.[id];
        return <button key={id} className={'tool '+(enabled?'active':'')} aria-pressed={enabled} data-cmd="toggle-feature" data-feature={id} disabled={!isHost}>{label}: {enabled?'включены':'выключены'}</button>;
      })}
      <small>Аномалии или квесты — один режим на матч. Компаньоны, хрономалии и аксессуары включаются независимо.</small>
    </div>
    <div className="lobby-grid">
      <div className="hero-grid">
        {match.heroOptions.map(option=>{
          const chosen=match.me.hero===option.id;
          return <button className={'hero-card '+(chosen?'chosen':'')} key={option.id} data-action="hero" data-hero={option.id} aria-pressed={chosen}>
            <HeroArt hero={option} full /><strong>{option.name}</strong>
            <span className="hero-title">{option.title} · {option.passive?'пассивная':option.cost+' 🪙'}</span>
            <p>{option.text}</p>{option.adapted&&<span className="local-rule">Локальная сила</span>}
          </button>;
        })}
      </div>
      <aside className="lobby-aside">
        <div className="section-label"><span>ЗА СТОЛОМ</span><span>{match.players.length} / 8</span></div>
        {match.players.map(player=><div className="member" key={player.id}>
          <span className="avatar">{player.hero?<HeroArt hero={hero(player.hero)} />:'?'}</span>
          <span>{player.name}{player.id===match.me.id?' · вы':''}<small>{player.hero?hero(player.hero).name:'Выбирает героя…'}{player.id===match.host?' · ведущий':''}</small></span>
        </div>)}
        {Array.from({length:Math.max(0,8-match.players.length)},(_,i)=><div className="member empty-seat" key={i}>
          <span className="avatar">○</span><span>Свободное место<small>Бот выберет из своей четвёрки</small></span>
        </div>)}
        <button className="primary" data-action="start" disabled={!isHost||!allChosen}>{title}</button>
        <p className="hint">{match.seconds} секунд на ход. Друзья должны войти до начала матча.</p>
        <p className="hint">{match.ranked?'Рейтинговый матч':'Тренировка с ботами · без рейтинга'}</p>
        <button className="text-button leave-button" data-cmd="leave">Покинуть комнату</button>
      </aside>
    </div>
  </section>;
}

export function Finished({ match, hero, ratingDelta }) {
  const winner=match.players.find(player=>player.id===match.winner);
  const players=[...match.players].sort((a,b)=>(a.place||1)-(b.place||1));
  return <section className="finished">
    <div className="eyebrow">Стол закрыт · {match.round} раундов</div>
    <div className="winner-icon">{winner?hero(winner.hero).icon:'✦'}</div>
    <h1>{winner?winner.name+' побеждает':'Ничья за последним столом'}</h1>
    <p>{winner?hero(winner.hero).name+' · чемпион янтарной таверны':'Все герои пали в одном раунде.'}</p>
    <div className="finish-list">
      {players.map(player=><div className="finish-row" key={player.id}>
        <span className="rank">{player.place||'—'}.</span><span className="avatar"><HeroArt hero={hero(player.hero)} /></span>
        <span className="name">{player.name}{player.id===match.me.id?' · вы':''}</span><small>{player.bot?'Бот':hero(player.hero).name}</small>
      </div>)}
    </div>
    <p className="rating-finish-note">{match.ranked ? <>Ваш результат: <b>{ratingDelta}</b> к рейтингу. Итоги учитываются после завершения всей партии.</> : 'Тренировочный матч с ботами · без рейтинга.'}</p>
    <button className="secondary" data-cmd="leaderboard">🏆 Открыть рейтинг компании</button>
    <button className="primary" data-cmd="new-match">Ещё один вечер в таверне →</button>
  </section>;
}
