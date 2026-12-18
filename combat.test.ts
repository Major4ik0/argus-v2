import {test,expect} from "bun:test"
import {Arena} from "./src/world"
import {defaults} from "./src/rules"
const keys={a:0,team:1,nick:"Test",f:0,s:0,pulse:false}
test("buy restrictions, switching, reload and freeze",()=>{
 const w=new Arena({...defaults,money:3000},0)
 w.input(2,{...keys,buy:3});const p=w.players[0]
 expect(p.gun).toBe(0)
 w.input(2,{...keys,buy:2});w.input(2,{...keys,buy:4})
 expect([p.gun,p.money,p.armor]).toEqual([2,150,100])
 w.input(2,{...keys,swap:2});expect(p.gun).toBe(0)
 w.input(2,{...keys,swap:1,pulse:true});w.tick();expect(p.shots).toBe(0)
 w.remaining-=4;w.tick();expect(p.ammo[2]).toBe(29)
 w.input(2,{...keys,reload:true})
 for(let i=0;i<42;i++)w.tick()
 expect([p.ammo[2],p.reserve[2]]).toEqual([30,89])
 p.money=8000;p.x=6;w.input(2,{...keys,buy:3});expect(p.gun).toBe(2)
 p.x=1.5;w.remaining-=21;w.input(2,{...keys,buy:3});expect(p.gun).toBe(2)
})
test("cover blocks shots, elimination awards round",()=>{
 const w=new Arena(defaults,0);w.remaining-=4
 w.input(2,keys);w.input(3,{...keys,team:2})
 const [p,t]=w.players;p.y=t.y=1.5;t.x=4.5;w.g[1][3]=1
 w.input(2,{...keys,pulse:true});w.tick();expect(t.hp).toBe(100)
 w.g[1][3]=0
 for(let n=0;n<20;n++){w.input(2,{...keys,pulse:true});w.tick()}
 expect([p.kills,t.deaths,w.score[1]]).toEqual([1,1,1])
})
test("enemy bot navigates to a firing lane",()=>{
 const w=new Arena(defaults,1)
 for(let i=0;i<1100&&!w.players[0].shots;i++){w.input(2,{...keys,team:2});w.tick()}
 expect(w.players[0].shots).toBeGreaterThan(0)
})

import {Motion} from "./src/motion"
import {maps,layout} from "./src/assets"
test("jump, no double jump, landing and crouch",()=>{
 const w=new Arena(defaults,0);w.remaining-=4
 w.input(2,{...keys,jump:true});w.tick()
 const p=w.players[0],v=p.vz
 expect(p.z).toBeGreaterThan(0)
 w.input(2,{...keys,jump:true});w.tick();expect(p.vz).toBeLessThan(v)
 for(let i=0;i<14;i++)w.tick()
 expect(p.z).toBe(0);expect(p.land).toBeGreaterThan(0)
 const motion=new Motion();motion.sample([p],100,2,false)
 w.input(2,{...keys,duck:true,f:1});w.tick()
 const sample=motion.sample([p],116,2,true)[0]
 expect(sample.crouch).toBeGreaterThan(0);expect(sample.crouch).toBeLessThan(p.crouch)
 expect(sample.aiming).toBeLessThan(1);expect(sample.stride).toBeGreaterThan(0)
 for(let i=0;i<3;i++)w.tick()
 expect(p.crouch).toBe(1)
})
test("both sites are clear and bot navigates each new district",()=>{
 for(const map of maps.slice(25)){
  const w=new Arena({...defaults,map},1)
  const {sites,grid}=layout(map)
  expect(sites.length).toBe(2)
  for(const site of sites)expect(grid[site.y][site.x]).toBe(0)
  for(let n=0;n<1000&&!w.players[0].shots;n++){w.input(2,{...keys,team:2});w.tick()}
  expect(w.players[0].shots).toBeGreaterThan(0)
 }
})

