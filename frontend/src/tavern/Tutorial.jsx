import React, { useEffect, useRef, useState } from 'react';

const steps=[
  {title:'Купите существо', description:'Вы начинаете с 3 золотых. Купите существо в таверне, чтобы переместить его в руку.', gold:3, zone:'Таверна', action:'Купить за 3 золота'},
  {title:'Выставьте существо', description:'В матче можно нажать на карту в руке или перетащить её на поле.', gold:0, zone:'Рука', action:'Разыграть существо'},
  {title:'Начните бой', description:'Существа атакуют автоматически. В одиночной игре кнопка «Готов к бою» начинает бой. В сетевой игре бой начинается по таймеру.', gold:0, zone:'Ваше поле', action:'Готов к бою'},
  {title:'Начните следующий раунд', description:'После боя армия возвращается на поле. С новым золотом можно покупать карты, обновлять или улучшать таверну. Три одинаковых обычных существа собираются в одну золотую карту.', gold:4, zone:'Ваше поле', action:'Завершить обучение'}
];

export function Tutorial({ sample, portrait, onComplete, onClose }) {
  const [index,setIndex]=useState(0);
  const next=useRef(null);
  const step=steps[index];
  useEffect(()=>next.current?.focus({preventScroll:true}),[index]);
  return <>
    <div className="modal-head"><h2>Учебный ход</h2><button className="close" type="button" aria-label="Закрыть" onClick={onClose}>×</button></div>
    <p className="tutorial-progress" role="status">Шаг {index+1} из {steps.length} · Золото: {step.gold}</p>
    <h3>{step.title}</h3>
    <p>{step.description}</p>
    <div className="tutorial-stage">
      <span className="tutorial-zone">{step.zone}</span>
      {portrait&&<img src={portrait} alt="" />}
      <strong>{sample?.name||'Учебное существо'}</strong>
      {sample&&<span>{sample.attack} атака · {sample.health} здоровья</span>}
    </div>
    <div className="tutorial-actions">
      <button className="primary" type="button" ref={next}
        onClick={()=>index===steps.length-1?onComplete():setIndex(index+1)}>{step.action}</button>
      {index>0&&<button className="secondary" type="button" onClick={()=>setIndex(index-1)}>Назад</button>}
      <button className="text-button" type="button" onClick={onClose}>Выйти из обучения</button>
    </div>
  </>;
}
