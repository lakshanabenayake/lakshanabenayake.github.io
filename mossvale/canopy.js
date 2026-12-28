// Branches and roofs share one world-space lookup for climbing, landing and walking.
import {trunkHit} from './giants.js?v=21'
import {makeTraversal} from './traversal.js?v=21'
import * as T from './assets/three.module.min.js'
import {elevation} from './range.js'
const {min,max,abs,sin,cos,hypot,PI,floor}=Math
const clamp=(x,l,h)=>max(l,min(x,h))
const ease=t=>t*t*(3-2*t)
const rise=t=>.98*t+.11*sin(t*PI*2)
const crook=t=>.26*sin(PI*t)
function limbGeometry(){
 const xyz=[],colors=[],indices=[],ink=new T.Color()
 function vertex(x,y,z,c){
  xyz.push(x,y,z);colors.push(...ink.setHex(c).toArray())
 }
 // Tapered bark, a moss cap and fine gilt bindings at the growing tip.
 const palette=[0xa3cc59,0x71a647,0x735034,0x59352c,0x805139,0x574033,0x643e32,0x543630,0x8c563e,0x719741]
 const steps=[0,.09,.21,.33,.41,.426,.56,.68,.79,.83,.845,.93,.946,1]
 for(let i=0;i<steps.length;i++){
  const t=steps[i],r=.64-.31*t,band=i===4||i===9||i===11
  for(let j=0;j<10;j++){
   const a=(j-.5)*PI/5,b=a+PI/5,c=band?0xfbd278:palette[j]
   const d=r+(band?.018:0)
   for(const u of [a,b])vertex(t,rise(t)+d*(cos(u)-1)*.86,crook(t)+d*sin(u),c)
   if(i){const l=xyz.length/3-2;indices.push(l-20,l,l+1,l-20,l+1,l-19)}
  }
 }
 const offset=xyz.length/3-20
 for(let i=1;i<9;i++)indices.push(offset,offset+i*2,offset+i*2+1)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.userData.shades=new Uint8Array(xyz.length/3*4)
 for(let i=0;i<colors.length;i+=3){
  const rgb=ink.fromArray(colors,i).getHex()
  g.userData.shades.set([rgb>>16,(rgb>>8)&255,rgb&255,255],i/3*4)
 }
 g.setIndex(indices);g.computeVertexNormals();return g
}
const wood=limbGeometry()
export function makeCanopy(scene,keeps=[]){
 const cells=new Map(),visible=new Map()
 const mats=Array.from({length:10},(_,i)=>new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,transparent:i<9,opacity:(i+1)/10}))
 const key=(i,j)=>i+','+j
 function register(s){
  const ids=[]
  for(let i=floor((s.x-s.w)/12);i<=floor((s.x+s.w)/12);i++)
   for(let j=floor((s.z-s.d)/12);j<=floor((s.z+s.d)/12);j++){
    const id=key(i,j)
    if(!cells.has(id))cells.set(id,new Set())
    cells.get(id).add(s);ids.push(id)
   }
  return ()=>{
   for(const id of ids){
    const cell=cells.get(id)
    cell.delete(s);if(!cell.size)cells.delete(id)
   }
   visible.get(s)?.removeFromParent();visible.delete(s)
  }
 }
 function house(x,y,z,name){
  return register({x,z,w:2.17,d:2.17,h:y+2.57,base:y,shape:'spire',peak:2.16,name})
 }
 function roof(x,z,w,d,h,name,shape='flat',peak=0){
  return register({x,z,w,d,h,name,shape,peak})
 }
 function tree(x,y,z,size,high=3.1*size){
  const guide=x===22&&z===-9
  // A trunk ends at its own crown. Only a few large trees carry extra limbs.
  if(!guide&&(size<.97||abs(sin(x*71.3+z*19.7))>.26))
   return crown(x,y,z,size,high+.89*size)
  const a=guide?Math.atan2(2.5,-5):x*1.137+z*3.135
  const forks=[a,a+2.54].map((dir,i)=>({
   dx:cos(dir),dz:sin(dir),len:guide&&!i?3.48:clamp((i?3.64:5.17)*size,2.9,6.8)
  }))
  return register({x,z,h:y+high,w:8,d:8,tree:true,forks,name:'tree'})
 }
 // Tall trees have a sequence of reachable perches. Leave a clear space
 // between each pair for climbing, swinging and gliding.
 function giant({x,y,z,r,h,kind,angle,level,leafTier=.51}){
  const clear=[]
  const top=kind===2?h+.5:h+1.42
  if(kind===2){
   clear.push(register({x,z,w:2.27,d:2.27,h:y+h*leafTier+.24,tree:true,radius:r,shape:'crown',leaf:true,name:'clover leaf'}))
  }
  for(let k=1;kind!==2&&k*13<top-5;k++){
   const a=angle+k*2.37
   const forks=[a,a+2.76].map(dir=>({dx:cos(dir),dz:sin(dir),len:5.7}))
   let forkY=y+13*k
   if(level!=null&&forkY>level-2&&forkY<level+5){
    forkY=level+5<y+top-3?level+5:level-2.6
   }
   clear.push(register({x,z,w:7,d:7,h:forkY,tree:true,forks,radius:r,name:'high bough'}))
  }
  const w=kind===2?4.95:2.54
  clear.push(register({x,z,w,d:w,h:y+top,tree:true,radius:r,shape:'crown',name:'giant crown'}))
  return ()=>clear.forEach(f=>f())
 }
 function crown(x,y,z,size,high=4.08*size,zone=0){
  const r=clamp(size*1.02,.77,1.52)
  return register({x,z,h:y+high,w:r,d:r,tree:true,shape:'crown',name:'tree crown',zone})
 }
 function cliff(x,y,z,size,sign,zone=0){
  const done=[]
  for(let k=0;k<=8;k++){
   const u=k*.91
   done.push(crown(x+sign*u*size,y,z,size,(k===0?7.04:5.91+max(0,u-4.18)**2*.204)*size,zone))
  }
  return ()=>done.forEach(f=>f())
 }
 function towers(x,y,z,outer){
  const list=outer?[[0,-7,13.6,2.31],[-6.59,-5.72,10.8,1.97],[6.59,-5.72,10.8,1.97],[6.61,6,6.62,1.68],[-6.61,6,6.62,1.68]]:
    [[-5.54,5.36,5.55,1.31],[5.54,5.36,5.55,1.31],[-5,-3.4,10,1.72],[5,-3.4,10,1.72],[0,-4,12.4,1.96]]
  return list.map(([u,v,h,r])=>roof(x+u,z+v,r*1.34,r*1.34,y+h,'castle tower','turret',r*2.63))
 }
 function village(t){
  const clear=[]
  for(const h of t.houses)if(!h.keep){
   clear.push(h.type===3?roof(h.x,h.z,2.97,2.45,t.y+3.88,h.name):roof(h.x,h.z,3.02,2.55,t.y+3.21,h.name,'gable',2.41+.22*(h.type%3)))
  }
  if(t.castle){
   clear.push(...towers(t.x,t.y,t.z,true))
   clear.push(roof(t.x,t.z-6.35,8.35,3.46,t.y+8.51,'keep'))
   for(const s of [-1,1]){
    clear.push(roof(t.x+s*7.25,t.z+1,1.18,5.62,t.y+3.68,'battlements'))
    clear.push(roof(t.x+s*5.14,t.z+6,3.61,1.56,t.y+3.74,'battlements'))
   }
  }
  return ()=>clear.forEach(fn=>fn())
 }
 roof(7.45,2.35,2.51,2.15,3.49,'Moss Market')
 roof(4.64,2.62,.865,2.55,.2,'market stairs','steps')
 roof(13.1,4.4,2.41,2.36,3.31,'Sunrise Bakery','round',2.25)
 roof(17,-6.5,3.13,2.73,2.96,'tea house','gable',2.56)
 roof(20,.72,2.6,2.48,3.08,'Willow Inn','bow',3.59)
 roof(-8,18.2,2.6,2.48,3.08,'River Post','bow',2.84)
 roof(-10.88,3.3,2.64,2.48,3.77,'Starwatch Tower','spire',4.33)
 roof(7,18.55,2.54,2.54,6.2,'windmill','spire',2.48)
 for(const [x,z,w,h] of [[-18,-17,6.4,11.8],[-10.7,-20.3,5.28,7.9],[5,-22,8.8,15.4],[17.8,-21.5,6.2,12.2]])roof(x,z,w/2+.37,2.34,h+.25,'ruins')
 for(const [x,z,name] of keeps){
  towers(x,3.85,z,false)
  roof(x,z-3.42,6.25,2.61,11.82,name)
  for(const s of [-1,1]){
   roof(x+s*5.7,z+2.2,.71,3.9,7.18,'rampart')
   roof(x+s*3.67,z+5.43,2.48,.71,7.18,'rampart')
  }
 }
 function height(s,x,z){
  const u=abs(x-s.x),v=abs(z-s.z)
  if(u>s.w||v>s.d)return -Infinity
  if(s.forks){
   let h=-Infinity
   for(const f of s.forks){
    const a=(x-s.x)*f.dx+(z-s.z)*f.dz,t=clamp(a/f.len,0,1)
    const b=(z-s.z)*f.dx-(x-s.x)*f.dz-crook(t)
    if(hypot(a-f.len*t,b)<.82-.21*t)h=max(h,s.h+rise(t))
   }
   return h
  }
  const t=max(0,1-u/(s.w-.13))
  switch(s.shape){
   case 'crown':return hypot(u,v)<=s.w?s.h:-Infinity
   case 'turret':{
    const r=hypot(u,v)
    if(r>s.w)return -Infinity
    // Match the six flared rings on the modeled tile roof, leaving a foothold around the finial.
    return s.h+s.peak*(1-(max(0,r-.36)/(s.w-.36))**.82)
   }
   case 'steps':return clamp(1+Math.round((4.76-z)/.342),1,13)*.247+.061
   case 'round':return s.h+Math.sqrt(max(0,s.peak*s.peak-u*u))
   case 'gable':return s.h+s.peak*t**(s.x===17&&s.z===-6.5?1:1.41)
   case 'bow':return s.h+s.peak*(.72*t*t+.28*t)
   case 'spire':return s.h+s.peak*max(0,1-hypot(u,v)/2.17)**1.28
   default:return s.h
  }
 }
 function at(x,z,feet,allow=.12,zone=0){
  let hit=!zone&&scene.userData.canopy?.towns?.floor(x,z,feet,allow)||null
  if(hit&&feet<hit.h+2.4)return hit
  const cell=cells.get(key(floor(x/12),floor(z/12)))
  if(cell)for(const s of cell){
   if((s.zone||0)!==zone)continue
   const h=height(s,x,z)
   if(h!==-Infinity&&h<=feet+allow&&(!hit||h>hit.h))hit={s,h}
  }
  return hit
 }
 function nearby(x,z,r,zone=0){
  const group=new Set()
  for(let i=floor((x-r)/12);i<=floor((x+r)/12);i++)
   for(let j=floor((z-r)/12);j<=floor((z+r)/12);j++){
    const cell=cells.get(key(i,j))
    if(cell)for(const s of cell)if((s.zone||0)===zone)group.add(s)
   }
  return group
 }
 function target(p,zone=0){
  let best=null
  const i=floor(p.x/12),j=floor(p.z/12)
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
   const cell=cells.get(key(a,b))
   if(!cell)continue
   for(const s of cell){
    if((s.zone||0)!==zone)continue
    if(s.base!=null&&p.y<s.base-.3)continue
    const u=p.x-s.x,v=p.z-s.z
    const tower=s.shape==='turret'
    const dist=tower?max(0,hypot(u,v)-s.w-.44):s.tree?max(0,hypot(u,v)-(s.radius||0)):hypot(max(0,abs(u)-s.w),max(0,abs(v)-s.d))
    const score=dist+(s.radius?(s.h-p.y)*.002:0)-(tower&&dist<.85?1:s.tree&&dist<1.48?1.55:0)
    if(dist>(s.tree?2.76:1.83)||best&&score>=best.score)continue
    let x,z,dx,dz,lipX,lipZ
    if(s.forks){
     const f=s.radius?s.forks.reduce((a,b)=>a.dx*u+a.dz*v>b.dx*u+b.dz*v?a:b):s.forks[0];dx=f.dx;dz=f.dz
     const reach=s.radius?s.radius+1.16:1.27
     x=s.x+dx*reach-dz*crook(reach/f.len);z=s.z+dz*reach+dx*crook(reach/f.len)
     const k=(s.radius?s.radius+.39:.59)/(hypot(u,v)||1)
     lipX=s.x+u*k;lipZ=s.z+v*k
    }else if(s.tree||tower){
     const k=hypot(u,v)||1
     dx=-u/k;dz=-v/k
     x=s.x-dx*(tower?.29:0);z=s.z-dz*(tower?.29:0)
     if(s.leaf){x-=dx*1.35;z-=dz*1.35}
     const lip=tower?s.w+.14:s.radius?s.radius+.39:.51
     lipX=s.x-dx*lip;lipZ=s.z-dz*lip
    }else{
     dx=abs(u)-s.w>abs(v)-s.d?-Math.sign(u):0
     dz=dx?0:-Math.sign(v)
     x=s.x+clamp(u,-max(.1,s.w-.86),max(.1,s.w-.86))
     z=s.z+clamp(v,-max(.1,s.d-.86),max(.1,s.d-.86))
     if(s.shape==='steps'){x=s.x;z=.64;dx=0;dz=-1}
     lipX=dx?s.x-dx*(s.w+.22):x
     lipZ=dz?s.z-dz*(s.d+.22):z
     if(s.shape==='steps'){lipX=x;lipZ=4.88}
    }
    const h=height(s,x,z)
    if(h<=p.y+.55||h<elevation(x,z)+.25)continue
    best={x,z,h,dx,dz,s,dist,score,lipX,lipZ}
   }
  }
  return best
 }
 function update(p,hidden){
  const active=new Set()
  if(!hidden){
   const i=floor(p.x/12),j=floor(p.z/12)
   for(let a=i-4;a<=i+4;a++)for(let b=j-4;b<=j+4;b++){
    const cell=cells.get(key(a,b))
    if(!cell)continue
    for(const s of cell){
     if(!s.forks||active.has(s))continue
     const d=hypot(p.x-s.x,p.z-s.z)
     if(d>=43)continue
     active.add(s)
     let root=visible.get(s)
     if(!root){
      root=new T.Group();scene.add(root);visible.set(s,root)
      root.position.set(s.x,s.h,s.z)
      for(const f of s.forks){
       const o=new T.Mesh(wood,mats[9]);o.userData.relic=true;o.receiveShadow=true
       o.scale.x=f.len;o.rotation.y=-Math.atan2(f.dz,f.dx)
       root.add(o)
      }
     }
     for(const child of root.children)child.material=mats[clamp(floor((43-d)*.81),0,9)]
    }
   }
  }
  for(const [s,root] of visible)if(!active.has(s)){root.removeFromParent();visible.delete(s)}
 }
 return scene.userData.canopy={at,target,house,tree,giant,blocked:trunkHit,crown,cliff,roof,village,update,nearby,height,trail:makeTraversal(nearby,height),get size(){return cells.size}}
}
export function climbStep(p,m,dt){
 const a=m.climbing,r=a.route
 a.t=min(1,a.t+dt/a.duration)
 const t=a.t,reach=ease(min(1,t/.22)),up=ease(min(1,max(0,t-.09)/.91))
 const pull=r.s.shape==='steps'?up:r.s.shape==='turret'?ease(max(0,t-.61)/.39):ease(max(0,t-.7)/.3)
 p.x=T.MathUtils.lerp(T.MathUtils.lerp(a.x,r.lipX,reach),r.x,pull)
 p.z=T.MathUtils.lerp(T.MathUtils.lerp(a.z,r.lipZ,reach),r.z,pull)
 p.y=T.MathUtils.lerp(a.y,r.h,up)+.28*sin(PI*pull)
 m.queue=m.height=m.vy=m.vx=m.vz=m.speed=0
 if(t>=1){m.climbing=null;m.support=true;m.perch=r.s}
}

