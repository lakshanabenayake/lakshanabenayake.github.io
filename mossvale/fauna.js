// Mossvale · The cloud garden's wildlife. Model axes are Y up, +Z forward.
import * as T from './assets/three.module.min.js'
import {province,outerHit,waterLevel} from './country.js'
import {elevation} from './range.js'
const {sin,cos,atan2,hypot,PI,round,max,abs}=Math
const {smoothstep}=T.MathUtils
const both=[-1,1]
const species=['JellyBell','GeodeSnail','Emberling','GlowBun','LampOwl','CloudKoi','WispFox']

export function createFauna(scene,art){
 const family=new T.Group(),animals=[]
 family.name='Wildlife';scene.add(family)
 const mirror={},moteshape=new T.OctahedronGeometry(1),footprint=new T.CircleGeometry(1,18)
 // Bake mirrored wind surfaces so both WebGL and the software renderer see front faces.
 function wing(name,s){
  if(s>0)return art[name]
  if(!mirror[name]){
   const src=art[name],g=mirror[name]=src.clone().scale(-1,1,1)
   g.userData=src.userData
   const ix=g.index.array
   for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+2]]=[ix[i+2],ix[i]]
  }
  return mirror[name]
 }
 function animal(kind,x,z,y,size=1,phase=0,heading=0){
  const root=new T.Group(),body=new T.Group()
  root.name=species[kind];root.scale.setScalar(size)
  family.add(root);root.add(body);root.visible=false
  const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,emissive:0x090608})
  const glow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true})
  function mesh(g,a=0,b=0,c=0,m=paint,parent=body){
   const node=new T.Mesh(typeof g==='string'?art[g]:g,m)
   parent.add(node);node.position.set(a,b,c)
   return node
  }
  const bright=kind===0
  mesh(species[kind],0,0,0,bright?glow:paint)
  let tails,fins,pendant,shade,veil
  if(kind===0)veil=mesh('JellyFrill',0,0,0,glow)
  if(kind===3)fins=both.map(s=>mesh('LunarEar',s*.174,1.124,.13,glow))
  if(kind===4){
   fins=both.map(s=>mesh(wing('LampWing',s),s*.431,.061,0))
   pendant=mesh('LampFlame',0,-.57,.21,glow)
  }
  if(kind===5){
   fins=both.map(s=>mesh(wing('KoiFin',s),s*.572,-.12,.854))
   veil=mesh('KoiVeil',0,0,-2.213)
  }
  if(kind===6)tails=[-1,0,1].map(()=>mesh('AuroraTail',0,.732,-.557,glow))
  if(kind===1||kind===3||kind===6){
   shade=mesh(footprint,0,.034,kind===1?-.161:0,new T.MeshBasicMaterial({color:0x062f3b,transparent:true,depthWrite:false}),root)
   shade.rotation.x=-PI/2
   if(kind===1)shade.scale.set(.86,1.64,1)
   else shade.scale.set(.41,.567,1)
  }
  const spark=new T.MeshBasicMaterial({color:[0xd4fffc,0xc1dfff,0xffc569,0xa5fff7,0xffee8f,0xffedac,0x89fffe][kind],transparent:true,depthWrite:false})
  const motes=Array.from({length:kind===5?9:4},()=>mesh(moteshape,0,0,0,spark))
  const halo=(kind===3?fins:pendant?[pendant]:[]).map(j=>{
   const a=mesh(new T.IcosahedronGeometry(1,1),0,pendant?-.502:.481,0,new T.MeshBasicMaterial({color:pendant?0xffbb42:0x56ffe1,blending:T.AdditiveBlending,transparent:true,depthWrite:false}),j)
   if(pendant)a.scale.set(.484,.576,.484)
   else a.scale.set(.217,.62,.245)
   return a
  })
  const a={x,z,y,root,visibility:1}
  const far=kind===5?79:kind===4?54:kind===0?41:34
  a.tick=(p,time,night)=>{
   if(!a.visibility||a.x===null||hypot(a.x-p.x,a.z-p.z)>far+23){root.visible=false;return}
   const t=time+phase
   let u=a.x,v=a.z,h=a.y,angle=heading,rise=0
   if(kind===0){
    u+=.59*sin(.42*t);v+=.57*cos(.52*t);h+=.63*cos(1.22*t)+.19*sin(2.49*t)
    angle+=sin(.641*t)*.56
   }
   if(kind===1){
    angle+=.19*sin(t*.673)
    const f=.648*sin(t*.235)
    u+=f*sin(heading);v+=f*cos(heading)
   }
   if(kind===3){
    // Two small hops followed by a pause and an ear flick.
    const cycle=t%5.33,move=cycle<1.44?cycle/1.44:cycle<2.68?1:cycle<4.12?(4.12-cycle)/1.44:0
    rise=cycle<1.44||cycle>=2.68&&cycle<4.12?.474*Math.abs(sin(move*PI*2)):0
    u+=1.73*(move-.5)*sin(heading);v+=1.73*(move-.5)*cos(heading)
    angle+=PI*(smoothstep(cycle,1.84,2.44)-smoothstep(cycle,4.34,5.18))
   }
   if(kind===4||kind===5){
    const fish=kind===5,r=fish?16:8.5,q=t*(fish?.181:.357)
    u+=r*sin(q);v+=r*.613*cos(q)
    angle=atan2(cos(q),-.613*sin(q))
    h+=1.37*sin(t*(fish?.571:1.22))
   }
   if(kind===6){
    const face=atan2(p.x-u,p.z-v),w=1-smoothstep(hypot(p.x-u,p.z-v),3,8)
    angle+=atan2(sin(face-angle),cos(face-angle))*w
   }
   if(h===null)h=elevation(u,v)
   const d=hypot(u-p.x,v-p.z,h-p.y)
   root.visible=d<far
   if(!root.visible)return
   const alpha=a.visibility*(1-smoothstep(d,far*.67,far))
   root.position.set(u,h,v);root.rotation.y=angle
   paint.opacity=alpha;glow.opacity=alpha*(bright?.849+.149*night:1)
   if(shade)shade.material.opacity=alpha*(.27-.17*rise)
   if(kind===0){
    const squeeze=.092*sin(2.49*t)
    body.scale.set(1+squeeze,1-squeeze,1+squeeze)
    veil.rotation.set(.193*sin(1.71*t),.31*sin(t),.158*cos(1.81*t))
    veil.scale.y=1+squeeze
   }else if(kind===1||kind===2){
    body.scale.y=1+.033*sin((kind===1?2.01:2.71)*t)
    body.rotation.z=.032*sin(t*1.33)
   }else if(kind===3){
    body.position.y=rise;body.scale.y=1-.036*cos(2.87*t)+.184*rise
    fins.forEach((ear,i)=>ear.rotation.set(-.13-.69*rise,0,-both[i]*(.206+.17*Math.pow(cos(t*2.78+i),10))))
   }else if(kind===4){
    const beat=sin(7.52*t)*(.44+.34*sin(1.75*t))
    fins.forEach((m,i)=>m.rotation.z=both[i]*beat)
    body.rotation.z=.114*sin(.94*t)
    pendant.rotation.z=.283*sin(t*3.4);pendant.rotation.x=.216*cos(t*4.18)
   }else if(kind===5){
    body.rotation.x=-.179*cos(t*.571)
    body.rotation.z=.198*sin(.67*t)
    veil.rotation.y=.525*sin(t*2.195)
    veil.rotation.z=.159*cos(t*2.195)
    fins.forEach((m,i)=>m.rotation.z=both[i]*.451*sin(2.12*t))
   }else{
    body.position.y=.071+.068*sin(2.64*t)
    tails.forEach((m,i)=>m.rotation.set(.16*sin(t*2.76+i),.726*(i-1)+.175*sin(t*1.55+i),.147*cos(t+i)))
   }
   for(const glowShell of halo)glowShell.material.opacity=alpha*(.049+.188*night)*(.88+.12*cos(3*t))
   spark.opacity=alpha*(.592+.369*night)
   motes.forEach((m,i)=>{
    const wave=(t*.488+i*.389)%1,d=t*1.56+i*2.4,q=.079*sin(wave*PI)
    if(kind===0)m.position.set(.78*cos(d),-2.4*wave,.78*sin(d))
    if(kind===1)m.position.set(.76*cos(d),2.64+wave,-.31+.74*sin(d))
    if(kind===2)m.position.set(-.08+.19*sin(d),.647+wave,.92+.2*wave)
    if(kind===3)m.position.set(.52*cos(d),1.36+.83*wave,.51*sin(d))
    if(kind===4)m.position.set(.37*cos(d),-1.1-wave,.41*sin(d))
    if(kind===5)m.position.set(.89*sin(d),.81*cos(d),-2-wave*4.61)
    if(kind===6)m.position.set(1.024*cos(d),.689+1.65*wave,.69*sin(d)-.94)
    m.scale.set(q*.72,q*1.5,q*.72)
   })
  }
  animals.push(a)
  return a
 }
 // Position sleeping dragons directly on the two ridge caps.
 animal(2,-8,19.3,5.944,1.13,2,.55)
 animal(2,20,1.76,6.704,1.18,3,-.725)
 animal(3,3.55,7.13,null,.726,.87,-.65)
 animal(6,-5.92,2.16,null,.859,1.88,1.38)
 animal(4,4,-6,8.75,.819,8)
 animal(0,-2.5,-4.46,3.167,.74,1)
 animal(5,-6,-19,18.5,1.283,11)
 animal(1,8.5,19.78,null,.883,1,-.611)
 // Sky garden. Leave the central jumping line clear.
 const villageCount=animals.length
 animal(1,-6.91,211.5,55,1.165,1,.719)
 animal(3,5.25,213.5,55,.915,4,-1)
 animal(6,-4.58,216,55,.966,3,.719)
 animal(4,7,209,61.6,.95,1)
 animal(4,-13,185,61.9,.851,7)
 animal(5,-1,192,68,1.947,4)
 animal(5,-2,195,70,1.34,2.41)
 animal(6,11,193,55,1.04,5,-.664)
 animal(3,-12,196,55,.867,2,1.28)
 animal(1,16.09,204.71,55,.839,3,-1.84)
 for(let i=0;i<4;i++)animal(0,(i%2?1:-1)*(6.161+i*1.938),209-i*4.53,59.57+i*.76,.896+i*.094,i,((i%2)?-1:1)*.44)
 // Reassign the same meshes as the player crosses distant provinces.
 const skyLife=animals.slice(villageCount)
 const roaming=species.map((_,k)=>animal(k,null,0,null,[.827,.877,1.097,.836,.844,1.57,.971][k],k*1.81,1.46-.66*k))
 let previous=''
 function placeWild(p){
  const i=round(p.x/120),j=round(p.z/120),id=i+','+j
  // Province changes occur outside the fade band, even in a fast airship.
  const visibility=1-smoothstep(max(abs(p.x-i*120),abs(p.z-j*120)),49,59.75)
  for(const a of roaming)a.visibility=visibility
  if(id===previous)return
  previous=id
  for(const a of roaming)a.x=null
  if(!i&&!j)return
  const town=province(i,j)
  if(!town)return
  const h=town.houses.find(h=>!h.keep&&h.type!==3)
  if(h)Object.assign(roaming[2],{x:h.x,y:town.y+5.654+.22*(h.type%3),z:h.z+.914})
  Object.assign(roaming[4],{x:town.x,y:town.y+9.98,z:town.z})
  Object.assign(roaming[5],{x:town.x,y:town.y+20.63,z:town.z})
  for(const [k,dx,dz] of [[0,5,6],[1,-6,11],[3,-2,10],[6,4,12]]){
   const x=town.x+dx,z=town.z+dz
   if(!outerHit(x,z,1.45)&&!waterLevel(x,z))Object.assign(roaming[k],{x,z,y:k===0?elevation(x,z)+3.81:null})
  }
 }
 return {update(p,t,night,hidden){
  family.visible=!hidden
  if(hidden)return
  placeWild(p)
  const inGarden=smoothstep(p.y,27,47)
  for(const a of skyLife)a.visibility=inGarden
  if(inGarden&&hypot(p.x,p.z-200)<45)for(const a of roaming)a.visibility*=1-inGarden
  for(const a of animals)a.tick(p,t,night)
 }}
}