import {ground,clearShot} from "./src/terrain"
test("ramps and 3D bullet clearance",()=>{
 const g=Array.from({length:3},()=>Array(29).fill(0))
 expect(ground(29,11)).toBeCloseTo(.23)
 expect(ground(29,15)).toBeCloseTo(.46)
 expect(ground(19,15)).toBe(0)
 expect(clearShot(g,9,1.5,.35,1,0,0,12)).toBe(false)
 expect(clearShot(g,9,1.5,.5,1,0,0,12)).toBe(true)
 expect(clearShot(g,14,1.5,.96,-1,0,-.3,5)).toBe(false)
 g[1][11]=2
 expect(clearShot(g,9,1.5,1.1,1,0,0,5)).toBe(false)
 expect(clearShot(g,9,1.5,1.5,1,0,0,5)).toBe(true)
})
test("vertical aim accounts for target elevation",()=>{
 const w=new Arena({...defaults,map:"relay26"},0)
 w.remaining-=4
 w.input(2,keys);w.input(3,{...keys,team:2})
 const [p,t]=w.players
 p.x=9.5;t.x=13;p.y=t.y=5.5
 for(let x=9;x<=13;x++)w.g[5][x]=0
 w.input(2,{...keys,pulse:true});w.tick();expect(t.hp).toBe(100)
 p.flash=0
 w.input(2,{...keys,pulse:true,aim:.46/3.5});w.tick()
 expect(t.hp).toBeLessThan(100)
})

import {fuseTime,plantTime,defuseTime} from "./src/objective"
function match(){
 const w=new Arena({...defaults,map:"relay26",rounds:1},0)
 w.remaining-=4
 w.input(2,keys);w.input(3,{...keys,team:2})
 const site=w.sites[0]
 for(const p of w.players){p.x=site.x+.5;p.y=site.y+.5}
 return w
}
function hold(w:Arena,n:number,a=true,b=false){
 for(let j=0;j<n;j++){
  w.input(2,{...keys,use:a});w.input(3,{...keys,team:2,use:b});w.tick()
 }
}
test("interrupt, plant, survive round timer, defuse after attackers eliminated",()=>{
 const w=match()
 hold(w,plantTime-1);expect(w.device.site).toBeNull()
 hold(w,1,false);expect(w.device.progress).toBe(0)
 hold(w,plantTime);expect(w.state().device?.site?.label).toBe("A")
 w.players[0].hp=0;w.remaining=.01
 hold(w,defuseTime-1,false,true);expect(w.over).toBe(false)
 hold(w,1,false,true)
 expect(w.over).toBe(true);expect(w.score).toEqual([0,0,1])
})
test("detonation takes priority over a late defuse",()=>{
 const w=match()
 hold(w,plantTime);hold(w,fuseTime-defuseTime,false);hold(w,defuseTime,false,true)
 expect(w.score).toEqual([0,1,0]);expect(w.device.site).toBeNull()
})
test("stale input, motion and leaving site interrupt use, timeout favors defenders",()=>{
 const w=match()
 hold(w,12)
 for(let i=0;i<8;i++)w.tick()
 expect(w.device.progress).toBe(0)
 hold(w,10);w.input(2,{...keys,f:1,use:true});w.tick()
 expect(w.device.progress).toBe(0)
 w.players[0].x=1.5;hold(w,65);expect(w.device.site).toBeNull()
 w.remaining=.01;hold(w,1)
 expect(w.score[2]).toBe(1)
})
test("bots can plant and defuse across all districts",()=>{
 for(const map of maps.slice(25)){
  const w=new Arena({...defaults,map},1)
  w.input(2,{...keys,team:2})
  const [bot,human]=w.players
  human.x=27.5;human.y=1.5
  for(let n=0;n<1000&&!w.device.site;n++){w.input(2,{...keys,team:2});w.tick()}
  expect(w.device.site).toBeTruthy()
  bot.team=2;human.team=1;human.hp=0;w.spawn(bot)
  for(let n=0;n<fuseTime&&!w.score[2];n++){w.input(2,keys);w.tick()}
  expect(w.score[2]).toBe(1)
 }
})

