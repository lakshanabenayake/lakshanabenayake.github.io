import * as T from './assets/three.module.min.js'
import {realms} from './realms.js'
import {seed} from './country.js'
import {elevation} from './range.js'
import {around,walkDeck} from './sites.js'

const {sin,cos,PI,abs,hypot,max,min,round,atan2,exp}=Math
const {smoothstep,clamp}=T.MathUtils
const distance=(p,q)=>hypot(p.x-q.x,p.z-q.z)
function part(parent,geo,m,x=0,y=0,z=0,size=1){
 const r=geo?new T.Mesh(geo,m):new T.Group()
 r.position.set(x,y,z);r.scale.setScalar(size);parent.add(r)
 return r
}
function enamel(){
 return new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,emissive:0x1f1918})
}
const isles=new Map()
function garden(i,j){
 const key=i+':'+j
 if(isles.has(key))return isles.get(key)
 const x=i*110+(!i&&!j?0:round(41*seed(i,j,230)-20)),z=j*110-54+(!i&&!j?0:round(20*seed(i,j,97)-10))
 let level=25+seed(i,j,238)*8
 for(let a=-10;a<=10;a+=5)for(let b=-10;b<=10;b+=5)level=max(level,elevation(x+a,z+b)+14)
 const name=['Cloudbell','Iris','Dawn','Sunlace','Wren','Opal','Starling'][!i&&!j?0:1+Math.floor(seed(i,j,362)*6)]+' Isle'
 const t={key,k:5,name,x,z,level,approach:4.3}
 if(isles.size>180)isles.delete(isles.keys().next().value)
 isles.set(key,t);return t
}
export function islands(x,z){
 const a=round(x/110),b=round((z+54)/110),result=[]
 for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++)result.push(garden(i,j))
 return result.sort((m,n)=>hypot(m.x-x,m.z-z)-hypot(n.x-x,n.z-z))
}
export function landingSite(p){
 if(distance(realms[0],p)<28&&p.y>40)return realms[0]
 const options=islands(p.x,p.z).slice(0,1)
 for(const t of around(p.x,p.z,24)){
  if(t.k===0)options.push(t)
  if(t.k===3)options.push({...t,x:t.x-4.7,z:t.z-4.8,level:t.level+5.7})
 }
 return options.filter(t=>distance(t,p)<(t.k===5?16:13)).sort((a,b)=>distance(p,a)-distance(p,b))[0]
}
export function landingPoint(p,site,blocked){
 if(site){
  const z=site.z+(site.k===7?18:site.k===5?4.3:site.k===3?2.22:2.11)
  return new T.Vector3(site.x,walkDeck(site,site.x,z),z)
 }
 for(let i=0;i<420;i++){
  const r=.85*Math.sqrt(i),x=p.x+r*cos(i*2.4),z=p.z+r*sin(i*2.4)
  if(!blocked(x,z,.42))return new T.Vector3(x,elevation(x,z),z)
 }
}
export function createSky(scene,art,refresh){
 const active=new Map(),rides=[],birds=[]
 const mountMat=enamel()
 for(const ship of [false,true]){
  const root=part(scene),body=part(root,art[ship?'Zephyr':'Cloudback'],mountMat,ship?0:2.57,ship?-2.29:-2.074,0)
  part(root,art.Deck,mountMat)
  root.visible=false
  const rotor=ship?part(body,art.Prop,mountMat,3.57,-3.087):part(body,art.Fluke,mountMat,5.09,.414)
  const fins=ship?[]:[-1,1].map(s=>{
   const wing=part(body,art.Flipper,mountMat,-1.981,-.679,s*1.432)
   wing.scale.z=s;return wing
  })
  rides.push({root,body,rotor,fins})
 }
// Match the hand-painted constellation stripes in the Cloudback sculpt.
 const aura=part(rides[0].body),pearls=[],wakes=[]
 const sparkGeo=new T.IcosahedronGeometry(1),haloGeo=new T.IcosahedronGeometry(0)
 const pearl=new T.MeshBasicMaterial({color:0x9bffff,transparent:true})
 const halo=new T.MeshBasicMaterial({color:0x36edff,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const stardust=new T.MeshBasicMaterial({color:0xaffeff,transparent:true,depthWrite:false})
 function bead(parent,x,y,z,r){
  const gem=part(parent,sparkGeo,pearl,x,y,z,r)
  part(gem,haloGeo,halo,0,0,0,2.79);pearls.push([gem,r])
 }
 for(const s of [-1,1]){
  for(let i=0;i<17;i++){
   const t=.098+.046*i,u=(t+.001)*.998,r=2.256*sin(PI*u)**.49*(1.43-1.09*u)+.061
   const a=.443+.213*sin(1.51*i)
   bead(aura,-6.1+11.345*t,.503*cos(t*5.67)+r*.753*sin(a),s*r*cos(a),i%4===0?.172:.098)
  }
  for(let i=1;i<8;i++){
   const v=i/7
   bead(rides[0].rotor,2.58*v,.22+.65*v,s*2.75*v,.104)
   bead(rides[0].fins[+(s>0)],3.88*v,-.17-.72*v,3.07*v+.12,.131)
  }
  for(let i=0;i<18;i++)wakes.push([part(aura,haloGeo,stardust),s,i])
 }
 const glow=new T.PointLight(0x4fffe9,0,11)
 glow.position.set(0,1.5,0);aura.add(glow)
 function moonlight(t,n){
  const strength=n*mountMat.opacity
  aura.visible=strength>.01
  pearl.opacity=stardust.opacity=strength
  halo.opacity=strength*.26;glow.intensity=strength*6
  mountMat.emissive.setRGB(.014,.01+strength*.184,.009+strength*.29)
  for(let i=0;i<pearls.length;i++){
   const [m,r]=pearls[i]
   m.visible=aura.visible;m.scale.setScalar(r*(1+.34*sin(t*3-.75*i)))
  }
  for(const [m,s,i] of wakes){
   const u=(i/18+t*.35)%1
   m.position.set(1.75+u*13,.39+sin(4*u+t+i)*(.55+u),s*(2.86+sin(7*u+t)*.67+.83*u))
   m.scale.set(.58,.091,.094).multiplyScalar(sin(u*PI))
  }
 }

 function spawn(t){
  const root=part(scene,null,null,t.x,t.level,t.z),m=enamel(),plants=[]
  const place=(key,x,y,z,k=1)=>{
   const obj=part(root,art[key],m,x,y,z,k)
   obj.userData.relic=true
   return obj
  }
  const tuft=(x,y,z,w,h,type,tone=1)=>plants.push([t.x+x,t.level+y,t.z+z,w,h,type,tone])
  place('Garden',0,0,0);place('Haven',0,0,-3.9,1.07);place('Sundial',4,0,2)
  place('Tree',-5,0,-1,1.05)
  for(const s of [-1,1]){
   tuft(-5+1.3*s,4.9,2.13,s*4.55,3.6,8,.96)
   tuft(-5+1.2*s,4.8,-3.65,s*4.18,3.35,8,.88)
   tuft(s*1.89,.74,-2.07,2.76*s,1.89,1)
   tuft(s*1.163,2.24,-2.223,1.39*s,1.79,3)
  }
  tuft(-5,5.85,2,5.3,3.81,8)
  for(let i=0;i<21;i++){
   const a=i*2.399+t.level,r=7.1+1.41*sin(i*8.6+t.level)
   tuft(r*cos(a),.41,r*sin(a),i%2?-1.93:2.1,1.27,i%3?5:4)
   if(i%2)tuft(9.39*cos(a),-1.45,9.39*sin(a),2,3.78,3)
  }
  for(let i=0;i<3;i++)place('Mooncap',5.53+sin(i*3.6),0,-3.58+1.28*i,.29+.123*i)
  const lights=[new T.Vector3(t.x+4,t.level+2.58,t.z+2),new T.Vector3(t.x,t.level+1.44,t.z-1.81)]
  const release=scene.userData.canopy?.crown(t.x-5,t.level,t.z-1,1.05,4.97,5)
  return {m,plants,root,t,lights,release}
 }
 // Birds glide between wingbeats. Each flock stays anchored in world space.
 for(let i=0;i<16;i++){
  const mat=enamel(),root=part(scene,art.Gull,mat)
  const wings=[-1,1].map(s=>part(root,art.Pinion,mat,s*.064,0,0))
  wings[0].scale.x=-1
  birds.push({root,mat,wings})
 }
 function update(p,time,night=0){
  if(ride&&!ride.ship)moonlight(time,night)
  else mountMat.emissive.setHex(0x1f1918)
  let dirty=false
  for(const [key,{root,m,t}] of active)if(distance(t,p)>133){
   active.get(key).release?.();scene.remove(root);m.dispose();active.delete(key);dirty=true
  }
  for(const a of islands(p.x,p.z)){
   const d=distance(p,a)
   if(d>133)continue
   if(!active.has(a.key)){active.set(a.key,spawn(a));dirty=true}
   const obj=active.get(a.key)
   obj.m.opacity=1-smoothstep(d,71,128);obj.root.visible=obj.m.opacity>.005
  }
  if(dirty){
   refresh(Array.from(active.values()).flatMap(o=>o.plants))
   scene.userData.islandLights=Array.from(active.values()).flatMap(o=>o.lights)
  }
  birds.forEach(({root,mat,wings},i)=>{
   const j=Math.floor(i/4),k=i%4,a=time*(.187+j*.014)+2.31*j-.108*k
   const x=34*sin(a)+j*33+cos(k*4.3)*2,z=21*cos(a)+j*39-23+k*1.3
   const u=x+round((p.x-x)/108)*108,v=z+round((p.z-z)/108)*108
   const h=11+8.6*j+2*sin(2*a)+.64*k
   root.position.set(u,h,v)
   root.rotation.set(.08*cos(a),atan2(34*cos(a),-21*sin(a)),.24*sin(a),'YXZ')
   mat.opacity=1-smoothstep(hypot(u-p.x,v-p.z),38,53)
   mat.opacity*=smoothstep(h-elevation(u,v),.66,2.88)
   root.visible=mat.opacity>.005
   for(let n=0;n<2;n++)wings[n].rotation.z=(n?1:-1)*(.17+.73*sin(time*8+i)*smoothstep(sin(time*1.58+i),-.74,.42))
  })
 }
 let ride=null
 function reset(){
  if(ride)ride.root.visible=false
  ride=null
 }
 function launch(ship,p,angle){
  reset()
  ride={...rides[+ship],ship,heading:angle,goal:null,landing:null,age:0,bank:0,climb:0,speed:new T.Vector3(),height:max(p.y+11,21)}
  ride.root.visible=true;ride.root.position.copy(p);mountMat.opacity=0
 }
 function land(p,site,blocked){
  const to=landingPoint(p,site,blocked)
  if(!to)return false
  ride.goal=null
  ride.landing={site,to,from:p.clone(),duration:clamp(p.distanceTo(to)/19,1.04,2.74),age:0}
  return true
 }
 function step(p,dt,time,dx,dz,rise,boost){
  const f=ride
  f.age+=dt
  let done=null
  if(f.landing){
   const a=f.landing
   a.age+=dt
   const t=clamp(a.age/a.duration,0,1)
   p.lerpVectors(a.from,a.to,smoothstep(t,0,1))
   p.y+=sin(t*PI)*2
   mountMat.opacity=(1-smoothstep(t,.27,.77))*smoothstep(f.age,0,.54)
   if(t===1)done=a
  }else{
   if(f.goal){
    dx=f.goal.x-p.x;dz=f.goal.z-p.z
    const len=hypot(dx,dz)
    dx/=max(7,len);dz/=max(7,len)
    if(len<1.85){f.goal=null;f.speed.multiplyScalar(.2);dx=dz=0}
   }
   const speed=(boost?31:f.ship?17:20)/max(1,hypot(dx,dz))
   const ease=1-exp(-4.4*dt)
   f.speed.x+=(dx*speed-f.speed.x)*ease;f.speed.z+=(dz*speed-f.speed.z)*ease
   p.x+=dt*f.speed.x;p.z+=dt*f.speed.z
   const change=hypot(dx,dz)>.01?atan2(dx,dz)-f.heading:0
   const turn=atan2(sin(change),cos(change))
   f.heading+=turn*(1-exp(-6*dt));f.bank+=(-clamp(turn,-1,1)*.27-f.bank)*ease
   const g=islands(p.x,p.z)[0]
   const ground=max(elevation(p.x,p.z),elevation(p.x+f.speed.x*.55,p.z+f.speed.z*.55))
   const lift=(g.level+10)*(1-smoothstep(distance(g,p),15,39))
   f.height=clamp(f.height+rise*dt*12,11,71)
   const canopy=distance(realms[0],p)
   const target=max(f.height,ground+(f.ship?13:11),lift,p.y>39?65*(1-smoothstep(canopy,34,51)):0)
   p.y+=(target-p.y)*(1-exp(-3*dt))
   if(abs(p.y-target)<.003)p.y=target
   f.climb+=(clamp((target-p.y)*.045,-.2,.2)-f.climb)*ease
   mountMat.opacity=smoothstep(f.age,0,.54)
  }
  f.root.position.copy(p)
  f.root.rotation.set(0,f.heading+PI/2,0)
  f.root.rotateX(-f.bank);f.root.rotateZ(-f.climb)
  if(f.ship)f.rotor.rotation.x=time*14
  else{
   f.rotor.rotation.z=.26*sin(time*2.25)
   f.fins.forEach((w,i)=>w.rotation.x=(i?1:-1)*(.22+.46*sin(time*2.25-.93)))
  }
  return done
 }
 return {get ride(){return ride},step,update,reset,launch,land,active}
}
