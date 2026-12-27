// The six wild provinces. Each part uses its local joint as its GLB origin.
import * as T from './assets/three.module.min.js'

const {sin,cos,PI}=Math
const mirrored=new WeakMap()
const shadowShape=new T.CircleGeometry(1,16)
function opposite(source){
 if(!mirrored.has(source)){
  const g=source.clone().scale(-1,1,1)
  g.userData=source.userData
  const ix=g.index.array
  for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+2]]=[ix[i+2],ix[i]]
  mirrored.set(source,g)
 }
 return mirrored.get(source)
}

export function wildEncounter(parent,art,type){
 const crane=type===0,stag=type===1,moth=type===3,fox=type===5
 const family=['Petal','Rime','Maple','Moon','Bamboo','Dune'][type]
 const bodyName=['PetalCrane','RimeStag','MapleCub','MoonMoth','BambooCub','DuneCub'][type]
 const phase=(parent.position.x*.83+parent.position.z*1.44)%13
 const sides=[-1,1]
 function creature(index){
  const root=new T.Group(),body=new T.Group()
  root.name=bodyName
  root.scale.setScalar(index?.73:1)
  parent.add(root);root.add(body)
  const paint=new T.MeshLambertMaterial({vertexColors:true,transparent:true,side:T.DoubleSide})
  function part(name,x=0,y=0,z=0,s=1){
   const g=art[name]
   const mesh=new T.Mesh(s===1?g:opposite(g),paint)
   mesh.userData.relic=true
   mesh.position.set(x,y,z)
   body.add(mesh)
   return mesh
  }
  part(bodyName)
  const head=moth?null:crane?part('PetalNeck',0,1,.294):stag?part('RimeCrown',0,1.814,.683):part(family+'Face',0,.731,.404)
  const tail=type===2||fox?part(family+'Tail',0,.52,-.369):null
  const wings=crane||moth||fox?sides.map(s=>part(family+'Wing',s*(moth?.083:crane?.154:.218),moth?0:crane?1:.64,0,s)):null
  const legs=[]
  if(!moth)for(const s of sides)for(const d of crane?[1]:sides){
   const joint=crane?part('PetalFoot',.101*s,.812):stag?part('RimeLeg',.198*s,.973,.419*d):part(family+'Paw',.197*s,.402,.268*d)
   legs.push({joint,sign:s*d,height:joint.position.y})
  }
  const shade=new T.Mesh(shadowShape,new T.MeshBasicMaterial({color:0x13383a,transparent:true,depthWrite:false}))
  shade.position.y=.03;shade.rotation.x=-PI/2;root.add(shade)
  return (time,night,opacity)=>{
   const t=time+phase+index*1.93
   // The angular speed eases down to zero for a pause to look around.
   const a=moth?.68*time+phase+index*PI:.37*t+.5*sin(.74*t)
   const pace=1+cos(.74*t),step=a*(stag||crane?9:14)
   const r=moth?1.33:stag?1.16:.96
   const lift=moth?1.8+.44*sin(1.88*t)+index*.57:fox?1.369*Math.pow(.5+.5*sin(1.12*t),3):0
   root.position.set(sin(a)*r,0,cos(a)*r)
   root.rotation.y=a+PI*.5
   body.position.y=lift+(moth?0:.017*pace*(1-cos(step*2)))
   body.rotation.z=moth?.23*sin(1.61*t):.044*sin(step)*pace
   body.rotation.x=moth?.25*cos(1.88*t):fox?-.14*cos(t)*lift:0
   paint.opacity=opacity
   paint.emissive.setRGB(.018,.011,.012).addScalar(.033*night)
   if(moth)paint.emissive.setRGB(.033,.139,.195).multiplyScalar(.641+night*(1+.28*sin(t*3)))
   shade.scale.set(moth?.49:stag?.44:.38,stag?.79:.558,1)
   shade.material.opacity=.29*opacity/(1+lift)
   for(const {joint,sign,height} of legs){
    joint.rotation.x=sign*sin(step)*(stag||crane?.222:.385)+lift*.47
    joint.position.y=height+.076*Math.max(0,sign*cos(step))
   }
   if(head){
    head.rotation.y=.34*sin(1.9*t)+.24*sin(.784*t)
    head.rotation.x=.063*cos(step*2)+.105*sin(t*2.412)+(crane?.95:.33)*Math.pow(.5+.5*sin(.72*t),5)
   }
   if(tail){
    tail.rotation.y=.64*sin(t*2.44)
    tail.rotation.x=.214+.149*cos(3*t)
   }
   if(wings){
    const flap=moth?.31+.844*sin(t*8.15):fox?.26+.51*sin(t*10):-.898+(1.017+.427*sin(t*5))*Math.pow(.5+.5*cos(.925*t),4)
    wings.forEach((wing,i)=>{wing.rotation.z=sides[i]*flap})
   }
  }
 }
 const one=creature(0),two=moth?creature(1):null
 return (t,night,opacity)=>{
  one(t,night,opacity)
  two?.(t,night,opacity)
 }
}