test("grenade inventory, freeze, bounce and smoke expiry",()=>{
 const w=new Arena(defaults,0)
 w.input(2,{...keys,buy:6});w.input(2,{...keys,buy:6})
 const p=w.players[0]
 expect(p.money).toBe(500)
 w.input(2,{...keys,toss:1});w.tick()
 expect(p.pack[1]).toBe(1)
 w.remaining-=4
 w.input(2,{...keys,a:Math.PI,toss:1});w.tick()
 expect(p.pack[1]).toBe(0)
 w.input(2,{...keys,buy:6})
 expect(p.money).toBe(500)
 w.tick();w.tick()
 expect(w.effects.flying[0].vx).toBeGreaterThan(0)
 for(let i=0;i<30;i++)w.tick()
 expect(w.effects.flying.length).toBe(0)
 expect(w.effects.clouds.length).toBe(1)
 for(let i=0;i<200;i++)w.tick()
 expect(w.effects.clouds.length).toBe(0)
})
test("cover blocks fragmentation and flash, facing matters and armor absorbs damage",()=>{
 const w=match(),[p,t]=w.players
 p.x=1.5;t.x=4.5;p.y=t.y=1.5
 const b={x:2.5,y:1.5,z:.5,kind:0,vx:0,vy:0,vz:0,time:0,owner:p.slot,team:p.team}
 w.g[1][2]=w.g[1][4]=0;w.g[1][3]=1
 w.effects.burst(w.g,b,[t]);w.effects.burst(w.g,{...b,kind:2},[t])
 expect([t.hp,t.blind]).toEqual([100,0])
 w.g[1][3]=0
 t.a=0;w.effects.burst(w.g,{...b,kind:2},[t])
 const away=t.blind
 t.a=Math.PI;w.effects.burst(w.g,{...b,kind:2},[t])
 expect(t.blind).toBeGreaterThan(away)
 w.effects.burst(w.g,b,[t])
 const bare=t.hp
 t.hp=t.armor=100;w.effects.burst(w.g,b,[t])
 expect(t.hp).toBeGreaterThan(bare);expect(t.armor).toBeLessThan(100)
})
test("smoke breaks bot line of sight",()=>{
 const w=new Arena(defaults,1);w.remaining-=4
 w.input(2,{...keys,team:2})
 const [bot,player]=w.players
 bot.x=1.5;player.x=5.5;bot.y=player.y=1.5
 w.effects.clouds.push({x:3.5,y:1.5,z:.5,r:1.95,time:150})
 for(let i=0;i<8;i++)w.tick()
 expect(bot.shots).toBe(0)
 w.effects.clouds=[];w.tick()
 expect(bot.shots).toBe(1)
})

import {galleries,deck} from "./src/gallery"
test("both staircases reach upper floor and descend on all districts",()=>{
 for(const map of maps.slice(25))for(const x of [12.5,16.5]){
  const w=new Arena({...defaults,map},0);w.remaining-=4
  w.input(2,keys)
  const p=w.players[0],k=galleries.get(w.g)!.row
  p.x=x;p.y=k+3.45
  for(let n=0;n<21;n++){w.input(2,{...keys,a:-Math.PI/2,f:1});w.tick()}
  expect(p.lift).toBeCloseTo(deck-.46)
  expect(p.y).toBeLessThan(k+1)
  for(let n=0;n<21;n++){w.input(2,{...keys,a:Math.PI/2,f:1});w.tick()}
  expect(p.lift).toBe(0)
  expect(p.y).toBeGreaterThan(k+3)
 }
})
test("gallery floor blocks bullets, allows passage underneath and clips jumps",()=>{
 const w=match(),p=w.players[0],k=galleries.get(w.g)!.row
 p.x=14.5;p.y=k+.5
 expect(clearShot(w.g,14.5,k+.5,.96,1,0,2,.55)).toBe(false)
 expect(clearShot(w.g,14.5,k+.5,.96,0,-1,0,1.3)).toBe(true)
 expect(clearShot(w.g,14.5,k+.5,deck+.5,0,-1,0,1.7)).toBe(true)
 for(let i=0;i<20;i++){
  w.input(2,{...keys,jump:i===0,a:-Math.PI/2,f:1});w.tick()
  expect(p.lift).toBe(0);expect(p.z+.85+.46).toBeLessThanOrEqual(deck-.13+.001)
 }
 expect(p.y).toBeLessThan(k-1)
})

