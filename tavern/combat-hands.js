'use strict';
// Store changes once rather than copying ten cards into every animation frame.
exports.record=players=>{
 const histories=players.map(()=>[]),fingerprints=players.map(()=>null);
 function capture(){return players.map((p,side)=>{const hand=p.hand||[],fingerprint=JSON.stringify(hand);if(fingerprint!==fingerprints[side]){fingerprints[side]=fingerprint;histories[side].push(structuredClone(hand));}return histories[side].length-1;});}
 return {capture,histories};
};
// A battle is shared by two players; a client receives only its own hand.
exports.privateView=combat=>{
 if(!combat?.handHistorySides)return combat;
 const side=combat.side===1?1:0;
 const {handHistorySides,...result}=combat;
 return {...result,handHistory:combat.handHistory[side]||[],finalHandIndex:combat.finalHandIndex?.[side],frames:combat.frames?.map(frame=>({...frame,handIndex:Array.isArray(frame.handIndex)?frame.handIndex[side]:frame.handIndex}))};
};
