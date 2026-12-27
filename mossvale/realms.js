import * as T from './assets/three.module.min.js'
import {river as channelX,waterLevel,outerHit} from './country.js'
import {elevation} from './range.js'
const {sin,cos,PI,hypot,abs,max,min}=Math
const tau=2*PI
export const springGate={x:-12.1,z:9.5}
export const realms=[
 {k:7,x:0,z:200,level:55,name:'Bloomway',approach:18},
 {k:8,x:145,z:200,level:56,name:'Tidal Archive',approach:28},
 {k:8,x:-145,z:200,level:56,name:'Ashen Kiln',approach:28},
 {k:8,x:290,z:200,level:56,name:'Frostfang Crypt',approach:28},
 {k:8,x:-290,z:200,level:56,name:'Heartroot Hollow',approach:28}
]
const sealName=s=>s===0?'central':s<0?'west':'east'
const rock=(i,t)=>({x:sin(t*1.09+i*2.94)*1.31,z:3-4.65*i,y:4.1+i*.5+.19*cos(t*1.6+i)})
const lilies=[[9,12],[13,9],[17,6],[17,11],[12,4],[20,8]]
const mud=(x,z)=>hypot((x-14)/9,(z-8)/7.9)
const river=z=>-8+sin(z*.25)*2.68
// Evaluate contacts on the same substeps as walking and jumping. The player
// keeps world-space altitude when leaving a ledge, including a moving rock.
export function gardenStep(p,m,dt,clock,ledge=null){
 const site=realms[0],v=p.z-site.z
 if(m.climbing){
  const a=m.climbing
  a.t=min(1,a.t+dt/1.22)
  p.x=a.x*(1-a.t);p.z=site.z+a.z*(1-a.t)-7*a.t
  p.y=55+5.4*T.MathUtils.smoothstep(a.t,0,1)
  m.vy=m.queue=m.height=m.vx=m.vz=0
  if(a.t>=1)m.climbing=null
  return
 }
 let y=p.y-55+m.height
 if(m.aboard!=null&&!m.height){
  const next=rock(m.aboard,clock),last=rock(m.aboard,clock-dt)
  p.x+=next.x-last.x;y+=next.y-last.y
 }
 let floor=0,id=null
 const x=p.x,z=v
 if(mud(x,z)<1)floor=-.24
 if(abs(x-river(z))<1.86)floor=-.23
 for(const [a,b] of lilies)if(hypot(x-a,z-b)<2.11)floor=.37
 if(z<=-5.73&&z>=-19.19&&abs(x)<(z< -13?1.85:1.47)&&y>=5.18)floor=5.4
 for(let i=0;i<2;i++){
  const a=rock(i,clock)
  if(hypot(x-a.x,z-a.z)<2.12&&y>=a.y-.15){floor=a.y;id=i}
 }
 if(x<=-2.32&&x>=-15.48&&abs(z+16.4)<1.48&&y>=5.4)floor=5.78
 if(ledge&&ledge.h>55+floor){floor=ledge.h-55;id=null}
 const pad=hypot(x,z-9)<2.17||hypot(x+17,z+7)<2.17
 if(pad&&y<=1.62&&m.vy<=0){
  floor=1.55;y=1.55;m.boost=abs(x)<2.2;m.vy=13.2;m.queue=0;m.land=0
 }
 if(m.queue>0&&m.height<.001&&m.vy===0){m.vy=7.75;m.queue=0;m.land=0}
 m.queue=max(0,m.queue-dt)
 y+=m.vy*dt-9.86*dt*dt;m.vy-=19.72*dt
 if(y<=floor+.012&&m.vy<=0){
  if(m.height>.05)m.land=1
  y=floor;m.vy=0;m.boost=false
 }
 m.height=max(0,y-floor);m.aboard=m.height===0?id:null
 m.perch=!m.height&&ledge&&abs(55+floor-ledge.h)<.01?ledge.s:null
 p.y=site.level+floor
}
export function makeRealms(scene,art,progress,b,actions){
 const {go,tell,begin,home,climb}=actions
 const group=(parent,x=0,y=0,z=0)=>{
  const obj=new T.Group();parent.add(obj);obj.position.set(x,y,z);return obj
 }
 const groups=realms.map(s=>group(scene,s.x,s.level,s.z)),park=groups[0]
 groups.forEach(g=>g.visible=false)
 const enamel=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x140f0c})
 function put(g,key,x,y,z,k=1,mat=enamel){
  const obj=new T.Mesh(typeof key==='string'?art[key]:key,mat)
  obj.position.set(x,y,z);obj.scale.setScalar(k);g.add(obj)
  obj.userData.relic=true;return obj
 }
 const color=(c,a=1)=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide,transparent:a<1,opacity:a,depthWrite:a===1})
 const disk=new T.CircleGeometry(1,54),star=new T.OctahedronGeometry(1),band=new T.TorusGeometry(1,.024,5,38)
 const light=color(0xffee90),frost=color(0x8dffff),gates=[],blooms=[],specks=[],drift=[],items=[],courses=[]
 function gate(g,x,y,z,shade){
  const q=group(g,x,y,z)
  put(q,'Portal',0,0,0)
  const face=group(q,0,2.3,.07)
  put(face,disk,0,0,-.13,1.92,color(shade,.55))
  for(let i=0;i<3;i++)put(face,band,0,0,i*.03,1.8-i*.34,color(i===1?0xf8ffe8:shade,.85))
  for(let j=0;j<9;j++){
   const a=tau*j/9
   const r=put(face,star,1.46*cos(a),1.46*sin(a),.09,.115,light);r.scale.y*=2;r.rotation.z=a
  }
  gates.push(face)
  return q
 }
 const entry=gate(scene,springGate.x,elevation(springGate.x,springGate.z),springGate.z,0x57fce5)
 gate(park,-6.5,0,22,0x8dffee)
 gate(park,-14,0,-13,0x5acbff)
 gate(park,14,0,-13,0xff794d)
 // A high meadow with a cut edge and hanging roots.
 put(park,'Garden',0,-.024,0).scale.set(4.04,1.67,4.04)
 for(const [x,z,k] of [[-22,2,1.05],[-27,-6,.83],[-17,-17,1.08],[23,-10,1.23],[27,-2,.81],[10,-24,.96],[-22,17,1.17],[22,20,.76],[27,12,1.06],[-8,26,1.1]]){
  put(park,'Highflower',x,0,z,k).rotation.y=x*.24
 }
 for(const s of [-1,1]){
  put(park,'SideTree',s*26,0,-16,1.25).rotation.y=s===1?PI:0
  put(park,'SideTree',s*23,0,-22,.89).rotation.y=s===1?PI:0
  const c=scene.userData.canopy
  c?.cliff(s*26,55,184,1.25,-s,7)
  c?.cliff(s*23,55,178,.89,-s,7)
  for(let j=0;j<7;j++){
   const x=s*(16+sin(j)*4),z=-25+3*cos(j*2),k=.66+.25*sin(j)
   put(park,'Tree',x,0,z,k).rotation.y=j
   c?.crown(x,55,200+z,k,4.72*k,7)
  }
 }
 for(let j=0;j<114;j++){
  const x=-23+(j%12)*1.23+.41*cos(j*21),z=1+Math.floor(j/12)*1.38+.49*sin(j*7)
  if(x-river(z)>-2.62)continue
  const f=put(park,'Sunflower',x,0,z,.76+.47*(.5+.5*sin(j*3.78)))
  f.rotation.y=.6+.47*sin(j);f.userData.relic=false;blooms.push(f)
 }
 for(let j=0;j<40;j++){
  const x=4.3+1.31*(j%10),z=16.9+Math.floor(j/10)*1.37+.4*sin(j*11)
  const f=put(park,'Sunflower',x,0,z,.68+.3*cos(j));f.rotation.y=-.94+.2*cos(j);f.userData.relic=false;blooms.push(f)
 }
 // Hand-shaped bands of flowing water, with bright wakes crossing the surface.
 for(let j=0;j<5;j++){
  const path=[],idx=[]
  for(let i=0;i<=128;i++){
   const z=i*.525-33.6,x=river(z),w=2.34-.424*j
   for(const s of [-1,1])path.push(x+w*s,.069+j*.009,z)
   const l=2*i
   if(i)idx.push(l-2,l,l-1,l,l+1,l-1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(path,3));geo.setIndex(idx);geo.computeVertexNormals()
  put(park,geo,0,0,0,1,color([0xb6f9d0,0x31949f,0x295b8d,0x497dc5,0x71e3ee][j]))
 }
 for(let i=0;i<74;i++)drift.push(put(park,star,0,.16,0,1,i%4?frost:light))
 for(let i=0;i<5;i++){
  const r=put(park,disk,14,.073+i*.008,8,1,color([0x95ebbc,0x3aafae,0x26718b,0x1f5386,0x235983][i]))
  r.rotation.x=-PI/2;r.scale.set(9.26-i*.83,8.13-i*.8,1)
 }
 for(let i=0;i<52;i++){
  const a=i*2.4,r=Math.sqrt(i/54)
  specks.push(put(park,star,14+r*8.6*cos(a),.21,8+r*7.6*sin(a),.092,i%3?frost:light))
  if(i%5===0)put(park,'Lotus',14+r*8.6*cos(a),.14,8+r*7.6*sin(a),1.12)
 }
 lilies.forEach(([x,z],i)=>{
  put(park,'Lily',x,.37,z).rotation.y=i*1.4
  if(i<3){
   const item=group(park,x,1.45,z)
   put(item,star,0,0,0,.307,light).scale.y=.646
   put(item,band,0,0,0,.76,light).rotation.x=-PI/2
   items.push(item)
  }
 })
 for(const [x,z] of [[0,9],[-17,-7]])put(park,'Bounce',x,0,z)
 const stones=[0,1].map(i=>put(park,'Float',0,4,i))
 put(park,'Arm',0,5.4,-5.75)
 put(park,'Arm',-2.12,5.78,-16.4).rotation.y=PI/2
 for(let i=0;i<8;i++)put(park,star,-3.6-i*1.47,6.21,-16.4,.117,frost)
 gate(park,-12.81,5.78,-16.4,0x5acbff).rotation.y=PI/2
 for(let i=0;i<6;i++){
  const m=put(park,star,0,1+i*.72,-5.62,.155,light);m.scale.x=.43
 }
 const treasure=[put(park,'Coffer',0,5.42,-16)]
 // Two linked antechambers. Activate the side seals in the indicated order.
 for(let i=1;i<realms.length;i++){
  const g=groups[i],t=['','Tide','Fire','Frost','Root'][i],shade=[0,0x64f3ff,0xff8b41,0x70cfff,0xadff68][i]
  put(g,t+'Hall',0,-.035,0)
  put(g,t+'Hall',0,-.034,23).rotation.y=PI
  for(const s of [-1,1]){
   put(g,t+'Pillar',s*3.6,0,11.5)
   put(g,t+'Pillar',s*4.8,0,29)
  }
  const portals=gate(g,0,0,11.5,shade),seals=[]
  for(const s of (i>2?[-1,0,1]:[-1,1])){
   const x=7*s,z=s===0?24:22
   put(g,t+'Pillar',x,0,z)
   const orb=group(g,x,3.14,z)
   put(orb,star,0,0,0,.62,color(shade))
   put(orb,band,0,0,0,.91,light)
   const ring=put(g,band,x,.107,z,2.41,color(shade));ring.rotation.x=-PI/2
   seals.push({orb,ring,s,x,z})
  }
  const loot=put(g,'Coffer',0,.05,16.6)
  treasure.push(loot);gate(g,0,0,33,0x88ffae)
  courses.push({seals,portals,order:[null,[-1,1],[1,-1],[1,0,-1],[0,-1,1]][i],stage:0})
 }
 // Recycle a small riverside patch as provinces stream in. Use the same
 // bend, bridge and water height functions as the terrain and collision maps.
 const ripples=group(scene),flowers=group(scene),foam=[],heads=[]
 const current=color(0x88fffa,.8),gold=color(0xffea9a,.8)
 for(let j=0;j<53;j++){
  const m=put(ripples,star,0,0,0,1,j%5?current:gold)
  m.userData.relic=false;foam.push(m)
 }
 const fieldMat=enamel.clone();fieldMat.transparent=true
 const stalk=put(flowers,'Highflower',0,0,0,.87,fieldMat)
 for(let i=0;i<35;i++){
  const m=put(flowers,'Sunflower',0,0,0,.69+.24*cos(i*2.36),fieldMat)
  m.userData.relic=false;heads.push(m)
 }
 let lastPatch=''
 function roadside(p,t,night,hidden){
  const row=Math.round((p.z-32)/60),bank=Math.floor(p.x/120),cx=channelX(bank,p.z)
  const dist=abs(cx-p.x)
  ripples.visible=!hidden&&dist<53
  if(ripples.visible){
   current.opacity=(.49+night*.48)*(1-T.MathUtils.smoothstep(dist,29,52));gold.opacity=current.opacity
   for(let i=0;i<foam.length;i++){
    const m=foam[i],z=((i*7.719+t*2.65-p.z+36)%72+72)%72+p.z-36
    const x=channelX(bank,z)+2.88*sin(i*74.7+sin(z*.13))
    m.visible=waterLevel(x,z)===1.79
    if(!m.visible)continue
    m.position.set(x,1.877+.061*sin(t*3+i),z)
    m.scale.set(.086,.048,.82+.541*cos(i)).multiplyScalar(1-T.MathUtils.smoothstep(abs(p.z-z),24,36))
    m.rotation.y=Math.atan2(channelX(bank,z+.5)-channelX(bank,z-.5),1)
   }
  }
  const z0=row*60+32,x0=channelX(bank,z0)+((row+bank)%2===0?11:-11)
  const d=hypot(p.x-x0,p.z-z0)
  flowers.visible=!hidden&&d<29
  if(!flowers.visible)return
  const key=bank+':'+row
  if(lastPatch!==key){
   lastPatch=key
   stalk.position.set(x0,elevation(x0,z0)-.24,z0)
   stalk.visible=!outerHit(x0,z0,2)&&!waterLevel(x0,z0)
   heads.forEach((m,i)=>{
    const x=x0+(i%5-2)*1.25+.3*sin(3*i),z=z0+Math.floor(i/5)*1.34+.31*sin(i)+1.2
    m.visible=!waterLevel(x,z)&&!outerHit(x,z,.3)
    m.position.set(x,elevation(x,z)-.11,z);m.rotation.y=sin(i)
   })
  }
  fieldMat.opacity=1-T.MathUtils.smoothstep(d,19,29)
  for(let i=0;i<heads.length;i++)heads[i].rotation.z=.18*sin(t*2.17+i*.39)
 }


 function enter(i){if(i>0&&i<realms.length){courses[i-1].stage=0;realms[i].unlocked=false}}
 function update(p,t,night,deck,room){
  roadside(p,t,night,!!room||!!deck||p.y>35)
  entry.visible=!room&&hypot(p.x-springGate.x,p.z-springGate.z)<78
  const index=realms.indexOf(deck)
  groups.forEach((g,i)=>g.visible=!room&&(index===i||!deck&&p.y>23&&hypot(p.x-realms[i].x,p.z-200)<88))
  gates.forEach(g=>g.rotation.z=t*.69)
  treasure.forEach((obj,i)=>obj.visible=!progress.data.opened.includes(i))
  if(park.visible){
   stones.forEach((m,i)=>{const a=rock(i,t);m.position.set(a.x,a.y,a.z)})
   for(const m of blooms)m.rotation.z=.17*sin(t*2.23+.43*m.position.x+.22*m.position.z)+.05*sin(5*t)
   items.forEach((m,i)=>{m.visible=!progress.data.log[0].tokens.includes(i);m.position.y=1.58+.29*sin(t*3+i);m.rotation.y=t})
   specks.forEach((m,i)=>{m.position.y=.25+(.19+.12*night)*(1+sin(t*2+i));m.scale.setScalar(.065+.089*night+.039*sin(t*4+i))})
   drift.forEach((m,i)=>{
    const z=((i*4.17+t*(3+i%4))%66)-33
    m.position.set(river(z)+1.82*sin(i*113.8),.165,z);m.scale.set(.077,.045,.27+.24*sin(i))
    m.rotation.y=Math.atan(.67*cos(z*.25))
   })
  }
  if(index>0){
   const c=courses[index-1]
   for(const {s,orb,ring} of c.seals){
    const done=c.order.indexOf(s)<c.stage
    ring.material.color.setHex(done?0x85ffae:0xffb159)
    orb.visible=!done;orb.rotation.y=t*1.8;orb.position.y=3.22+.22*sin(4*t)
   }
   deck.unlocked=c.stage===c.order.length&&(progress.data.peace||b.won)
   c.portals.visible=c.stage===c.order.length
   treasure[index].visible&&=c.stage===c.order.length
  }
 }
 function prompt(p,deck){
  const i=realms.indexOf(deck)
  if(i<0)return !deck&&hypot(p.x-springGate.x,p.z-springGate.z)<2.84?['Portal to Bloomway',()=>go(0)]:null
  const x=p.x-deck.x,z=p.z-deck.z,h=p.y-deck.level
  const near=(u,v,r=3)=>hypot(x-u,z-v)<r
  if(i===0){
   if(near(-6.5,22))return ['Portal to Liberty Spring',home]
   if(near(-12.81,-16.4)&&h>5)return ['High gate to Tidal Archive',()=>go(1)]
   if(near(-14,-13))return ['Enter Tidal Archive',()=>go(1)]
   if(near(14,-13))return ['Enter Ashen Kiln',()=>go(2)]
   if(near(0,-16)&&h>5)return ['Search the stone hand',()=>tell(progress.chest(0))]
   if(near(0,-5.75,3.46)&&h<5)return ['Climb the statue arm',climb]
   const j=lilies.slice(0,3).findIndex(([u,v],j)=>near(u,v,2.17)&&!progress.data.log[0].tokens.includes(j))
   if(j>=0)return ['Collect lily light',()=>tell(progress.mark('lily',j)||'Speak with Mira at Liberty Spring to collect these lights.')]
  }else{
   if(near(0,33))return ['Portal to Bloomway',()=>go(0)]
   const c=courses[i-1],guarded=b.enemies.some(a=>a.hp)
   if(guarded)return null
   const seal=c.seals.find(a=>c.order.indexOf(a.s)>=c.stage&&near(a.x,a.z,3.17))
   if(seal)return ['Activate the '+sealName(seal.s)+' seal',()=>{
    if(c.order[c.stage]!==seal.s){tell('Try the '+sealName(c.order[c.stage])+' seal first.');return}
    c.stage++
    if(!progress.data.peace)b.patrol(deck,i,c.stage)
    tell(progress.data.peace?'Seal lit':'Defeat the sentries')
   }]
   if(c.stage===c.order.length&&near(0,16.6,2.46)&&!progress.data.opened.includes(i))return ['Open vault chest',()=>tell(progress.chest(i))]
   if(c.stage===c.order.length&&near(0,11.5,3.12))return progress.data.peace?['Explore the sanctum',()=>{p.z=deck.z+7;tell('A silent sanctuary · No monsters in Explore mode')}]:['Challenge '+['','Nacre','Solara','Rime','Mora'][i],()=>begin(i+1)]
  }
 }
 function hint(p,deck){
  const i=realms.indexOf(deck)
  if(i===0){
   if(p.x>18&&p.z>214)return 'East gate · Ashen Kiln'
   if(p.y>59.85&&p.x< -2.32)return 'Follow the lights to the high gate'
   if(p.y>59.85&&p.z<195)return 'Run north along the arm to the treasure'
   if(p.z<199)return 'West gate · Tidal Archive   /   East gate · Ashen Kiln'
   if(p.x>5)return 'Lily lights · Step onto a pad and press E'
   return 'Run north onto the mushroom · Jump across the rocks'
  }
  if(i>0){
   const c=courses[i-1]
   if(b.enemies.some(a=>a.hp))return 'Clear the sentries to continue'
   return c.stage<c.order.length?'Seals '+c.stage+'/'+c.order.length+' · Light the '+sealName(c.order[c.stage])+' seal with E':progress.data.peace?'Vault open · Walk north to explore':'Vault open · Enter the north portal'
  }
  return ''
 }
 return {update,prompt,enter,hint}
}
