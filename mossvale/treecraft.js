// A handful of shared meshes per village. All placements follow the playable spans.
import * as T from './assets/three.module.min.js'
import {surface} from './surfaces.js'
import {offset,across,radius} from './treetops.js?v=21'
const {cos,sin,PI,atan2,ceil,sqrt}=Math
const V=T.Vector3,up=new V(0,1,0)
const plank=surface(new T.BoxGeometry(),5),rod=new T.CylinderGeometry(1,1,1,7)
const ring=new T.CylinderGeometry(1,1,1,24),tile=surface(new T.CylinderGeometry(.68,1,1,18),6)
const wall=surface(new T.CylinderGeometry(.95,1,1,18),7),bud=new T.SphereGeometry(1,8,5)
const flag=new T.ConeGeometry(1,1,4)
const dark=0x593126,teak=0x97512a,honey=0xd69049,rope=0xe7b873,cream=0xffe2ab,lamp=0xffcd66,blue=0x32c7bc
const lift=(p,y)=>({...p,y:p.y+y})
const yaw=d=>atan2(d.x,d.z)
export function buildVillage(scene,v,solid,finish){
 const groups=new Map(),lights=[],meshes=[],obj=new T.Object3D()
 function add(g,c,p,w,h=w,d=w,a=0,tilt=0){
  obj.position.copy(p);obj.scale.set(w,h,d)
  if(typeof a==='number')obj.rotation.set(tilt,a,0,'YXZ')
  else obj.quaternion.copy(a)
  obj.updateMatrix()
  if(!groups.has(g))groups.set(g,[])
  groups.get(g).push([obj.matrix.clone(),c])
 }
 function beam(a,b,r,c=teak){
  const d=new V().subVectors(b,a)
  if(d.lengthSq()<1e-8)return
  add(rod,c,new V().lerpVectors(a,b,.5),r,d.length(),r,new T.Quaternion().setFromUnitVectors(up,d.normalize()))
 }
 function lantern(p){
  add(rod,dark,p,.165,.35,.165)
  add(bud,lamp,p,.196,.181,.196)
  add(tile,teak,lift(p,.2),.23,.12,.23)
  lights.push(new V().copy(p))
 }
 for(const p of v.ps){
  const {tree,dir,color,house, vine}=p,right=across(dir),a=yaw(dir)
  const at=(x,y,z)=>offset(offset(house,right,x),dir,z,p.y+y)
  // Cantilevered, copper-banded decks with individual cedar boards.
  add(ring,dark,lift(p,-.24),radius,.34,radius)
  add(ring,honey,lift(p,-.23),radius+.025,.074,radius+.025)
  for(let i=-10;i<=10;i++){
   const x=i*.31
   add(plank,[0xbe783f,0xd69150,0xc68653,0xd1995f][(i+10)%4],offset(p,right,x,p.y-.07),.304,.14,2*sqrt(radius**2-x*x),a)
  }
  add(ring,teak,lift(house,-.26),2,.45,2)
  for(const s of [-1,1]){
   beam({...tree,y:p.y-3.95},at(s*1.67,-.28,4),.197,dark)
   beam({...tree,y:p.y-2.28},at(s*1.99,-.28,2),.15,teak)
   beam(at(s*1.48,-.46,-.1),at(s*1.48,-.46,4.95),.165,dark)
  }
  add(wall,cream,lift(house,1.31),1.54,2.62,1.54)
  for(const y of [.19,2.41,2.57])add(ring,y===2.41?honey:dark,lift(house,y),1.57,.155,1.57)
  for(let j=0;j<10;j++){
   const b=j*PI/5
   add(rod,teak,at(1.5*sin(b+.314),1.3,1.5*cos(b+.314)),.085,2.6,.085)
   if(!j||j===5)continue
   const win=(d,h)=>at(d*sin(b),h,d*cos(b)),angle=a-b
   add(plank,dark,win(1.51,1.4),.72,1.05,.1,angle)
   add(plank,lamp,win(1.57,1.4),.58,.91,.05,angle)
   add(plank,teak,win(1.61,1.4),.05,.97,.04,angle)
   add(plank,teak,win(1.61,1.5),.64,.05,.04,angle)
   add(plank,honey,win(1.6,.86),.84,.09,.28,angle)
   if(j%2)for(let k=-1;k<=1;k++){
    const q=offset(win(1.71,.97),across({x:sin(angle),z:cos(angle)}),k*.21)
    add(bud,0x578237,q,.185,.14,.15)
    add(bud,k===0?0xffbf33:0xf07875,lift(q,.119),.083)
   }
  }
  for(const [w,d,c] of [[.58,1.49,dark],[.49,1.55,color]]){
   add(plank,c,at(0,.79,d),w*2,1.58,.11,a)
   add(bud,c,at(0,1.56,d),w,w,.088,a)
  }
  add(bud,lamp,at(0,1.55,1.64),.24,.24,.05,a)
  add(bud,honey,at(-.34,.85,1.66),.072)
  add(plank,dark,at(0,.055,1.79),1.26,.11,.5,a)
  lantern(at(.76,1.97,1.57))
  // Layered eaves, ridge cap and swallowtail.
  for(let i=0;i<5;i++){
   const r=2.17-i*.392,y=2.63+i*.39
   add(ring,i?dark:honey,lift(house,y-.04),r,.084,r)
   add(tile,color,lift(house,y+.183),r,.453,r)
  }
  add(rod,dark,lift(house,4.92),.049,1.2,.049)
  add(bud,honey,lift(house,4.66),.223)
  add(flag,iColor(p),at(.5,5.24,0),.265,1,.26,a-PI/2,PI/2)
  add(plank,0x9d6752,at(-.99,3.48,-.19),.48,1.59,.48,a)
  add(plank,cream,at(-.99,4.24,-.19),.62,.17,.62,a)
  // Two twining stems with alternating leaves and footholds.
  const {base,lip}=vine,d=across(vine.dir),n=ceil((lip.y-base.y)/.43)
  for(const s of [-1,1]){
   let prev=base
   for(let j=1;j<=n;j++){
    const h=base.y+(lip.y-base.y)*j/n
    const q=offset(offset(base,d,s*(.174+.079*cos(j))),vine.dir,s*.078*sin(j),h)
    beam(prev,q,.088,s===1?0x41753d:0x739b38)
    if(s===1)beam(offset(q,d,-.43),offset(q,d,.106),.052,0x9bb742)
    if((j+s)%3===0){
     const tip=offset(q,d,s*.52,h+.27)
     add(bud,j%2?0x78bc39:0xa8d944,new V().lerpVectors(q,tip,.63),.16,.385,.087,new T.Quaternion().setFromUnitVectors(up,new V().subVectors(tip,q).normalize()))
    }
    prev=q
   }
   const post=offset(lip,d,s*.59)
   beam(lift(post,-.58),lift(post,1.03),.093)
   beam(lift(post,-.45),lift(offset(post,vine.dir,-.85),-.3),.091)
   lantern(lift(post,1.12))
  }
  lantern(offset(base,d,.38,base.y+1.06))
 }
 for(const b of v.bridges){
  const side=across(b.dir),count=ceil(b.length/.315)
  for(let i=0;i<count;i++){
   const t=(i+.5)/count
   add(plank,[0xb67648,0xce9156,0xdd9b54,0xc48950,0xb06b3e][i%5],lift(b.point(t),-.083),2.21,.167,b.length/count*.96,yaw(b.dir),atan2(4*b.sag*(1-2*t),b.length))
  }
  const segments=ceil(b.length/1.94)
  for(const sign of [-1,1]){
   const edge=t=>offset(b.point(t),side,sign*1.027)
   for(let j=0;j<=segments;j++){
    const end=!j||j===segments,p=edge(j/segments)
    beam(lift(p,-.25),lift(p,end?1.42:1.08),end?.096:.059,dark)
    add(rod,honey,lift(p,.95),.101,.13,.101)
    if(end)lantern(lift(p,1.48))
    if(!j)continue
    let prev=edge((j-1)/segments)
    for(let k=1;k<=4;k++){
     const next=edge((j-1+k/4)/segments)
     beam(lift(prev,-.13),lift(next,-.13),.079,dark)
     for(const y of [.48,1])beam(lift(prev,y-.09*sin(PI*(k-1)/4)),lift(next,y-.09*sin(PI*k/4)),.047,rope)
     if(k===2)add(flag,j%2?blue:0xeb7839,lift(next,.711),.138,.39,.138,0,PI)
     prev=next
    }
   }
  }
 }
 const b=v.line,lateral=across(b.dir)
 for(const p of [b.start,b.finish]){
  for(const s of [-1,1]){
   const q=offset(p,lateral,s*1.14)
   beam(lift(q,-.15),lift(q,3.44),.128,dark)
   beam(lift(q,2.24),lift(offset(p,lateral,s*.23),3.11),.083,honey)
   for(const h of [.34,2.13,3.13])add(rod,blue,lift(q,h),.152,.19,.152)
   lantern(lift(q,3.5))
  }
  beam(offset(p,lateral,-1.54,p.y+3.15),offset(p,lateral,1.54,p.y+3.15),.15,teak)
 }
 for(let i=0;i<28;i++)beam(lift(b.point(i/28),3.15),lift(b.point((i+1)/28),3.15),.049,0x54362d)
 for(const [g,items] of groups){
  const m=new T.InstancedMesh(g,finish(solid,g),items.length)
  items.forEach(([mat,c],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,new T.Color(c))})
  m.userData.outside=true;m.castShadow=m.receiveShadow=true
  scene.add(m);meshes.push(m)
 }
 const trolley=new T.Group()
 scene.add(trolley);trolley.rotation.y=yaw(b.dir)
 for(const [w,h,d,y,c] of [[.28,.27,.32,3.15,honey],[.064,1.04,.064,2.64,dark],[.96,.098,.098,2.12,blue]]){
  const m=new T.Mesh(plank,new T.MeshLambertMaterial({color:c}))
  m.scale.set(w,h,d);m.position.y=y;m.userData.relic=true;trolley.add(m)
 }
 function update(t){
  if(t?.line===b)trolley.position.copy(b.point(t.u??(t.forward?0:1)))
 }
 trolley.position.copy(b.start)
 return {lights,update,dispose(){
  for(const m of meshes){scene.remove(m);m.dispose()}
  scene.remove(trolley);trolley.children.forEach(m=>m.material.dispose())
 }}
}
function iColor(p){return [0xe5523a,0xfcba43,blue][p.room===4?0:p.room===5?1:2]}
