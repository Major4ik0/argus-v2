export function shotSound(ctx:AudioContext,volume:number,type:number,pan=0){
 const b=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.28),ctx.sampleRate),samples=b.getChannelData(0)
 for(let i=0;i<samples.length;i++){
  const t=i/ctx.sampleRate
  samples[i]=((Math.random()-.5)*Math.exp(-t*40)+.38*Math.sin(t*(950-type*120)*Math.exp(-t*2))*Math.exp(-t*18))*volume
 }
 const source=ctx.createBufferSource();source.buffer=b
 if(pan&&ctx.createStereoPanner){
  const stereo=ctx.createStereoPanner();stereo.pan.value=pan
  source.connect(stereo);stereo.connect(ctx.destination)
 }else source.connect(ctx.destination)
 source.start()
}

export function cue(ctx:AudioContext,volume:number,hz:number,seconds:number){
 const o=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime
 o.type="triangle";o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*.31,t+seconds)
 gain.gain.setValueAtTime(volume*.52,t);gain.gain.exponentialRampToValueAtTime(.00001,t+seconds)
 o.connect(gain);gain.connect(ctx.destination);o.start();o.stop(t+seconds)
}