test("defending bot pursues a concealed upper-floor opponent",()=>{
 const w=new Arena({...defaults,map:"relay26"},1)
 w.input(2,{...keys,team:1})
 const [bot,p]=w.players,k=galleries.get(w.g)!.row
 bot.x=12.5;bot.y=k+3.5;p.x=14.5;p.y=k-.45;p.lift=deck-.46
 w.remaining-=4
 for(let n=0;n<120&&!bot.shots;n++){w.input(2,keys);w.tick()}
 expect(bot.lift).toBeGreaterThan(1)
 expect(bot.shots).toBeGreaterThan(0)
})
test("grenades land upstairs, a throw underneath hits the ceiling",()=>{
 const w=match(),p=w.players[0],k=galleries.get(w.g)!.row
 p.x=14.5;p.y=k-.45;p.lift=deck-.46
 p.pack[0]=1;w.effects.launch(p,0,0,29)
 const b=w.effects.flying[0]
 b.vx=b.vy=b.vz=0
 for(let i=0;i<20;i++)w.effects.tick(w.g,w.players)
 expect(b.z).toBeCloseTo(deck+.035)
 b.z=1.6;b.vz=.2;w.effects.tick(w.g,w.players)
 expect(b.vz).toBeLessThan(0);expect(b.z).toBeLessThan(deck-.13)
})

import {contactDistance} from "./src/terrain"
test("wall, incline and balcony impacts use first intersection",()=>{
 const w=match(),k=galleries.get(w.g)!.row
 expect(contactDistance(w.g,14.5,k+.5,.96,1,0,2,2)).toBeCloseTo((deck-.13-.96)/2)
 const g=Array.from({length:3},()=>Array(29).fill(0))
 expect(contactDistance(g,9,1.5,.23,1,0,0,6)).toBeCloseTo(2)
 g[1][10]=1
 expect(contactDistance(g,9,1.5,.23,1,0,0,6)).toBeCloseTo(1)
})
test("hit feedback uses armor, direction, headshot and actual health lost",()=>{
 const w=new Arena(defaults,0);w.remaining-=4
 w.input(2,keys);w.input(3,{...keys,team:2,nick:"East"})
 const [p,t]=w.players
 p.y=t.y=1.5;t.x=4.5;t.armor=100
 w.input(2,{...keys,pulse:true});w.tick()
 const first=w.state().combat.wounds[0]
 expect(first.amount).toBe(19);expect(first.slot).toBe(3)
 expect(Math.abs(first.angle)).toBeCloseTo(Math.PI)
 t.armor=0;t.hp=4;p.flash=0
 w.input(2,{...keys,pulse:true,aim:.08});w.tick()
 expect(w.combat.feed[0]).toMatchObject({by:"Test",victim:"East",head:true})
 expect(w.combat.wounds.length).toBe(0)
 for(let n=0;n<90;n++)w.tick()
 expect(w.combat.feed.length).toBe(0)
})
test("frag reports an elimination and a hit from the blast origin",()=>{
 const w=match(),[p,t]=w.players
 t.hp=5;p.x=1.5
 w.effects.burst(w.g,{x:t.x,y:t.y-.2,z:.4,kind:0,vx:0,vy:0,vz:0,time:0,owner:p.slot,team:p.team},w.players,w.combat)
 expect(w.combat.wounds[0].angle).toBeCloseTo(-Math.PI/2)
 expect(w.combat.wounds[0].amount).toBe(5)
 expect(w.combat.feed[0].weapon).toBe("Осколочная")
})

