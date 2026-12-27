import * as T from './assets/three.module.min.js'
import {around} from './sites.js'
const {sin,cos,abs,min,max,hypot,PI}=Math
const actions=['Climb to the bridges','Greet the stone keeper','Ring the station bell','Ride the sky whale','Board the airship']
const replies=['Walk left or right across the rope bridges.','The keeper bows. A cloud of moths gathers.','The old express lets off one last puff of steam.','A sky whale dips its fins in greeting.','The giant’s heart stirs. The propeller spins up overhead.']
const smooth=T.MathUtils.smoothstep
export function wonders(scene,art,refresh=()=>{}){
 const hero={value:new T.Vector3()}
 const disk=new T.CircleGeometry(1,28),puff=new T.SphereGeometry(1,9,7)
 const chime=new T.CylinderGeometry(.13,.3,.42,16)
 const live=new Map(),seats=[]
 let nearest,clock=0,mounted
 function grow(site){
  const {x,z,k,level}=site,root=new T.Group()
  root.position.set(x,level,z);scene.add(root)
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true})
  mat.onBeforeCompile=s=>{
   s.uniforms.dusk=light;s.uniforms.heroAt=hero
   s.fragmentShader='uniform vec3 heroAt; uniform float dusk;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 heroEye=(viewMatrix*vec4(heroAt,1.)).xyz;
    vec3 pt=-vViewPosition;
    vec2 shift=(pt.xy/pt.z-heroEye.xy/heroEye.z)*heroEye.z;
    diffuseColor.a*=1.-smoothstep(.62,2.,pt.z-heroEye.z)*(1.-smoothstep(2.,12.,dot(shift,shift)));
    if(diffuseColor.a<.01)discard;
    vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
    float brush=sin(p.x*18.+sin(p.y*12.)+p.z*5.)*sin(p.z*15.+sin(p.y*7.));
    outgoingLight*=1.+.036*brush;
    float glow=max(1.-smoothstep(.035,.13,distance(vColor.rgb,vec3(.141,1.,.871))),1.-smoothstep(.03,.102,distance(vColor.rgb,vec3(1.,.701,.168))));
    glow=max(glow,1.-smoothstep(.04,.22,distance(vColor.rgb,vec3(1.,.865,.319))));
    float rim=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
    outgoingLight+=vec3(.07,.102,.101)*rim+diffuseColor.rgb*(.083+glow*(.56+.72*dusk));
    #include <opaque_fragment>`)
  }
  const light={value:0}
  function place(name,x=0,y=0,z=0,size=1,parent=root){
   const obj=name?new T.Mesh(art[name],mat):new T.Group()
   obj.position.set(x,y,z);obj.scale.setScalar(size)
   if(name){obj.receiveShadow=true;obj.userData.relic=true;obj.renderOrder=2}
   parent.add(obj);return obj
  }
  const paths=[],canopy=scene.userData.canopy,motion=[],wicks=[],moths=[],flora=[],materials=[]
  function paint(geometry,color,alpha,u,y,w){
   const m=new T.MeshBasicMaterial({color,transparent:true,depthWrite:false})
   materials.push([m,alpha])
   const o=new T.Mesh(geometry,m);o.position.set(u,y,w);root.add(o);return o
  }
  function shade(u,w,a,b){
   const s=paint(disk,0x364e37,.36,u+.31,.033,w-.15)
   s.rotation.x=-PI/2;s.scale.set(a,b,1)
  }
  function leaf(u,h,w,a,b,type,tone=1){
   flora.push([x+u,level+h,z+w,a,b,type,tone])
  }
  function crown(u,h,w,r){
   for(const s of [-1,1]){
    leaf(u+1.42*s*r,h-.32*r,w+2.89*r,s*4.2*r,3.07*r,8,.87)
    leaf(u-1.51*s*r,h-.41*r,w-2.84*r,s*3.85*r,2.88*r,8,.77)
   }
   leaf(u,h+.54*r,w+2.54*r,5.17*r,3.44*r,8,1.08)
   for(const side of [-1,1])leaf(u+side*2.81*r,h-.22*r,w,side*3.58*r,2.94*r,8,.86)
  }
  function tree(u,w,r){
   if(canopy)paths.push(canopy.tree(x+u,level,z+w,r))
   place('Tree',u,0,w,r);crown(u,5.027*r,w,r);shade(u,w,2.62*r,1.62*r)
  }
  function bank(u,w,r=1){
   leaf(u,.52*r,w,2.36*r,1.43*r,1,.88)
   leaf(u+.67*r,.38*r,w+.417*r,-1.12*r,.95*r,5)
  }
  for(const s of [-1,1]){
   bank(s*9.15,1.28,1.25)
   bank(s*7.5,-3,1.74)
  }
  const lamp=(u,y,w)=>wicks.push(new T.Vector3(x+u,level+y,z+w))
  if(k===0){
   for(const a of [-8,0,8]){
    if(canopy){
     paths.push(canopy.roof(x+a,z-.514,2.09,2.09,level+6.97,'treehouse','spire',2.12))
     paths.push(canopy.crown(x+a,level,z,1.38,12.48))
    }
    place('Aerie',a);lamp(a,5.97,1.38)
    crown(a,10.94,0,1.097);shade(a,0,3.64,2.64)
    for(const s of [-1,1]){
     bank(a+s*1.79,.87,.96)
     leaf(a+s*1.78,4.018,2.92,s*1.43,1.88,3)
    }
   }
   for(const a of [-4,4])place('Bridge',a)
  }
  if(k===1){
   tree(-7,-4,1.33);shade(0,-.7,2.34,1.31)
   tree(5.9,-6,1.46)
   for(const [x,z,r] of [[-5,0,1.49],[5,-1,1.26],[-8,3,.58],[7,2,.44],[-3,1.6,.39],[3,-4,.68]]){
    shade(x,z,1.8*r,r);bank(x+.58*r,z+.41*r,.53*r)
    place('Mooncap',x,0,z,r);lamp(x,2.87*r,z+1.1*r)
   }
   const giant=place(null,0,0,-.7),body=place('Keeper',0,0,0,1,giant),head=place('Brow',0,3.334,0,1,body)
   const arms=[],legs=[]
   for(const s of [-1,1]){
    arms.push(place('BoulderArm',1.729*s,2.958,0,1,body))
    legs.push(place('Stride',s*.616,1.477,0,1,giant))
   }
   motion.push((t,power)=>{
    const step=sin(t*1.69)
    giant.position.x=1.01*sin(t*.42)
    giant.rotation.y=cos(t*.42)*.461*(1-power)
    body.position.y=.065*step*step
    body.rotation.x=.043+.216*power
    head.rotation.y=-.181*sin(t*.817);head.rotation.x=.04+.32*power+.069*cos(t)
    arms.forEach((arm,i)=>{
     const s=i*2-1;arm.rotation.z=s*(.136+(i?power*(1.99+.28*sin(t*6)):0))
     arm.rotation.x=s*step*.166-.22*power
     legs[i].rotation.x=-s*step*.205
     legs[i].position.y=1.477+.14*max(0,s*cos(t*1.69))
    })
   })
  }
  if(k===2){
   place('Rail',0,0,-1)
   place('Motor',-5,0,3).rotation.y=.237
   tree(6.8,-4.2,1.28);tree(-6,-5,1.77)
   shade(0,-1,8.12,1.93);shade(-5,3,2.41,1.52)
   bank(-6.7,3.82);bank(6.53,.8);bank(1.19,.68,.85)
   for(const a of [-1.8,.11,2.33,5.83])leaf(a,3.46,.56,1.64,1.43,3)
   const bell=paint(chime,0xffb74f,1,-.813,4.21,-.42)
   const steam=Array.from({length:8},()=>paint(puff,0xfff7dd,.58,0,0,0))
   motion.push((t,power)=>{
    bell.rotation.z=sin(9*t)*power*.75
    steam.forEach((m,i)=>{
     const u=(t*.448+i/8)%1
     m.position.set(-5.027+u*u*2,4.328+u*4,-1+sin(t+i)*.24)
     m.visible=power>.01;m.scale.setScalar(.017+power*sin(PI*u)*(.47+.75*u));m.rotation.y=t+i
    })
   })
  }
  if(k===3){
   const island=place('Skymill',-4.7,6,-4.8,.883)
   const rot=place('Sails',0,4.52,2.49,1,island)
   const whale=place('Cloudback',4,8,-4,.773)
   const tail=place('Fluke',5.09,.414,0,1,whale)
   const fins=[-1,1].map(s=>{
    const wing=place('Flipper',-1.981,-.679,s*1.432,1,whale)
    wing.scale.z=s;return wing
   })
   shade(-4,1,1.2,.8);bank(-4.5,1.2,.57)
   place('Mooncap',-4,0,1,.607);lamp(-4,1.754,1)
   motion.push((t,power)=>{
    island.position.y=5.587
    whale.visible=mounted!==site.key
    rot.rotation.z=t*.687
    whale.position.set(4.08+sin(t*.277)*2.611,8.59+sin(t*.714)*1.15-4.16*power,-4.339+2*cos(t*.277)+3.29*power)
    whale.rotation.set(.043*sin(t),.212+.19*sin(t*.285),.121*cos(t*.714)-.105*power)
    tail.rotation.z=.314*sin(t*1.628-.923)
    fins.forEach((q,i)=>q.rotation.x=(i?1:-1)*(.33*sin(t*1.628)+.38*power))
   })
  }
  if(k===4){
   place('Titan',0,0,-1);place('Motor',6.6,0,3).rotation.y=.293
   const gem=place('Heart',0,2.116,1.197)
   const zephyr=place('Zephyr',-4,9.89,-5.537,1.08)
   const prop=place('Prop',3.57,-3.087,0,1,zephyr)
   tree(-7.49,-3.844,1.337);shade(0,-1,5.68,3.23);shade(6.6,3,2.72,1.47)
   bank(7.86,3.92,.73);bank(3.81,1.23);bank(-2.84,1.37,1.42)
   leaf(2.07,3.31,.92,1.72,1.94,3)
   motion.push((t,power)=>{
    zephyr.visible=mounted!==site.key
    gem.scale.setScalar(.386+.176*sin(t*2)+power*.51)
    zephyr.position.y=9.73+.53*sin(t*.657)
    zephyr.position.x=-3.67+sin(t*.19)*3.25;zephyr.rotation.y=.37*sin(t*.361)
    zephyr.rotation.z=.053*sin(t*.87);prop.rotation.x=t*2.89+power*12
   })
  }
  for(let j=0;j<(k===1?12:5);j++)moths.push(place('Moth'))
  return {root,paths,site,mat,light,wicks,flora,materials,start:-100,update(t,near){
   const power=smooth(t-this.start,0,.87)*(1-smooth(t-this.start,3.15,5.17))
   for(const tick of motion)tick(t,power)
   for(let j=0;j<moths.length;j++){
    const m=moths[j],a=t*.53+j*2.399
    m.visible=near<36
    m.position.set((3.5+sin(t+j))*cos(a),1.64+.832*sin(2*a)+power*j*.342,3+sin(a)*2.33)
    m.scale.setScalar(1);m.scale.x=(.25+.75*abs(sin(t*10+j)))*(1+power);m.scale.multiplyScalar(1-smooth(near,26,36));m.rotation.z=.49*cos(a);m.rotation.y=.642*sin(a)
   }
  }}
 }
 function update(pos,time,night,ride){
  mounted=ride?.origin
  let dirty=false;hero.value.copy(pos);hero.value.y+=1.4
  clock=time;nearest=null;seats.length=0
  const next=new Set()
  for(const site of around(pos.x,pos.z,93)){
   const d=hypot(site.x-pos.x,site.z-pos.z)
   next.add(site.key)
   if(!live.has(site.key)){live.set(site.key,grow(site));dirty=true}
   const entry=live.get(site.key)
   entry.light.value=night
   entry.mat.opacity=1-smooth(d,48,89)
   for(const [m,alpha] of entry.materials)m.opacity=entry.mat.opacity*alpha
   entry.root.visible=entry.mat.opacity>.004
   if(entry.root.visible)entry.update(time,d)
   if(d<40)seats.push(...entry.wicks)
   if(d<17)nearest=entry
  }
  for(const [key,e] of live)if(!next.has(key)){for(const remove of e.paths)remove();scene.remove(e.root);e.mat.dispose();for(const [m] of e.materials)m.dispose();live.delete(key);dirty=true}
  if(dirty)refresh([...live.values()].flatMap(e=>e.flora))
  scene.userData.wonderLights=seats
 }
 function prompt(pos){
  if(!nearest)return ''
  const t=nearest.site
  if(abs(t.x-pos.x)>(t.k===0?2.85:8)||abs(t.z-pos.z)>(t.k===3?13:8.6))return ''
  return actions[t.k]
 }
 function use(){
  if(!nearest)return
  nearest.start=clock
  return replies[nearest.site.k]
 }
 return {update,prompt,use,get site(){return nearest?.site},live}
}
