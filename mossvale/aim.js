// Match the reticle to world-space traversal geometry on either renderer.
import {Raycaster,Vector3} from './assets/three.module.min.js'
const {hypot,abs,min,max}=Math
const point=new Vector3(),raycaster=new Raycaster()
function range(s,p,m,x,z,h){
 const d=hypot(p.x-x,p.z-z),dy=h-p.y-m.height
 return Number.isFinite(h)&&d>=2.4&&d<=32&&dy>=-9&&dy<=25&&
  s!==m.perch&&s!==m.action?.a?.s&&s.shape!=='steps'
}
// Ignore foliage cards but reject a line that cuts through solid architecture.
function clear(list,height,p,m,target){
 const y=p.y+m.height+1.45
 for(const s of list){
  if(s===target.s||s.tree||s.shape==='steps'||s===m.perch||s===m.action?.s)continue
  const dx=target.x-p.x,dz=target.z-p.z
  if(abs(s.x-p.x-dx*.5)>s.w+abs(dx)*.5||abs(s.z-p.z-dz*.5)>s.d+abs(dz)*.5)continue
  const n=Math.ceil(target.d*2.5)
  for(let j=2;j<n;j++){
   const k=j/n
   if(s.base!=null&&y+k*(target.y-y)<s.base)continue
   if(height(s,p.x+k*dx,p.z+k*dz)>y+k*(target.y-y)+.1)return false
  }
 }
 return true
}
export function targets(canopy,p,m,zone,camera,w,h,cx,cy,radius=32){
 const list=canopy.nearby(p.x,p.z,33,zone),marks=[]
 const height=canopy.height
 raycaster.setFromCamera({x:cx/w*2-1,y:1-cy/h*2},camera)
 const {origin:o,direction:d}=raycaster.ray
 let first=Infinity,chosen=null,closest=radius
 function anchor(s,x,z,y){
  if(!range(s,p,m,x,z,y))return null
  const a={s,x,z,y:y+.46,d:hypot(x-p.x,z-p.z)}
  return clear(list,height,p,m,a)?a:null
 }
 function mark(s,x,z){
  const top=height(s,x,z)
  if(!Number.isFinite(top))return
  point.set(x,top+.46,z).project(camera)
  if(abs(point.x)>1||abs(point.y)>1||abs(point.z)>1)return
  const a=anchor(s,x,z,top)
  if(!a)return
  a.u=(1+point.x)*w*.5;a.v=(1-point.y)*h*.5
  const dist=hypot(a.u-cx,a.v-cy)
  if(dist<closest){closest=dist;chosen=a}
  marks.push(a)
 }
 // Intersect each surface inside its horizontal bounds, then refine the
 // first crossing on sloped tiles. No dependency on low-detail draw batches.
 let exact=null
 for(const s of list){
  if(s.shape==='steps'||s===m.perch||s===m.action?.a?.s)continue
  mark(s,s.x,s.z)
  if(s.forks)for(const f of s.forks)mark(s,s.x+f.dx*f.len,s.z+f.dz*f.len)
  else if(!s.tree&&s.shape!=='turret'&&s.w>2.2&&hypot(p.x-s.x,p.z-s.z)<19){
   const side=p.z>s.z?1:-1
   for(const sign of [-1,1])mark(s,s.x+sign*s.w*.81,s.z+side*s.d*.88)
  }
  let lo=.05,hi=min(first,135)
  for(const [axis,r] of [['x',s.w],['z',s.d]]){
   const k=d[axis]||1e-9
   const a=(s[axis]-r-o[axis])/k,b=(s[axis]+r-o[axis])/k
   lo=max(lo,min(a,b));hi=min(hi,max(a,b))
  }
  if(lo>hi)continue
  const above=t=>o.y+d.y*t-height(s,o.x+d.x*t,o.z+d.z*t)
  let prev=lo,delta=above(lo)
  for(let t=lo;t<=hi+.125;t+=.125){
   const next=min(t,hi),diff=above(next)
   if(diff<=0){
    let left=prev,right=next
    if(delta>0)for(let i=0;i<9;i++){
     const mid=(left+right)*.5
     if(above(mid)>0)left=mid
     else right=mid
    }
    const x=o.x+right*d.x,z=o.z+right*d.z,y=height(s,x,z)
    if(abs(o.y+right*d.y-y)<.62){
     const a=anchor(s,x,z,y)
     if(a){first=right;exact=a}
    }
    break
   }
   prev=next;delta=diff
  }
 }
 return {marks,lock:closest<13?chosen:exact||chosen}
}
export function makeSight(canvas,canopy,camera,p,m,zone,allowed,fire){
 const $=id=>document.getElementById(id)
 const btn=$('aim'),layer=$('sight'),hint=$('aimHint'),target=$('reticle'),pins=$('pins'),guide=$('sightPath')
 let open=false,x=0,y=0,pid=null,touch=false
 function select(){
  return targets(canopy,p,m,zone(),camera,innerWidth,innerHeight,x,y,touch?48:31)
 }
 function cancel(){
  if(!open)return
  open=false;pid=null;layer.hidden=true
  document.body.classList.remove('aiming')
  btn.setAttribute('aria-pressed','false')
 }
 function begin(e){
  if(!allowed())return
  open=true;layer.hidden=false;btn.setAttribute('aria-pressed','true')
  document.body.classList.add('aiming')
  x=e?.clientX??innerWidth/2;y=e?.clientY??innerHeight*.41
  touch=e?.pointerType==='touch'
  draw()
 }
 function shoot(){
  const a=allowed()?select().lock:null
  cancel()
  if(a)fire(a)
  else if(allowed())fire(null)
 }
 function draw(){
  if(!open)return
  if(!allowed()){cancel();return}
  const {marks,lock}=select()
  let n=0
  for(const a of marks){
   if(marks.some(b=>b!==a&&b.d<a.d&&hypot(b.u-a.u,b.v-a.v)<22))continue
   const dot=pins.children[n++]||pins.appendChild(document.createElement('i'))
   dot.hidden=false;dot.style.transform='translate('+a.u+'px,'+a.v+'px) rotate(45deg)'
  }
  for(;n<pins.children.length;n++)pins.children[n].hidden=true
  let u=x,v=y
  if(lock){
   point.set(lock.x,lock.y,lock.z).project(camera)
   u=(1+point.x)*innerWidth/2;v=(1-point.y)*innerHeight/2
   point.set(p.x,p.y+m.height+1.45,p.z).project(camera)
   guide.setAttribute('d','M'+(1+point.x)*innerWidth/2+' '+(1-point.y)*innerHeight/2+' L'+u+' '+v)
  }
  guide.style.display=lock?'':'none'
  target.classList.toggle('ready',!!lock)
  target.style.transform='translate('+u+'px,'+v+'px)'
  const label=lock?(lock.s.tree?'Tree':lock.s.name)+' · '+Math.round(lock.d)+' m  ·  '+(pid===null?'Tap to hook':'Release to hook'):'Aim at a diamond or roof · 32 m'
  if(hint.textContent!==label)hint.textContent=label
 }
 function toggle(){if(open)cancel();else begin()}
 btn.onclick=toggle
 canvas.addEventListener('pointerdown',e=>{
  if((!open&&e.button!==2)||!allowed())return
  e.stopImmediatePropagation();e.preventDefault()
  if(pid!==null){cancel();return}
  canvas.setPointerCapture(e.pointerId);pid=e.pointerId;begin(e)
 },true)
 canvas.addEventListener('pointermove',e=>{
  if(!open||(pid!==null&&pid!==e.pointerId))return
  e.stopImmediatePropagation();x=e.clientX;y=e.clientY;draw()
 },true)
 canvas.addEventListener('pointerup',e=>{
  if(!open||pid!==e.pointerId)return
  e.stopImmediatePropagation();e.preventDefault();x=e.clientX;y=e.clientY;shoot()
 },true)
 canvas.addEventListener('pointercancel',cancel)
 canvas.addEventListener('lostpointercapture',e=>{if(e.pointerId===pid)cancel()})
 document.addEventListener('pointerdown',e=>{if(e.target!==canvas&&!btn.contains(e.target))cancel()},true)
 window.addEventListener('blur',cancel)
 return {draw,cancel,toggle,shoot,get open(){return open}}
}