import {rig,intersectBody,shotDamage} from "./src/rig"
test("19 moving hitboxes, 12 distinct pistol damage values, both sides",()=>{
 const w=new Arena(defaults,1),p=w.players[0]
 Object.assign(p,{x:0,y:0,a:0,gun:2})
 const bones=rig(p).bones
 expect(bones.length).toBe(19)
 expect(new Set(bones.map(b=>b.part)).size).toBe(12)
 const values=new Set<number>()
 for(const bone of bones){
  const [x,y,z]=bone.center,part=bone.part
  const side=bone.side||1
  const lateral=part==="arm"||part==="forearm"
  const hit=lateral?intersectBody(p,0,[x,side*2,z],[0,-side,0]):intersectBody(p,0,[2,y,z],[-1,0,0])
  expect(hit?.part).toBe(part)
  expect(hit?.side).toBe(bone.side)
  const {amount}=shotDamage(28,part,0)
  values.add(amount)
  const armored=shotDamage(28,part,100)
  expect(armored.amount+armored.absorbed).toBe(amount)
  expect(armored.absorbed>0).toBe(["chest","belly","pelvis"].includes(part))
 }
 expect(values.size).toBe(12)
})
test("strafing, turning, jumping and ducking move the target volumes",()=>{
 const p=new Arena(defaults,1).players[0]
 Object.assign(p,{x:0,y:0,a:0})
 const fromFront=(y:number,z:number)=>intersectBody(p,p.z,[2,y,z],[-1,0,0])
 expect(fromFront(0,.75)?.part).toBe("head")
 expect(fromFront(0,.05)).toBeUndefined()
 expect(fromFront(.21,.045)).toBeUndefined()
 Object.assign(p,{motion:1,strafe:1,stride:Math.PI/2})
 expect(fromFront(.21,.045)?.part).toBe("foot")
 Object.assign(p,{motion:0,strafe:0,crouch:1})
 expect(fromFront(0,.75)).toBeUndefined()
 expect(fromFront(0,.48)?.part).toBe("head")
 Object.assign(p,{crouch:0,z:.28})
 expect(fromFront(.075,.04)).toBeUndefined()
 expect(fromFront(0,1.03)?.part).toBe("head")
 Object.assign(p,{a:Math.PI/2,z:0})
 expect(fromFront(.065,.54)?.part).toBe("arm")
 expect(intersectBody(p,0,[2,0,.75],[-1,0,0],1)).toBeUndefined()
})
test("server awards different damage to limb and torso, shots through gap miss",()=>{
 for(const [offset,height,part] of [[0,.75,"head"],[0,.54,"chest"],[0,.435,"belly"],[.075,.04,"foot"],[0,.045,null]] as const){
  const w=new Arena(defaults,0);w.remaining-=4
  w.input(2,keys);w.input(3,{...keys,team:2})
  const [p,t]=w.players
  p.y=1.5+offset;t.y=1.5;t.x=4.5;t.a=Math.PI
  w.input(2,{...keys,pulse:true,aim:(height-.5)/3});w.tick()
  expect(w.combat.wounds[0]?.part??null).toBe(part)
  expect(t.hp).toBe(100-(part?shotDamage(28,part,0).amount:0))
 }
})

test("drop and competing pickups preserve magazine and reserve without duplication",()=>{
 const w=new Arena({...defaults,money:5000},0)
 w.input(2,{...keys,buy:2});w.input(3,keys);w.input(4,keys)
 const [p,q,r]=w.players
 q.y=r.y=p.y
 p.ammo[2]=7;p.reserve[2]=28;p.reload=8
 w.input(2,{...keys,drop:true})
 const item=w.state().items[0]
 expect([p.gun,p.primary,p.reload,p.ammo[2],p.reserve[2]]).toEqual([0,0,0,0,0])
 expect([item.ammo,item.reserve]).toEqual([7,28])
 w.input(3,{...keys,pickup:item.id});w.input(4,{...keys,pickup:item.id})
 expect([q.gun,q.ammo[2],q.reserve[2],r.primary]).toEqual([2,7,28,0])
 expect(w.armory.items).toHaveLength(0)
})
test("death drops primary once, swaps preserve both weapons, round reset clears floor",()=>{
 const w=new Arena({...defaults,money:5000},0)
 w.input(2,{...keys,buy:1});w.input(3,{...keys,buy:2});w.input(4,{...keys,team:2})
 const [p,q]=w.players
 q.y=p.y;p.hp=0;w.tick();w.tick()
 expect(w.armory.items).toHaveLength(1)
 w.input(3,{...keys,pickup:w.armory.items[0].id})
 expect(q.primary).toBe(1)
 expect(w.armory.items.map(t=>t.gun)).toEqual([2])
 w.remaining=.01;w.tick()
 expect(w.armory.items).toHaveLength(0)
})
test("cannot pick up from another floor or through solid cover",()=>{
 const w=match(),[p,q]=w.players,k=galleries.get(w.g)!.row
 p.x=q.x=14.5;p.y=q.y=k+.5;p.lift=deck-.46;p.primary=1
 w.input(2,{...keys,drop:true})
 const item=w.armory.items[0]
 w.input(3,{...keys,team:2,pickup:item.id})
 expect(q.primary).toBe(0)
 q.lift=p.lift;q.y=k+.56;q.x=13.35
 Object.assign(item,{x:13.35,y:k-.1})
 w.input(3,{...keys,team:2,pickup:item.id})
 expect(q.primary).toBe(0)
 expect(w.armory.items).toHaveLength(1)
})
