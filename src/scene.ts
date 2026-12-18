import type {Impact} from "./combat"
import {grenades,type Effects} from "./grenades"
import type {Site} from "./districts"
import {ground} from "./terrain"
import {level} from "./level"
import {Mesh} from "./geometry"
import {hands,soldier,dropped} from "./models"
import type {Pose} from "./motion"

const vs=`#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec3 color;
layout(location=2) in float kind;
uniform vec3 eye;
uniform vec4 view;
uniform highp int pass;
out vec3 pos,col;
out float mat;
void main(){
 pos=point;col=color;mat=kind;
 if(pass==1){
  gl_Position=vec4((point.xy+point.z*vec2(.55,.38))/16.-1.,.8-point.z*.4,1.);
 }else if(pass==3){
  gl_Position=vec4(point.xy,1.,1.);
 }else{
  vec3 p=point-eye;
  float x=dot(p.xy,vec2(cos(view.x),sin(view.x)));
  float y=dot(p.xy,vec2(-sin(view.x),cos(view.x)));
  float d=x*cos(view.y)+p.z*sin(view.y);
  float z=p.z*cos(view.y)-x*sin(view.y);
  gl_Position=vec4(y*view.z,z*view.z*view.w,d*1.0006-.026,d);
 }
}`
const fs=`#version 300 es
precision highp float;
in vec3 pos,col;
in float mat;
uniform sampler2D ground;
uniform highp sampler2DShadow shadow;
uniform highp int pass;
uniform vec3 eye;
uniform vec4 view;
uniform vec4 clouds[8];
uniform highp int cloudCount;
uniform float wind;
out vec4 frag;
float fogNoise(vec3 p){
 return sin(p.x+sin(p.y*1.6)+cos(p.z))*.5+cos(p.y+sin(p.z*1.7)+sin(p.x))*.5;
}
vec3 smoke(vec3 color,vec3 ray){
 if(cloudCount==0||pass==2)return color;
 float dist=length(ray),density=0.,billow=0.;
 vec3 dir=ray/max(.001,dist);
 for(int i=0;i<8;i++){
  if(i>=cloudCount)break;
  vec3 center=clouds[i].xyz-eye;
  float t=dot(center,dir);
  vec3 delta=center-t*dir;
  float depth=clouds[i].w*clouds[i].w-dot(delta,delta);
  if(depth<=0.)continue;
  float span=sqrt(depth);
  float path=max(0.,min(dist,t+span)-max(0.,t-span));
  if(path<=0.)continue;
  vec3 q=(delta-span*dir)*3.+vec3(wind*.36,-wind*.24,-wind*.4);
  float n=fogNoise(q)+.45*fogNoise(q*2.7+wind*.27)+.2*fogNoise(q*7.4);
  billow+=n*path;
  density+=path*(2.7+.58*n);
 }
 return mix(color,vec3(.52,.555,.555)+.21*billow/max(.1,density)+.06*dir.z,1.-exp(-density));
}
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
 if(pass==1){frag=vec4(1.);return;}
 vec3 mist=vec3(.94,.86,.72);
 if(pass==3){
  float t=pos.y/(view.z*view.w)*cos(view.y)+sin(view.y);
  float side=pos.x/view.z,f=cos(view.y)-pos.y/(view.z*view.w)*sin(view.y);
  vec3 skyRay=vec3(f*cos(view.x)-side*sin(view.x),f*sin(view.x)+side*cos(view.x),t);
  frag=vec4(smoke(mix(mist,vec3(.26,.58,.82),smoothstep(-.12,.7,t)),skyRay*45.),1.);return;
 }
 vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
 if(dot(n,eye-pos)<0.)n=-n;
 vec3 c=col;
 vec2 uv=abs(n.z)>.7?pos.xy:vec2(pos.x+pos.y,pos.z);
 if(mat>1.5&&mat<2.5)c=texture(ground,pos.xy/32.).rgb;
 if(mat>.5&&mat<3.5){
  float grain=(hash(floor(uv*170.))-.5)/(1.+length(fwidth(uv))*45.);
  c*=1.+grain*.115+.06*(hash(floor(uv*8.))-.5);
  vec2 tile=mat<1.5?vec2(.46,.22):mat<2.5?vec2(.68):vec2(1.,.134);
  vec2 q=uv/tile;
  q.x+=mod(floor(q.y),2.)*.5;
  vec2 seam=abs(fract(q)-.5);
  if(mat<1.5&&pos.z>.22)c*=.99+.025*grain;
  else c*=1.-.19*smoothstep(.466,.499,max(seam.x,seam.y));
 }
 float sun=max(0.,dot(n,normalize(vec3(-.55,-.38,1.))));
 float lit=pass==2?1.:texture(shadow,vec3((pos.xy+pos.z*vec2(.55,.38))/32.,.9-pos.z*.2-.003));
 c*=vec3(.57,.63,.74)+.12*n.z+sun*lit*vec3(.59,.51,.38);
 if(pass==2){
  vec3 v=normalize(eye-pos);
  c+=vec3(.16,.18,.2)*pow(max(0.,dot(n,normalize(v+vec3(-.2,-.55,.81)))),14.);
  c+=vec3(.035,.045,.055)*pow(1.-abs(dot(v,n)),3.);
 }
 if(mat>3.5)c=col;
 float d=distance(pos,eye);
 frag=vec4(smoke(mix(c,mist,1.-exp(-.0015*d*d)),pos-eye),1.);
}`
export function scene(canvas:HTMLCanvasElement,map:string){
 const gl=canvas.getContext("webgl2",{alpha:false,antialias:true})
 if(!gl)throw Error("Для 3D нужен WebGL 2. Включите аппаратное ускорение браузера.")
 const program=gl.createProgram()!
 for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]] as const){
  const shader=gl.createShader(type)!
  gl.shaderSource(shader,src);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader)!)
  gl.attachShader(program,shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)!)
 gl.useProgram(program)
 const uniform=(name:string)=>gl.getUniformLocation(program,name)
 const view=uniform("view"),eye=uniform("eye"),pass=uniform("pass")
 const {m,floor,w:mapWidth}=level(map),sky=new Mesh()
 sky.face([-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0],0)
 const buffers=[m,sky,new Mesh()].map(mesh=>{
  const buffer=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.data),gl.STATIC_DRAW)
  return buffer
 })
 function draw(i:number,mesh:Mesh,mode:number){
  const g=gl!
  g.uniform1i(pass,mode)
  g.bindBuffer(g.ARRAY_BUFFER,buffers[i])
  if(i===2)g.bufferData(g.ARRAY_BUFFER,new Float32Array(mesh.data),g.STREAM_DRAW)
  for(let j=0;j<3;j++){
   g.enableVertexAttribArray(j)
   g.vertexAttribPointer(j,j===2?1:3,g.FLOAT,false,28,j*12)
  }
  g.drawArrays(g.TRIANGLES,0,mesh.data.length/7)
 }
 const tex=gl.TEXTURE_2D
 gl.bindTexture(tex,gl.createTexture())
 gl.texImage2D(tex,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,floor);gl.generateMipmap(tex)
 gl.uniform1i(uniform("ground"),0);gl.uniform1i(uniform("shadow"),1)
 gl.activeTexture(gl.TEXTURE1)
 const depth=gl.createTexture()
 gl.bindTexture(tex,depth)
 gl.texImage2D(tex,0,gl.DEPTH_COMPONENT24,2048,2048,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null)
 gl.texParameteri(tex,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE)
 gl.texParameteri(tex,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 const fb=gl.createFramebuffer()
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,tex,depth,0)
 gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)
 gl.bindTexture(tex,null)
 gl.viewport(0,0,2048,2048);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT)
 draw(0,m,1)
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(tex,depth)
 let marks:Impact[]=[],lastMark=0,round=-1
 const cloudData=uniform("clouds[0]"),count=uniform("cloudCount"),wind=uniform("wind")
 return (me:Pose,poses:Pose[],yaw:number,pitch:number,height:number,now:number,shot:number,effects:Effects,impacts:Impact[],items:import("./armory").Pickup[],site?:Site|null,using=false)=>{
  const w=canvas.width,h=canvas.height
  gl.viewport(0,0,w,h)
  const clouds=effects.clouds.slice(0,8)
  gl.uniform1i(count,clouds.length)
  if(clouds.length){
   gl.uniform1f(wind,now*.0015)
   gl.uniform4fv(cloudData,new Float32Array(clouds.flatMap(c=>[c.x,c.y,c.z,c.r])))
  }
  gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT)
  gl.uniform4f(view,yaw,pitch,1.36+me.aiming,w/h)
  gl.uniform3f(eye,me.x,me.y,height+me.lift+ground(mapWidth,me.x))
  gl.disable(gl.DEPTH_TEST);draw(1,sky,3);gl.enable(gl.DEPTH_TEST)
  draw(0,m,0)
  const actors=new Mesh()
  for(const item of items)dropped(actors,item)
  if(round!==me.rounds){round=me.rounds;marks=[]}
  for(const m of impacts)if(m.id>lastMark){
   lastMark=m.id
   marks.push({...m,age:now-50*m.age})
  }
  marks=marks.filter(m=>now-m.age<9500).slice(-48)
  for(const m of marks){
   const t=(now-m.age)/210
   actors.box(m.x,m.y,m.z,.031,.031,.031,0x423e35)
   actors.box(m.x,m.y,m.z,.024,.024,.035,0x151612)
   if(t<1)for(let j=0;j<5;j++){
    const angle=m.id*37+j*2.4,r=t*(.06+j*.028),size=.014*(1-.8*t)
    actors.box(m.x+Math.cos(angle)*r,m.y+Math.sin(angle)*r,m.z+r*(1.8-2*t),size,size,size,t<.32?0xffcd74:0xb89c7c,t<.32?4:0)
   }
  }
  for(const p of poses)if(p.slot!==me.slot)soldier(actors,{...p,z:p.z+p.lift+ground(mapWidth,p.x)},p.z)
  for(const b of effects.flying){
   actors.group(b.x,b.y,b.z,b.time*15,b.time*24,0,()=>{
    actors.tube(0,0,0,.088,.037,0x29302a)
    actors.tube(.012,0,0,.024,.039,grenades[b.kind].color)
    actors.box(.055,0,0,.025,.033,.031,0x767a7d)
   })
  }
  for(const b of effects.bursts){
   if(b.kind===1)continue
   const size=(7-b.time)*.075
   for(let j=0;j<12;j++)actors.group(b.x,b.y,b.z,j*137,j*53,0,()=>{
    actors.box(size,0,0,size*.9,.014*b.time,.014*b.time,b.kind===2?0xffffeb:0xff9a32,4)
   })
  }
  if(site){
   const x=site.x+.5,y=site.y+.5
   actors.group(x,y,ground(mapWidth,x),0,0,0,()=>{
    actors.box(0,0,.055,.32,.23,.11,0x353931)
    for(const dx of [-.11,.11])actors.box(dx,0,.06,.025,.237,.117,0x977446)
    actors.box(0,0,.115,.14,.083,.012,0x171f22)
    actors.box(0,0,.123,.099,.042,.006,now%600<300?0xff4a22:0x9d2216,4)
   })
  }
  draw(2,actors,0)
  if(using||!me.hp||me.gun===3&&me.aiming>.75&&!me.reload)return
  gl.clear(gl.DEPTH_BUFFER_BIT)
  gl.uniform4f(view,0,0,1.32,w/h);gl.uniform3f(eye,0,0,0)
  const model=new Mesh()
  if(me.throwTime){
   const t=me.throwTime/11
   model.group(.19+.08*t,.085,-.055-.17*(1-t),-16,-27*t,0,()=>{
    model.tube(-.08,0,0,.2,.04,0x565746)
    model.box(.04,0,0,.077,.064,.066,0x35312b)
    for(let i=0;i<4;i++)model.box(.089,i*.015-.023,.008,.047,.013,.022,0x272524)
   })
  }else hands(model,me,now,shot)
  draw(2,model,2)
 }
}
