import * as T from './assets/three.module.min.js'
import {nearby,seed,channel,district,woodland} from './country.js'
import {elevation} from './range.js'
const {sin,cos,hypot,abs,PI,min,max,floor}=Math
const fabrics=[0x50838b,0x9b638a,0x518352,0xc96b3f,0x455da2]
const names=['Mira','Pip','Iris','Fern','Lumi','Rowan','Ash','Tess','Basil','Hazel','Sage','Wren']
const pets=['Rusty','Pudding','Pebble','Clover','Bun','Poppy','Nutmeg','Cookie','Comet','Button','Patches','Juniper']
const dark=0x382638,vanilla=0xffefcc,amber=0xffbf58
const sphere=new T.SphereGeometry(1,12,9),cone=new T.ConeGeometry(1,1,9),skirt=new T.CylinderGeometry(.61,1,1,12),circle=new T.CircleGeometry(1,18)
const mats=new Map()
const profile=new T.LatheGeometry([[.005,-.48],[.106,-.44],[.267,-.336],[.401,-.211],[.448,-.067],[.459,.134],[.427,.248],[.271,.376],[.006,.429]].map(([x,y])=>new T.Vector2(x,y)),24)
const socket=new T.Shape()
socket.moveTo(-.111,-.014);socket.bezierCurveTo(-.08,.118,.092,.103,.125,.034)
socket.bezierCurveTo(.104,-.085,-.029,-.123,-.111,-.014)
const almond=new T.ShapeGeometry(socket,10)

