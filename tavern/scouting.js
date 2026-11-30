'use strict';
const copy=structuredClone;
exports.create=({shuffle,tribes})=>{
 function plan(r){
  const alive=r.players.filter(p=>p.health>0),signature=alive.map(p=>p.id).sort().join('|');
  if(r.pairingRound===r.round&&r.pairingSignature===signature)return;
  const roster=[...alive],source=alive.length>1&&alive.length%2?(r.eliminated.at(-1)||alive[1]):null;
  if(source)roster.push({id:'ghost'});
  // At eight seats there are at most 105 complete matchings. Score the whole
  // schedule so an early choice cannot force the final pair into a rematch.
  // Prefer avoiding the last round, then the round before it, then the third.
  const recent=new Map(alive.map(p=>{
   const history=p.opponentHistory||{},ghostRounds=Object.values(history).filter(h=>h.ghost).map(h=>h.round);
   return [p.id,{history,ghostRound:ghostRounds.length?Math.max(...ghostRounds):undefined}];
  }));
  function penalty(p,enemy){
   if(p.id==='ghost')return [0,0,0];
   const {history,ghostRound}=recent.get(p.id),last=enemy.id==='ghost'?ghostRound:history[enemy.id]?.round;
   const ago=p.lastOpponent===enemy.id?1:Number.isInteger(last)?Math.max(1,r.round-last):null;
   return [1,2,3].map(n=>Number(ago===n));
  }
  function compare(a,b){for(let i=0;i<3;i++)if(a[i]!==b[i])return a[i]-b[i];return 0;}
  let best=null,choices=[];
  function search(queue,scheduled,score){
   if(!queue.length){const order=best?compare(score,best):-1;if(order<0){best=score;choices=[scheduled];}else if(!order)choices.push(scheduled);return;}
   if(best&&compare(score,best)>0)return;
   const [a,...rest]=queue;
   for(let i=0;i<rest.length;i++){
    const b=rest[i],left=penalty(a,b),right=penalty(b,a);
    search(rest.filter((_,j)=>j!==i),[...scheduled,[a,b]],score.map((n,j)=>n+left[j]+right[j]));
   }
  }
  search(roster,[],[0,0,0]);
  const pairs=(shuffle(r,choices)[0]||[]).map(([a,b])=>{
   if(b.id!=='ghost')return {a:a.id,b:b.id};
   const ghost=copy({id:'ghost',sourceId:source.id,name:source.name+' · призрак',hero:source.hero,powerOwner:source.powerOwner,heroPowers:source.heroPowers,tier:source.tier,board:source.board,health:0,armor:0,heroState:source.heroState||{},hs:source.hs||{},quest:source.quest,trinkets:source.trinkets,anomaly:source.anomaly,stats:{},hand:[],shop:[],place:source.place});
   return {a:a.id,b:'ghost',ghost};
  });
  r.combatPairings=pairs;r.pairingRound=r.round;r.pairingSignature=signature;
 }
 function pairs(r){plan(r);return (r.combatPairings||[]).map(pair=>[r.players.find(p=>p.id===pair.a),pair.ghost?copy(pair.ghost):r.players.find(p=>p.id===pair.b)]).filter(pair=>pair.every(Boolean));}
 function next(r,p){const pair=(r.combatPairings||[]).find(x=>x.a===p.id||x.b===p.id);if(!pair)return null;const enemy=pair.a===p.id?(pair.ghost||r.players.find(x=>x.id===pair.b)):r.players.find(x=>x.id===pair.a);return enemy?{id:enemy.sourceId||enemy.id,name:enemy.name,hero:enemy.hero,ghost:enemy.id==='ghost'}:null;}
 function remember(r,a,b){a.opponentHistory||={};a.opponentHistory[b.sourceId||b.id]={round:r.round,board:copy(b.board),hero:b.hero,tier:b.tier,name:b.name,ghost:b.id==='ghost'};}
 function composition(board){const counts={};for(const u of board){const types=(u.tribe==='all'?Object.keys(tribes):u.tribes?.length?u.tribes:[u.tribe]).filter(t=>tribes[t]);if(types.length)types.forEach(t=>counts[t]=(counts[t]||0)+1);else counts.neutral=(counts.neutral||0)+1;}
  const maximum=Math.max(0,...Object.values(counts)),leaders=Object.keys(counts).filter(t=>counts[t]===maximum);return {tribe:leaders.length===1?leaders[0]:null,count:maximum,total:board.length,mixed:leaders.length!==1};
 }
 function info(p,other){if(p.id===other.id)return {own:true,seen:true,round:null,board:copy(other.board),composition:composition(other.board)};const known=p.opponentHistory?.[other.id];if(known)return {seen:true,...copy(known)};return {seen:false,composition:composition(other.board)};}
 return {plan,pairs,next,remember,composition,info};
};
