// The forest map, navigation grid and streamed meshes share the same seeded layout.
import * as T from './assets/three.module.min.js'
import {seed,district,trails,channel} from './country.js'
import {elevation,keeps,peaks} from './range.js'
import {reserved} from './sites.js'
import {islands} from './sky.js'
import {realms} from './realms.js'
const {abs,cos,sin,hypot,round,PI}=Math
const tau=2*PI
const kinds=[
 ['Redwood Cathedral','Copper bark and high boughs',49,2.06],
 ['Silverleaf Rise','White birches and wildflowers',37,1.13],
 ['Cloverveil','Giant parasol leaves',26,.59],
 ['Mossheart Wood','Old oaks and hanging vines',34,1.84]
]
const landmarks=[[-1,0],[-2,-1],[1,-1],[3,0]]
const cache=new Map()
const row=z=>round((z-60)/120)
const roadX=(i,z)=>120*i-trails(120*i,z)[0]*(i%2?-1:1)

function layout(i,j){
 const x0=i*120,z0=j*120+60,home=landmarks.findIndex(([a,b])=>a===i&&b===j)
 if(home<0&&(seed(i,j,847)>.48||hypot(x0,z0)<150))return null
 const isles=islands(x0,z0)
 if(hypot(isles[0].x-x0,isles[0].z-z0)<18||realms.some(t=>hypot(t.x-x0,t.z-z0)<55))return null
 const kind=home<0?Math.floor(seed(i,j,831)*4):home
 const [name,note,H,R]=kinds[kind],trees=[]
 const z=z0+9,x=roadX(i,z)
 for(let n=0;n<40;n++){
  const rand=m=>seed(i,j,912+16*n+m)
  const sign=n%2?1:-1,outer=n>=20
  const v=z0-26+(Math.floor(n/2)%10)*5.8+rand(0)*2.1
  const u=roadX(i,v)+sign*(outer?13+rand(1)*11:5.35+rand(1)*3.38)
  const r=R*(.74+.45*rand(2)),h=H*(.74+.47*rand(3))
  const town=district(u,v),q=town?.course
  if(home<0&&abs(u-x0)+r>18||abs(u-x0)>28||abs(channel(u,v))<10||reserved(u,v)||abs(trails(u,v)[0])<r+2.9||
     town&&(hypot(u-town.x,v-town.z)<22||abs(u-q.x)<16&&abs(v-q.z)<18)||
     isles.some(t=>hypot(t.x-u,t.z-v)<15)||
     keeps.concat(peaks).some(([a,b])=>hypot(a-u,b-v)<14)||
     trees.some(t=>hypot(t.x-u,t.z-v)<t.r+r+2.4))continue
  const y=elevation(u,v)
  if(y>23||abs(elevation(u+r,v)-elevation(u-r,v))>3.6)continue
  trees.push({kind,x:u,y,z:v,r,h,angle:tau*rand(4),variant:n%3})
 }
 return trees.length<8?null:{name,note,kind,x,z,x0,z0,trees,forest:true,approach:0}
}
export function grove(i,j){
 const key=i+','+j
 if(!cache.has(key)){
  if(cache.size>=160)cache.delete(cache.keys().next().value)
  cache.set(key,layout(i,j))
 }
 return cache.get(key)
}
export function forestStops(x,z){
 const stops=landmarks.map(([i,j])=>grove(i,j))
 if(hypot(x,z)>300){
  const a=round(x/120),b=row(z)
  for(let i=a-4;i<=a+4;i++)for(let j=b-4;j<=b+4;j++){
   const g=grove(i,j)
   if(!g)continue
   const t=stops[g.kind]
   if(hypot(x-g.x,z-g.z)<hypot(x-t.x,z-t.z))stops[g.kind]=g
  }
 }
 return stops
}
export function localGrove(x,z){
 return abs(x-round(x/120)*120)>36||abs(z-row(z)*120-60)>38?null:grove(round(x/120),row(z))
}
export function trunkHit(x,z,pad=0,feet=-Infinity){
 const g=localGrove(x,z)
 return !!g&&g.trees.some(t=>{
  const rise=Math.max(0,(feet-t.y)/t.h)
  return rise<1&&hypot(t.x-x,t.z-z)<t.r*(1.06-.74*rise)+.32+pad
 })
}