function part(group,g,color,x,y,z,w,h,d,r=0){
 if(!mats.has(color))mats.set(color,new T.MeshLambertMaterial({color}))
 const m=new T.Mesh(g,mats.get(color));group.add(m)
 m.scale.set(w,h,d);m.position.set(x,y,z);m.rotation.z=r;return m
}
function pivot(parent,x,y,z){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
const shadowInk=new T.MeshBasicMaterial({color:0x332939,transparent:true,opacity:.27,depthWrite:false})
function model(kind,n){
 const person=kind==='person',root=new T.Group(),body=pivot(root,0,0,0)
 const shadow=new T.Mesh(circle,shadowInk);shadow.scale.set(.58,.39,1);shadow.rotation.x=-PI/2;shadow.position.y=.042;root.add(shadow)
 const legs=[],arms=[],eyes=[]
 const color=fabrics[n%5],face=person?[0xffc598,0xe3976f,0xb86c47,0xffc495][n%4]:kind==='fox'?0xdf7132:kind==='rabbit'?0xf9e5cd:0x7e6156
 const hair=[0x683a30,0x58303a,0xa35832,0x412935][n%4]
 let head,tail
 if(person){
  head=pivot(body,0,2.18,.03)
  head.scale.set(.867,.936,.914)
  part(body,skirt,face,0,1.675,0,.118,.37,.124)
  part(body,skirt,color,0,1.08,0,.55,.91,.423)
  part(body,skirt,vanilla,0,.704,0,.57,.153,.432)
  part(body,sphere,amber,0,1.16,.32,.109,.124,.065)
  part(body,sphere,vanilla,0,1.47,0,.471,.125,.394)
  part(head,sphere,hair,0,.029,-.082,.53,.547,.508)
  part(head,profile,face,0,0,.119,1,1,.918)
  part(head,sphere,0xf6ae51,0,.331,0,.753,.088,.693)
  part(head,sphere,n%2?color:0xefae51,0,.424,-.093,.529,.297,.486)
  part(head,sphere,color,0,.37,0,.556,.112,.513)
  // Flower rosette and sweeping bangs are visible even under a broad brim.
  for(let j=0;j<5;j++)part(head,sphere,vanilla,-.367+.079*sin(j*1.257),.478+.069*cos(j*1.257),.348,.064,.065,.048)
  part(head,sphere,amber,-.367,.481,.399,.057,.057,.047)
  for(let j=-2;j<3;j++){
   const u=j*.123
   part(head,sphere,hair,u,.253-.029*cos(j*3),.393-.98*u*u,.105,.117,.043,.47-j*.21)
  }
  part(body,skirt,dark,0,1.006,0,.476,.103,.373)
  part(body,sphere,amber,0,1.029,.358,.095,.069,.018)
  part(head,sphere,0xb35c46,0,-.171,.504,.052,.014,.012)
  part(head,cone,0xd77959,0,-.114,.539,.019,.042,.009,.18)
  for(let s of [-1,1]){
   let arm=pivot(body,s*.379,1.41,0);arm.rotation.z=s*.19
   part(arm,skirt,color,0,-.239,0,.159,.483,.16)
   part(arm,skirt,vanilla,0,-.471,0,.159,.096,.159)
   part(arm,sphere,face,0,-.54,0,.115,.156,.122);arms.push(arm)
   let leg=pivot(body,s*.179,.74,0)
   part(leg,skirt,dark,0,-.31,0,.14,.62,.152)
   part(leg,sphere,0x734334,0,-.619,.07,.18,.126,.247);legs.push(leg)
   part(head,sphere,hair,s*.41,.06,.211,.106,.252,.143,-s*.22)
   part(head,sphere,0xf58c7e,s*.271,-.143,.441,.061,.019,.019)
   part(head,sphere,hair,s*.171,.137,.513,.09,.014,.013,s*.14)
  }
 }else{
  const rabbit=kind==='rabbit',fox=kind==='fox'
  head=pivot(body,0,.856,.372)
  part(body,sphere,face,0,.544,-.12,.372,.371,.578)
  part(body,sphere,vanilla,0,.56,.241,.283,.293,.264)
  part(head,sphere,face,0,0,0,.413,.383,.381)
  part(head,sphere,vanilla,0,-.107,.283,.281,.181,.193)
  part(head,sphere,dark,0,-.049,.447,.084,.054,.061)
  tail=pivot(body,0,.67,-.54)
  part(tail,sphere,rabbit?vanilla:face,0,.18,-.227,.196,.238,.308).rotation.x=.58
  if(!rabbit)part(tail,sphere,vanilla,0,.362,-.473,.132,.178,.203).rotation.x=.58
  for(let s of [-1,1]){
   part(head,rabbit?sphere:cone,face,s*.245,rabbit?.521:.333,0,.141,rabbit?.402:.391,.13,-s*.29)
   part(head,rabbit?sphere:cone,fox?dark:0xf39588,s*.253,rabbit?.53:.328,.061,.081,rabbit?.289:.294,.087,-s*.29)
   for(let k of [-1,1]){
    let leg=pivot(body,s*.214,.456,k*.31-.104)
    part(leg,sphere,fox?0x613735:face,0,-.222,0,.113,.245,.14);legs.push(leg)
   }
  }
  if(kind==='cat')part(body,sphere,0xc9473c,0,.694,.219,.368,.085,.35)
 }
 for(let s of [-1,1]){
  const x=s*(person?.19:.18),z=person?.513:.33
  const eye=pivot(head,x,0,z);eyes.push(eye)
  if(person){
   eye.rotation.y=s*.434
   eye.scale.z=.39
   part(eye,almond,dark,0,.013,0,s*1.08,1.07,1)
   part(eye,almond,0xfff5de,0,-.004,.01,s,.96,1)
  }
  else{
   part(head,sphere,vanilla,s*.206,-.119,.327,.131,.081,.039,-s*.25)
   part(head,sphere,0xee916c,s*.246,-.072,.317,.066,.027,.019)
  }
  part(eye,sphere,dark,0,.014,.018,.063,person?.076:.081,.047)
  part(eye,sphere,0x8a4831,0,-.027,.057,.039,.031,.014)
  part(eye,sphere,0xfffbea,-.014,.041,.068,.021,.024,.012)
 }
 if(!person)root.scale.setScalar(kind==='rabbit'?.88:1.12)
 return {root,body,head,arms,legs,tail,eyes}
}
export function neighbors(scene,blocked){
 const active=new Map()
 let companion=null,tag='',target=null
 function populate(pos){
 const I=floor(pos.x/24),J=floor(pos.z/24),key=I+','+J
 if(key===tag)return
 tag=key
 let seen=new Set()
 function create(id,x,z,kind,n,radius=2){
  if(hypot(x-pos.x,z-pos.z)>51||blocked(x,z)||abs(channel(x,z))<5)return
  seen.add(id)
  if(active.has(id))return
  const modelData=model(kind,n)
  modelData.root.position.set(x,elevation(x,z),z)
  const shades=new Map()
  modelData.root.traverse(o=>{
   if(!o.material)return
   if(!shades.has(o.material)){
    const clone=o.material.clone();clone.transparent=true
    shades.set(o.material,clone)
   }
   o.material=shades.get(o.material)
  })
  modelData.shades=shades
  scene.add(modelData.root)
  active.set(id,{...modelData,id,kind,x,z,n,radius,name:kind==='person'?names[n%12]:pets[n%12],hold:0,count:0,phase:0})
 }
 create('host',1.27,3.69,'person',0,.94)
 create('fox',-3.34,5.64,'fox',0,1.29)
 create('baker',11.28,8.38,'person',3,2.35)
 create('post',-5.05,21.07,'person',2,1.8)
 create('bunny',3.25,17.8,'rabbit',5,2.1)
 create('cat',-16.3,-.14,'cat',7,2.7)
 for(const t of nearby(pos.x,pos.z,62)){
 const n=floor(120*seed(t.i,t.j,84))
 create(t.key+'a',t.x-1.83,t.z+2.2,'person',n,2.18)
 create(t.key+'b',t.x+3.9,t.z+9.24,'person',n+3,2.46)
 create(t.key+'c',t.x+1.55,t.z+4.68,['fox','cat','rabbit'][n%3],n+1,2.47)
 }
 for(let i=I-2;i<=I+2;i++)for(let j=J-2;j<=J+2;j++){
 const x=i*24+seed(i,j,17)*22,z=j*24+seed(i,j,18)*22
 if(hypot(x,z)<34||seed(i,j,20)>.54)continue
 create('wild'+i+','+j,x,z,woodland(x,z)?'fox':'rabbit',floor(256*seed(i,j,23)),3.4)
 }
 for(let [id,a] of active)if(!seen.has(id)&&a!==companion){scene.remove(a.root);for(const mat of a.shades.values())mat.dispose();active.delete(id);if(target===a)target=null}
 }
 function update(pos,time,dt){
 populate(pos)
 let near=null,best=2.87
 for(const a of active.values()){
  const {root,kind,x,z,n,radius,body,head,legs,tail,arms}=a,p=root.position
  const distance=hypot(pos.x-p.x,pos.z-p.z)
  const opacity=a===companion?1:1-T.MathUtils.smoothstep(distance,16,26)
  for(const [src,dst] of a.shades)dst.opacity=opacity*src.opacity
  root.visible=opacity>.005
  if(a===companion&&distance>14){
   p.copy(pos)
   for(const offset of [-1.52,1.52])if(!blocked(pos.x+offset,pos.z+.45)){
    p.x+=offset;p.z+=.45;break
   }
   root.visible=true
  }
  if(!root.visible)continue
  const person=kind==='person',following=a===companion
  const u=time*(person?.54:.86)+n*2.12,watch=distance<3.55||time<a.hold||a===target
  let dx=x+radius*cos(u)-p.x,dz=z+radius*.64*sin(1.61*u)-p.z
  if(following){dx=pos.x-p.x;dz=pos.z-p.z}
  const d=hypot(dx,dz)
  let stride=following?min(max(0,d-1.47),dt*11.4):watch?0:min(dt*(person?1.27:2.63),d)
  const vx=dx*stride/(d||1),vz=dz*stride/(d||1)
  if(!blocked(p.x+vx,p.z))p.x+=vx
  if(!blocked(p.x,p.z+vz))p.z+=vz
  p.y=elevation(p.x,p.z)+(abs(p.x)<17&&abs(p.z-13.55)<2.35?.113:0)
  const face=watch||following?Math.atan2(pos.x-p.x,pos.z-p.z):Math.atan2(dx,dz)
  const angle=face-root.rotation.y
  root.rotation.y+=Math.atan2(sin(angle),cos(angle))*(1-Math.exp(-7*dt))
  a.phase+=stride*(person?4:6)
  const blend=1-Math.exp(-8*dt)
  for(const eye of a.eyes)eye.scale.y=max(.065,min(1,abs((time+.667*n)%4.32-2.16)*11))
  a.energy=(a.energy||0)+(min(1,stride/max(.001,dt)*1.55)-(a.energy||0))*blend
  a.look=(a.look||0)+(+!!watch-(a.look||0))*blend
  const swing=sin(a.phase)*a.energy,happy=a.hold-time>1
  body.rotation.z=.043*cos(a.phase)*a.energy+.013*sin(time*2.6+n)
  body.rotation.y=.083*swing
  head.rotation.y=.117*sin(time*1.37+n)*(1-a.look)-body.rotation.y
  body.position.y=.02*sin(time*2.4+n)+(kind==='rabbit'?.259:.085)*abs(swing)+(happy&&!person?.29*abs(sin(time*7)):0)
  head.rotation.z=.115*a.look*sin(time*2.9+n)+.042*swing
  head.rotation.x=person?.042*sin(time*2)+a.look*.085*cos(time*4):-.231*a.look+(1-a.look)*(.12+.15*sin(time*3+n))
  legs.forEach((leg,i)=>leg.rotation.x=.54*swing*(i===0||i===3?1:-1))
  if(person){arms[0].rotation.x=-.5*swing;arms[1].rotation.x=.5*swing;arms[1].rotation.z=.19+a.look*(2.01+.326*sin(time*6))}
  if(tail)tail.rotation.y=sin(time*4+n)*.49*(1-a.look)+sin(time*12+n)*.847*a.look
  const rank=distance+(following?1.12:0)
  if(rank<best){near=a;best=rank}
 }
 return near
 }
 function interact(a,pos,time){
 const t=district(pos.x,pos.z)
 a.hold=time+3.25;target=null
 if(a.kind!=='person'){
 if(companion===a){companion=null;a.x=a.root.position.x;a.z=a.root.position.z;return a.name+' heads off to explore. See you on the trail!'}
 if(companion){companion.x=companion.root.position.x;companion.z=companion.root.position.z}
 companion=a
 return a.name+' the '+a.kind+' will follow you. Interact again to say goodbye.'
 }
 const towns=nearby(pos.x,pos.z,269)
 const next=towns.find(q=>hypot(pos.x-q.x,pos.z-q.z)>26&&q.castle===(a.count%2===1))||towns.at(-1)
 const dx=next.x-pos.x,dz=next.z-pos.z
 const dir=['east','southeast','south','southwest','west','northwest','north','northeast'][(roundDir(dz,dx)+8)%8]
 const greeting=t&&hypot(pos.x-t.x,pos.z-t.z)<24?t.name:'Mossvale'
 const hints=['Welcome to '+greeting+'! '+next.name+' is '+Math.round(hypot(dx,dz))+' m '+dir+'.','Looking for a castle? Travel '+dir+' toward '+next.name+'.','A gentle hand goes far here. Pet a fox or a rabbit and it’ll walk with you.','I love the river at dusk. You can wade through the shallows or find a wooden bridge.']
 return a.name+'  ·  '+hints[a.count++%hints.length]
 }
 function roundDir(z,x){return Math.round(Math.atan2(z,x)*4/PI)}
 function select(ray){
 target=null;let dist=Infinity
 for(const a of active.values()){
  if(!a.root.visible)continue
  const p=a.root.position.clone();p.y+=a.kind==='person'?1.48:.69
  const hit=ray.intersectSphere(new T.Sphere(p,a.kind==='person'?1.12:.861),new T.Vector3())
  if(hit&&ray.origin.distanceTo(hit)<dist){dist=ray.origin.distanceTo(hit);target=a}
 }
 return target
 }
 return {update,interact,select,release:()=>{target=null},label:a=>a.kind==='person'?'Talk to '+a.name:a===companion?'Say goodbye to '+a.name:'Pet '+a.name+' the '+a.kind}
}
