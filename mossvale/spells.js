import * as T from './assets/three.module.min.js'
const tau=Math.PI*2
export function battleArt(scene,art){
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 function part(parent,key,mat=material){
  const obj=new T.Mesh(art[key],mat);parent.add(obj);return obj
 }
 const floor=new T.Group()
 floor.visible=false;scene.add(floor)
 const meadow=new T.Group();floor.add(meadow)
 part(meadow,'Garden').scale.set(1.59,1,1.59)
 part(meadow,'Court').position.y=.06
 const halls=['TideHall','FireHall','FrostHall','RootHall'].map(key=>art[key]?part(floor,key):null)
 function selectFloor(id){
  meadow.visible=id<2
  halls.forEach((hall,i)=>{if(hall)hall.visible=id===i+2})
 }
 floor.traverse(m=>m.userData.relic=true)
 const pool=[],shapes={
  rim:new T.TorusGeometry(1,.024,5,56),arc:new T.TorusGeometry(1,.063,6,27,3.93),
  disc:new T.CircleGeometry(1,40),star:new T.OctahedronGeometry(1),orb:new T.IcosahedronGeometry(1),
  line:new T.CylinderGeometry(1,1,1,6)
 }
 // Transient effects share geometry and reuse a bounded set of drawables.
 let count=0
 function use(form,x,y,z,c,s,alpha=1){
  if(count>=220)return null
  let m=pool[count++]
  if(!m){
   m=new T.Mesh(shapes[form],new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthWrite:false}))
   pool.push(m);scene.add(m)
  }
  m.visible=true;m.geometry=shapes[form];m.material.color.set(c);m.material.opacity=alpha
  m.position.set(x,y,z);m.scale.setScalar(s)
  m.rotation.set(['disc','rim','arc'].includes(form)?-Math.PI/2:0,0,0)
  m.renderOrder=form==='disc'?1:2
  return m
 }
 function line(a,b,c,r,alpha=1){
  const d=new T.Vector3(b.x-a.x,b.y-a.y,b.z-a.z)
  const m=use('line',a.x+d.x/2,a.y+d.y/2,a.z+d.z/2,c,r,alpha)
  if(m){m.scale.y=d.length();m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())}
 }
 function flash(q,u){
  const {x,y,z,c,r,type}=q,v=1-u
  if(type==='lance'){
   const a=q.from,b={x,y,z}
   line(a,b,c,.144*v,v)
   for(let i=0;i<6;i++){
    const k=Math.max(0,Math.min(1,u*2.36-.16*i))
    const m=use('star',a.x*(1-k)+x*k,a.y*(1-k)+y*k,a.z*(1-k)+z*k,i%2?c:0xf3ffff,.275*v,v)
    if(m){m.scale.y*=2.27;m.rotation.z=i*1.88}
   }
  }else if(type==='bolt'){
   let p=q.from
   for(let i=1;i<=6;i++){
    const k=i/6,w=i===6?0:(i%2?.4:-.25)
    const b={x:q.from.x*(1-k)+x*k+w,y:q.from.y*(1-k)+y*k-w,z:q.from.z*(1-k)+z*k}
    line(p,b,c,.127*v,v);p=b
   }
  }else if(type==='slash'||type==='spin'){
   const m=use('arc',x,y,z,c,r*(.68+.32*u),Math.sqrt(v))
   if(m){m.rotation.z=q.dir+u*(type==='spin'?tau*2:1.94)-4.49;m.rotation.y=.21*Math.cos(u*tau)}
  }else if(type==='ring')use('rim',x,y+.16,z,c,r*(.16+.84*u),v)
  else if(type==='seed'||type==='flask'){
   const p=q.from,h=type==='flask'?2.86:1
   for(let i=0;i<4;i++){
    const k=Math.max(0,u-i*.07)
    use('orb',p.x*(1-k)+k*x,p.y*(1-k)+k*y+h*Math.sin(Math.PI*k),p.z*(1-k)+k*z,i?c:0xfffbd5,.265-.054*i)
   }
  }else{
   for(let i=0;i<8;i++){
    const a=tau*i/8+u*.66
    const m=use('star',x+Math.sin(a)*r*u,y+(1.35+i%3*.25)*Math.sin(u*2.63),z+Math.cos(a)*r*u,i%3?c:0xfffbc4,.179*v,v)
    if(m){m.scale.y*=2.38;m.rotation.z=a}
   }
  }
 }
 function creature(kind,size){
  const mat=material.clone();mat.transparent=true
  const root=new T.Group();scene.add(root)
  const moth=kind===1||kind===4,stone=kind===3||kind===5
  part(root,['Briar','Luna','Cinder','Warden','Luna','Warden','Nacre','Solara','Rime','Mora'][kind],mat)
  if(kind===4||kind===5)part(root,kind===4?'Diadem':'Sunhorn',mat)
  const sides=[]
  if(kind&&kind!==6&&kind<8)for(const s of [-1,1]){
   const m=part(root,kind===7?'SolarWing':moth?'Moonwing':stone?'Gauntlet':'Flamefin',mat)
   m.scale.x=s;m.position.set(s*(stone?1.007:.226),stone?.32:.04,0)
   if(kind===7)m.position.set(.57*s,.57,-.06)
   sides.push(m)
  }
  function pose(a,t,ground,dir,wind){
   const bob=Math.sin(3.95*t+a.start),k=size*a.fade
   mat.opacity=a.fade;root.scale.setScalar(k)
   root.position.set(a.x,ground+size*(kind>=8?.04+.038*bob:kind>=6?3.13+.31*bob:stone?1.43+.04*bob:moth?1.72+.21*bob:kind===2?.79+.125*bob:1.17+.18*bob),a.z)
   root.rotation.set(-wind*.31+(a.hit>t?.11:0),dir,stone?0:bob*.094)
   mat.emissive.setHex(a.hit>t?0xffab67:a.frozen>t?0x217c9b:wind?0x812117:0x060306)
   for(const m of sides){
    if(kind===7)m.rotation.z=m.scale.x*(.22+.46*Math.sin(4*t)+wind*.47)
    else if(stone)m.rotation.x=-wind*2.37+.32*Math.sin(t*4)*m.scale.x
    else m.rotation.y=m.scale.x*(.34+.55*Math.sin((moth?6:11)*t+1))
   }
   use('disc',a.x,ground+.048,a.z,0x281c38,.71*size,a.fade*.36)
  }
  return {pose,dispose(){scene.remove(root);mat.dispose()}}
 }
 return {floor,selectFloor,creature,use,line,flash,begin(){for(let i=0;i<count;i++)pool[i].visible=false;count=0}}
}