// Twelve shared silhouettes. Dimensions below are in metres before per-tree scaling.
const models=new Map()
function model(kind,variant,trim=-20){
 const id=kind*3+variant
 const key=id+':'+trim
 if(models.has(key))return models.get(key)
 const [,,H,R]=kinds[kind],oak=kind===3,leaf=kind===2
 const positions=[],colors=[],uv=[],indices=[],sprays=[],ink=new T.Color()
 function vertex(p,c,u,v){
  positions.push(...p);colors.push(...ink.setHex(c).toArray());uv.push(u,v)
  return positions.length/3-1
 }
 function quad(a,b,c,d){indices.push(a,b,d,b,c,d)}
 const trunk=[0xb86942,0xfff9df,0x9cc643,0x89613a][kind]
 const axis=new T.Vector3(0,1,0)
 function sweep(points,sides,bark,moss=false){
  const bases=[],tangent=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3()
  let length=0
  for(let k=0;k<points.length;k++){
   const p=points[k],prev=points[k-1]||p,next=points[k+1]||p
   length+=hypot(p[0]-prev[0],p[1]-prev[1],p[2]-prev[2])
   tangent.set(next[0]-prev[0],next[1]-prev[1],next[2]-prev[2]).normalize()
   if(!k)u.set(1,0,0)
   if(abs(u.dot(tangent))>.96)u.set(0,0,1)
   v.crossVectors(tangent,u).normalize();u.crossVectors(v,tangent).normalize()
   const base=positions.length/3
   for(let j=0;j<=sides;j++){
    const a=tau*j/sides
    const flute=sin(a*7+variant+.1*k)+.42*cos(a*11+k*.12)
    const d=p[3]*(1+flute*(leaf?.02:k<3?.115:.047))
    const n=u.clone().multiplyScalar(cos(a)).addScaledVector(v,sin(a))
    const green=moss&&n.dot(axis)>.23
    const c=green?0x86aa39:p[4]||bark
    const xyz=[p[0]+n.x*d,p[1]+n.y*d,p[2]+n.z*d]
    vertex(xyz,c,j/sides*Math.max(1,round(points[0][3]*2)),length/7)
    if(j&&k)quad(bases[k-1]+j-1,bases[k-1]+j,base+j,base+j-1)
   }
   bases.push(base)
  }
 }
 const tip=leaf?.08:.28
 sweep([[-.05,-2,0,R*1.26],[0,.04,0,R*1.24],[0,1.5,0,R],[0,H*.22,0,R*.85],
  [.12,H*.33,0,R*.77],[-.14,H*.53,.18,R*.67],[.16,H*.7,.12,R*.56],
  [0,H*.84,0,R*.42],[0,H,0,R*tip]],leaf?10:32,trunk)
 // Each parasol has a cupped edge, radial veins and a scalloped outline.
 if(leaf){
  function parasol(scale,level,back){
  const rings=9,spokes=96
  let last
  for(let k=0;k<=rings;k++){
   const t=k/rings,base=positions.length/3
   for(let j=0;j<=spokes;j++){
    const a=tau*j/spokes,lobe=cos(a*8)
    const r=t*(6.4+.66*lobe+.35*cos(3*a+variant)+.18*sin(13*a))
    const y=level+scale*(t*(.83+.3*lobe+sin(3*a+variant)*.27)+r*.1*cos(a)-.88*t**5)
    const c=j%12===0||k===0?0xd3e95a:k<3?0xaad638:j%12<6?0x85c139:0x74b63c
    vertex([cos(a)*r*scale,y,sin(a)*r*scale],c,0,0)
    if(j&&k){
     if(back)quad(last+j,base+j,base+j-1,last+j-1)
     else quad(last+j-1,base+j-1,base+j,last+j)
    }
   }
   last=base
  }
  }
  for(const back of [false,true]){
   parasol(1,H,back)
   parasol(trim===-17?.39:.52,H*(trim===-17?.39:.51),back)
  }
 }else{
  for(let j=0;j<9;j++){
   const a=tau*j/9+variant,dx=cos(a),dz=sin(a),d=R*(1.65+seed(id,j)*.84)
   sweep([[dx*R*.53,2.55,dz*R*.53,R*.39],[dx*R,.51,dz*R,R*.44],
    [dx*d,.04,dz*d,R*.19],[dx*d*1.15,-.84,dz*d*1.15,.1]],8,trunk,true)
  }
  for(let j=0;j<18;j++){
   if(abs(j-trim)<=3)continue
   const a=j*2.399+variant,t=j/18,dx=cos(a),dz=sin(a)
   const d=(oak?7.8:5.5)*(.81+seed(id,j,34)*.52)*(1-.49*t*t)
   const y=H*(.21+.74*t),r=R*(.28-.14*t)
   const bend=oak?1.34:.69
   const p=[dx*d,y+2.9* bend,dz*d]
   sweep([[0,y,0,r*1.4],[dx*d*.37,y+1.14,dz*d*.37,r],
    [dx*d*.71-dz*.36,y+1.52*bend,dz*d*.71+dx*.36,r*.69],[...p,r*.18]],7,trunk,true)
   const w=(oak?6.6:4.88)*(.72+.44*seed(id,j,17))
   sprays.push([...p,w,w*.68,0,.54+.41*t],
    [p[0]*.71,p[1]+.74,p[2]*.71,-w*.81,w*.62,0,.67+.35*t])
   if(oak||j%4===1)sprays.push([p[0],p[1]-1.25,p[2],w*.51,oak?5.8:3.1,3,.85])
  }
  for(let i=0;i<7;i++)sprays.push([2.2*cos(i*2.4),H-.9+sin(i),2.2*sin(i*2.4),6,4.2,0,1])
  // Small shelf plants and climbing ivy break up the long lower trunk.
  for(let j=0;j<7;j++){
   const a=variant+2.4*j
   sprays.push([cos(a)*R*.94,2+j*1.16,sin(a)*R*.94,2.12,2.61,j%3?3:0,.73])
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices);g.computeVertexNormals()
 const shades=new Uint8Array(positions.length/3*4)
 for(let i=0;i<colors.length;i+=3){
  const c=ink.fromArray(colors,i).getHex()
  shades.set([c>>16,c>>8&255,c&255,255],i/3*4)
 }
 g.userData={giant:true,sculpt:true,shades,kind}
 const result={g,sprays}
 models.set(key,result);return result
}

export function plantGiants(i,j,put,foliage,prune){
 const X=i*24,Z=j*24,stand=localGrove(X+12,Z+12),list=[]
 if(!stand)return list
 for(const t of stand.trees){
  const {x,y,z,h,r,angle,kind,variant}=t
  if(x<X||z<Z||x>=X+24||z>=Z+24)continue
  const level=prune?.(stand,t)
  // Lift the parasol above the roofs and keep the lower leaf below the spans.
  const leaf=kind===2&&level!=null
  const height=leaf?Math.max(h,level-y+8):h
  list.push(level==null?t:{...t,h:height,level,leafTier:leaf?.39:.51})
  const trim=level==null?-20:leaf?-17:round(((level-y-2)/h-.21)*24/3)*3
  const {g,sprays}=model(kind,variant,trim),sx=r/kinds[kind][3],sy=height/kinds[kind][2]
  put(g,0xffffff,x,y,z,sx,sy,sx,0,0,angle)
  for(const [u,v,w,W,H,type,tone] of sprays){
   if(level!=null&&abs(y+v*sy-level)<5.7)continue
   foliage.push([x+sx*(cos(angle)*u+sin(angle)*w),y+v*sy,z+sx*(cos(angle)*w-sin(angle)*u),W*sx,H*sy,type,tone])
  }
  for(let k=0;k<16;k++){
   const a=k*2.4+angle,d=r+1.4+seed(i,j,k)*2.24
   const u=x+cos(a)*d,v=z+sin(a)*d
   if(abs(trails(u,v)[0])<2.15)continue
   const f=k%3===0,H=f?.51:1.13
   foliage.push([u,elevation(u,v)+H*.4,v,f?.87:1.94,H,f?(kind===1?2:5):6,.86+sin(k)*.15])
  }
 }
 return list
}

// A small tileable stroke atlas per species, generated once and shared by all instances.
export function barkMap(kind){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const ctx=canvas.getContext('2d'),birch=kind===1
 let state=716+kind
 const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
 ctx.fillStyle=birch?'#faf9f1':'#e0d8cf'
 ctx.fillRect(0,0,512,512)
 for(let i=0;i<3800;i++){
  const x=rand()*512,y=rand()*512
  const wide=birch&&i%3===0
  const w=wide?3+rand()**3*85:.3+rand()**3*7
  const h=wide?2+rand()**4*15:3+rand()**3*104
  const strong=wide||!birch&&i%5===0
  ctx.globalAlpha=(strong?1:birch?.13:.44)*(.36+.64*rand())
  ctx.fillStyle=wide?'#181724':i%3?'#fffbea':strong?'#593e46':'#95736c'
  const slope=(rand()-.5)*w
  for(const u of [x,x-512,x+512])for(const v of [y,y-512]){
   if(u< -2*w||u>512+w||v+h<0)continue
   ctx.beginPath();ctx.moveTo(u,v)
   ctx.lineTo(u+w+slope*.3,v+h*.09);ctx.lineTo(u+w*.68+slope,v+h*.84)
   ctx.lineTo(u+slope,v+h);ctx.lineTo(u-w*.23,v+h*.37);ctx.fill()
  }
 }
 const map=new T.CanvasTexture(canvas)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
 return map
}
