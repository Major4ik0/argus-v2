// Coordinates are forward, right, up. Batch static geometry once per map.
export type Point=[number,number,number]
export class Mesh {
 data:number[]=[]
 matrix=new DOMMatrix()
 group(x:number,y:number,z:number,yaw:number,pitch:number,roll:number,draw:()=>void){
  const old=this.matrix
  this.matrix=old.translate(x,y,z).rotate(roll,pitch,yaw)
  draw()
  this.matrix=old
 }
 face(a:Point,b:Point,c:Point,d:Point,color:number,mat=0){
  const m=this.matrix
  const transform=([x,y,z]:Point)=>[m.m11*x+m.m21*y+m.m31*z+m.m41,m.m12*x+m.m22*y+m.m32*z+m.m42,m.m13*x+m.m23*y+m.m33*z+m.m43]
  const p=transform(a),q=transform(b),r=transform(c),s=transform(d)
  for(const [x,y,z] of [p,q,r,p,r,s])this.data.push(x,y,z,(color>>16)/255,(color>>8&255)/255,(color&255)/255,mat)
 }
 box(x:number,y:number,z:number,l:number,w:number,h:number,color:number,mat=0){
  const X=x+l/2,Y=y+w/2,Z=z+h/2
  x-=l/2;y-=w/2;z-=h/2
  const a:Point=[x,y,z],b:Point=[X,y,z],c:Point=[X,Y,z],d:Point=[x,Y,z]
  const e:Point=[x,y,Z],f:Point=[X,y,Z],g:Point=[X,Y,Z],i:Point=[x,Y,Z]
  for(const [u,v,t,k] of [[a,b,c,d],[e,f,g,i],[a,b,f,e],[b,c,g,f],[c,d,i,g],[d,a,e,i]])this.face(u,v,t,k,color,mat)
 }
 tube(x:number,y:number,z:number,l:number,r:number,color:number,n=10){
  const pt=(i:number,side:number):Point=>[x+l*side/2,y+r*Math.cos(i*2*Math.PI/n),z+r*Math.sin(i*2*Math.PI/n)]
  for(let j=0;j<n;j++){
   this.face(pt(j,-1),pt(j,1),pt(j+1,1),pt(j+1,-1),color)
   for(const side of [-1,1])this.face(pt(j,side),pt(j+1,side),[x+l*side/2,y,z],[x+l*side/2,y,z],color)
  }
 }
}
