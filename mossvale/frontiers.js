import * as T from './assets/three.module.min.js'
import {district,nearby,regions,province,seed} from './country.js'
import {elevation} from './range.js'
import {wildEncounter} from './wilds.js'
import {stone,pads} from './footing.js'
import {contract,species} from './routes.js'
import {realms} from './realms.js'
const {sin,cos,hypot,abs,PI}=Math
const star=new T.OctahedronGeometry(1),ring=new T.TorusGeometry(1,.023,5,32),disc=new T.CircleGeometry(1,42)
const colors=[0xffa6cf,0x8bfaff,0xffb63c,0xdd90ff,0x87ff9e,0xffe599]
const meet=(t)=>province(t.i+1,t.i===-1&&!t.j?1:t.j)
function direction(p,d){
 const x=d.x-p.x,z=d.z-p.z
 return Math.round(hypot(x,z))+' m '+['N','NE','E','SE','S','SW','W','NW'][(Math.round(Math.atan2(x,-z)*4/PI)+8)%8]
}
export function createFrontiers(scene,art,profile,{go,tell,travel}){
 const live=new Map()
 function build(t,village){
  const q=village?t:t.course,g=new T.Group(),k=t.zone
  scene.add(g);g.position.set(q.x,q.y,q.z)
  if(!village)g.scale.x=q.flip
  const enamel=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true})
  const removers=[]
  const materials=[enamel],animations=[]
  function glowing(color){
   const m=new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true});materials.push(m);return m
  }
  const shine=glowing(colors[k]),gold=glowing(0xffed8d)
  function add(key,x,y,z,s=1,mat=enamel){
   const o=new T.Mesh(typeof key==='string'?art[key]:key,mat)
   o.userData.relic=true;o.position.set(x,y,z);o.scale.setScalar(s);g.add(o);return o
  }
  function grove(x,z,s){
   const wx=q.x+x*(village?1:q.flip),wz=q.z+z,y=elevation(wx,wz)-.14
   add('Grove'+k,x,y-q.y,z,s).rotation.y=x*3.03
   if(scene.userData.canopy)removers.push(scene.userData.canopy.tree(wx,y,wz,s,4.24*s))
  }
  function gem(x,y,z,size,material){
   const m=add(star,x,y,z,size,material)
   m.scale.y*=1.84
   animations.push(time=>{m.position.y=y+.14*sin(2.39*time+z);m.rotation.y=time})
   return m
  }
  if(village){
   add('Shrine'+k,5.46,0,12.9)
   gem(5.46,4.27,12.9,.24,gold)
   for(const s of [-1,1]){
    grove(s*12.7,12,.96)
    grove(s*14,-9,1.12)
    grove(s*5,-15,.91)
    for(let j=0;j<4;j++){
     const x=s*(19+seed(t.i,t.j,j+130)*6),z=-16+j*10
     if(abs(q.x+x-t.course.x)<16&&abs(q.z+z-t.course.z)<18)continue
     grove(x,z,.65+.41*seed(t.i,t.j,j+210))
    }
   }
  }else{
   for(const [x,z,s] of [[-11,10,.81],[-10,-4,.72],[11.9,-7.65,.72],[10,12,.72],[-11,-12,.9],[4,-13,.66]])grove(x,z,s)
   add('Highflower',-9,0,1,.84).rotation.y=q.phase
   add('Highflower',11,0,-11,1.08)
   add('SideTree',11,0,-8,.67).rotation.y=PI
   if(scene.userData.canopy)removers.push(scene.userData.canopy.cliff(q.x+11*q.flip,q.y,q.z-8,.67,-q.flip))
   for(let j=0;j<11;j++){
    const bloom=add('Sunflower',-10+j%3*1.32,0,5+Math.floor(j/3)*1.28,.56+.12*cos(j))
    bloom.rotation.y=1.1+.3*cos(j)
    animations.push(time=>bloom.rotation.z=.16*sin(2*time+j))
   }
   // A shallow lagoon and moonlit eddies. Shared discs keep the waterline
   // aligned with the flat patch in the terrain mesh, including at night.
   for(let j=0;j<4;j++){
    const pool=add(disc,7,.085+j*.015,4,1,glowing([colors[k],0x4bdad6,0x258dad,0x256288][j]))
    pool.rotation.x=-PI/2;pool.scale.set(5-j*.51,5.93-j*.58,1)
   }
   for(let i=0;i<19;i++){
    const a=i*2.4,r=3.84+.16*sin(i*17)
    if(i%5===0)add('Lotus',7+r*cos(a),.18,4+1.12*r*sin(a),.77)
    const fleck=add(star,0,.19,0,.065,i%3?shine:gold)
    animations.push(time=>{
     fleck.position.set(7+r*cos(a+time*.14),.28+.12*sin(time*3+i),4+1.16*r*sin(a+time*.14))
     fleck.scale.set(.057,.054,.27);fleck.rotation.y=-a-time*.14
    })
   }
   pads.forEach(([x,z],i)=>{
    add('Lily',x,.61,z,.82).rotation.y=i*1.5
    const mote=gem(x,1.67,z,.21,gold)
    animations.push(()=>mote.visible=contract(profile,t).wants('pad'+i))
   })
   add('Bounce',0,0,8)
   for(let i=0;i<2;i++){
    const m=add('Float',0,0,0)
    animations.push(time=>{const v=stone(q,i,time);m.position.set(q.flip*(v.x-q.x),v.y-q.y,v.z-q.z)})
   }
   add('Arm',0,4.97,-5.1,.64)
   for(let i=0;i<6;i++)gem(0,.74+.7*i,-4.96,.103,shine)
   gem(0,5.96,-11.4,.36,gold)
   const companion=new T.Group()
   companion.position.set(-5,0,1);g.add(companion)
   animations.push(wildEncounter(companion,art,k))
   if(q.cave){
    add('Burrow',-7,0,-10)
    for(const s of [-1,1])gem(-7+s*1.62,1.23,-8.9,.145,shine)
   }
   add('Portal',7,0,-6)
   const vortex=add(disc,7,2.3,-6.1,1.86,glowing(0x35838d))
   for(let j=0;j<4;j++){
    const band=add(ring,7,2.3,-5.92,j*.37+.43,j%2?shine:gold)
    animations.push(time=>band.scale.setScalar(j*.37+.43+.1*sin(time*2-j)))
   }
   animations.push(time=>vortex.rotation.z=time*.41)
  }
  // Wind carries petals, snow or sparks on biome-specific paths.
  for(let i=0;i<17;i++){
   const drift=add(star,0,0,0,1,i%4?shine:gold)
   const r=4+9*seed(t.i,t.j,301+i),phase=2.4*i+t.course.phase
   drift.scale.set(.048,k===0||k===2?.106:.049,.037)
   animations.push(time=>{
    const a=time*.16+phase
    drift.position.set(cos(a)*r,k===3?2+1.41*sin(a*6):.4+((phase*7+time*(k===1?-1.03:-.69))%8+8)%8,sin(a)*r)
    drift.rotation.z=phase+time*1.41
   })
  }
  return {q,g,update(time,night,d){
   const opacity=1-T.MathUtils.smoothstep(d,44,86)
   g.visible=opacity>.001
   if(!g.visible)return
   for(const mat of materials)mat.opacity=opacity
   enamel.emissive.setHex(colors[k]).multiplyScalar(.035+night*.22)
   for(const run of animations)run(time,night,opacity)
  },dispose(){
   for(const remove of removers)remove()
   const mats=new Set()
   g.traverse(o=>{if(o.material)mats.add(o.material)})
   for(const mat of mats)mat.dispose()
   g.removeFromParent()
  }}
 }
 function update(p,time,night,hidden,m){
  const keep=new Set()
  if(!hidden)for(const t of nearby(p.x,p.z,185)){
   for(const village of [true,false]){
    const q=village?t:t.course,d=hypot(p.x-q.x,p.z-q.z)
    if(d>89)continue
    const id=t.key+(village?'v':'c')
    if(!live.has(id))live.set(id,build(t,village))
    keep.add(id);live.get(id).update(time,night,d)
   }
  }
  for(const [id,patch] of live)if(!keep.has(id)){patch.dispose();live.delete(id)}
  if(hidden||!m)return
  const t=district(p.x,p.z)
  if(!t||hypot(p.x-t.course.x,p.z-t.course.z)>14)return
  const msg=contract(profile,t).mark(m.boost?'boost':'rock'+m.rock)
  if(msg)tell(msg)
 }
 function prompt(p,m){
  const t=district(p.x,p.z)
  if(!t)return
  const q=t.course,job=contract(profile,t)
  if(hypot(p.x-t.x-5.46,p.z-t.z-12.9)<2.95)return ['Travel to '+regions[t.zone]+' trail',()=>travel(t,true)]
  const x=(p.x-q.x)*q.flip,z=p.z-q.z,h=p.y+m.height-q.y
  if(abs(x)>14||abs(z)>16||m.climbing)return
  const near=(a,b,r=2.8)=>hypot(x-a,z-b)<r
  const reward=(s,fallback)=>()=>tell(job.mark(s)||fallback)
  if(h<2.4){
   if(near(-5,1,3.15))return ['Greet the '+species[t.zone],reward('wild','A quiet moment with the '+species[t.zone])]
   if(near(7,-6))return ['Portal to '+meet(t).name,()=>travel(meet(t),false)]
   if(q.cave&&near(-7,-9,2.97))return ['Enter '+realms[q.cave].name,()=>{
    if(!profile.data.found.includes(q.cave)){profile.data.found.push(q.cave);profile.save()}
    go(q.cave)
   }]
   if(near(0,-5.1,2.3))return ['Climb the stone arm',()=>{m.climbing={t:0,x:p.x,z:p.z,y:p.y,q};m.vy=m.height=m.queue=0}]
   const i=pads.findIndex(([a,b],i)=>near(a,b,1.85)&&job.wants('pad'+i))
   if(i>=0)return ['Gather lily light',reward('pad'+i,'Lily light')]
  }
  if(h>4.7&&near(0,-11.4,2))return ['Search the stone hand',reward('hand','The light points back to '+t.name)]
 }
 function hint(p){
  const t=district(p.x,p.z)
  if(!t)return ''
  const q=t.course,d=hypot(p.x-q.x,p.z-q.z),job=contract(profile,t)
  if(job.ready)return 'Return to '+t.name+' · '+direction(p,t)
  if(d<17){
   const clue=q.flip===1?'west':'east'
   if(job.active)return job.goal+(q.cave?' · Hidden path '+clue:'')
   return q.cave?'A hidden path lies to the '+clue:'Bounce north or climb the arm with E'
  }
  if(job.active)return job.goal+' · Trail '+direction(p,q)
  if(hypot(p.x-t.x,p.z-t.z)<18)return regions[t.zone]+' · '+(job.done?'Trail '+direction(p,q):'Talk to a villager with E')
  return ''
 }
 return {update,prompt,hint,get count(){return live.size}}
}
