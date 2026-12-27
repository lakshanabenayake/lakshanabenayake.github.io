import {tintMaterial} from './surfaces.js'
import * as T from './assets/three.module.min.js'

// A local skeleton keeps movement independent of the camera. All measurements are world units.
export function makeTraveler(scene,mesh,group,art,paints){
 const fabric=new T.MeshLambertMaterial({vertexColors:true})
 const complexion=fabric.clone()
 complexion.emissive.setHex(0x4b2925)
 const clothes={}
 function dress(parent,key){
  const geometry=art[key]
  const m=key==='Head'||key==='Hand'?complexion:fabric
  if(!clothes[key])clothes[key]=geometry.userData.paint?tintMaterial(m.clone(),geometry.userData.paint,paints):m
  return mesh(parent,geometry,clothes[key],0,0,0)
 }
 const {sin,cos,max,min,abs,PI}=Math
 const red=0xe86d5b,cream=0xfff3d9,skin=0xffb487,peach=0xffca9b,hair=0x412535,navy=0x393346,
 mint=0x75c6a6,green=0x4c957e,sage=0x91ad86,pink=0xff8994,rose=0xb75065,ochre=0xe59a52,
 tan=0xc5804b,brown=0x784131,sole=0x472937,egg=0xffd994,lilac=0xb588b9
 const player=group(scene,-.91,0,4.48),rig=group(player),hips=group(rig,0,1.21,0),body=group(hips)
 rig.scale.setScalar(1.094)
 const legs=[],arms=[],eyes=[],tails=[],flaps=[]
 const sphere=new T.SphereGeometry(1,14,10),slim=new T.SphereGeometry(1,10,7)
 const oval=(parent,c,x,y,z,w,h,d,tilt=0)=>{
 let m=mesh(parent,w>.2?sphere:slim,c,x,y,z,w,h,d);m.rotation.z=tilt;return m
 }
 const band=(parent,c,y,top,base,height,depth=1,x=0,z=0)=>mesh(parent,new T.CylinderGeometry(top,base,height,16),c,x,y,z,1,1,depth)
 // Rounded canvas bags, leather pockets and buckles
 function soft(parent,c,x,y,z,w,h,d,fillet=.045){
 let g=new T.BoxGeometry(w,h,d,4,4,4),v=g.attributes.position
 let size=new T.Vector3(w,h,d).multiplyScalar(.5),rr=min(fillet,w*.45,h*.45,d*.45)
 size.addScalar(-rr)
 for(let i=0;i<v.count;i++){
 let a=new T.Vector3().fromBufferAttribute(v,i),b=a.clone().clamp(size.clone().negate(),size)
 let p=a.sub(b).normalize().multiplyScalar(rr).add(b);v.setXYZ(i,p.x,p.y,p.z)
 }
 g.computeVertexNormals()
 return mesh(parent,g,c,x,y,z)
 }
 function cord(parent,c,w,points){
 return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),12,w,6,false),c,0,0,0)
 }
 for(let s of [-1,1]){
 const leg=group(hips,s*.16,0,0),knee=group(leg,0,-.493,0),ankle=group(knee,0,-.50,0)
 legs.push({leg,knee,ankle})
 band(leg,navy,-.178,.163,.165,.38)
 band(leg,0x625065,-.353,.169,.166,.048)
 band(leg,skin,-.435,.102,.091,.245)
 oval(knee,skin,0,0,0,.094,.104,.099)
 band(knee,skin,-.134,.09,.08,.299)
 band(knee,green,-.322,.144,.13,.18)
 band(knee,sage,-.25,.149,.15,.104)
 band(knee,red,-.426,.146,.143,.104)
 band(knee,sole,-.504,.136,.13,.098)
 dress(ankle,"Boot")
 const arm=group(body,s*.334,.623,0),elbow=group(arm,0,-.335,0)
 arms.push({arm,elbow})
 dress(arm,'Sleeve')
 dress(elbow,'Hand').scale.x=s
 }
 band(body,navy,.337,.324,.273,.712,.763)
 band(body,0x826049,.11,.303,.31,.108,.84)
 soft(body,ochre,0,.117,.278,.129,.102,.045)
 // Open coral traveling coat with separate flaring panels.
 for(let s of [-1,1]){
 const panel=group(body,0,.138,0)
 flaps.push(panel)
 const shape=new T.CylinderGeometry(.32,.471,.624,36,7,true,s>0?.19:PI,.94*PI)
 const v=shape.attributes.position,uv=shape.attributes.uv,weave=[]
 for(let j=0;j<v.count;j++){
  const u=uv.getX(j),t=1-uv.getY(j)
  const flare=1+.034*t*sin(u*PI*8+.64*t)+.018*t*cos(u*PI*16)
  v.setXYZ(j,v.getX(j)*flare,v.getY(j)+.024*t*t*cos(u*PI*4),v.getZ(j)*flare)
  weave.push(.008+.984*u,.013+.97*t,0)
 }
 shape.computeVertexNormals()
 shape.setAttribute('weave',new T.Float32BufferAttribute(weave,3))
 shape.userData.paint=13
 const coat=mesh(panel,shape,red,0,-.246,0,1,1,.753)
 tintMaterial(coat.material,13,paints)
 coat.material.side=T.DoubleSide
 cord(panel,0xffc079,.011,[[s*.061,.061,.241],[s*.078,-.288,.302],[s*.092,-.534,.355]])
 cord(body,0xffb47a,.017,[[s*.094,.151,.221],[s*.119,.385,.246],[s*.106,.601,.247]])
 for(let h of [.249,.377,.505])oval(body,egg,s*.108,h,.253,.024,.023,.017)
 const leg=legs[s>0?1:0].leg
 oval(leg,0xffc688,0,-.272,.157,.041,.041,.012)

 oval(body,red,s*.23,.407,.024,.137,.343,.247,s*.076)
 soft(body,0xa54c40,s*.323,.03,.143,.182,.176,.153).rotation.z=s*.12
 soft(body,tan,s*.323,.097,.178,.192,.101,.148)
 oval(body,egg,s*.331,.073,.251,.023,.024,.015)
 }
 const pack=group(body,0,.355,-.353)
 dress(pack,'Pack')
 for(let s of [-1,1]){
 cord(body,0xc47740,.055,[[s*.274,.108,.116],[s*.259,.45,.233],[s*.281,.765,.11],[s*.272,.763,-.229],[s*.243,.601,-.352]])
 soft(body,egg,s*.261,.374,.283,.113,.092,.025)
 }
 const scarf=group(body,0,.718,0)
 oval(scarf,0xe495ac,0,0,0,.399,.149,.328)
 oval(scarf,0xffbec6,0,.066,.068,.383,.111,.317,.112)
 const fold=mesh(scarf,new T.ConeGeometry(.245,.324,5),pink,.036,-.132,.268,1,1,.51)
 fold.rotation.z=PI-.106
 oval(scarf,0xb2485c,.022,-.108,.379,.084,.087,.03)
 oval(scarf,0xffdf91,.022,-.108,.396,.074,.076,.03)
 oval(scarf,0x21676b,.022,-.108,.427,.05,.052,.012)
 for(const side of [-1,1])oval(scarf,0xffe9a0,.022+.016*side,-.107,.443,.012,.029,.008,-side*.61)
 for(let s of [-1,1]){
 let tail=group(scarf,s*.177,0,-.219)
 soft(tail,s<0?pink:rose,0,-.292,-.028,.129,.666,.055)
 tails.push(tail)
 }
 band(body,peach,1.01,.114,.125,.38,.91,0,.018)
 const face=group(body,0,1.362,.037)
 face.scale.set(.878,.962,.91)
 dress(face,'Head')
 for(let s of [-1,1]){
 const eye=group(face,s*.172,-.045,.457);eye.rotation.y=s*.395;eye.scale.z=.26;eyes.push(eye)
 oval(eye,hair,0,.015,0,.111,.099,.051)
 oval(eye,0xfff8e3,0,0,.011,.104,.088,.053)
 oval(eye,hair,-s*.018,.003,.055,.058,.074,.025)
 oval(eye,0x974538,-s*.018,-.023,.076,.048,.053,.011)
 oval(eye,0xe8924c,-s*.018,-.046,.085,.038,.019,.005)
 oval(eye,0x2e212b,-s*.018,.013,.088,.034,.055,.009)
 oval(eye,0xffdda2,.015,-.047,.099,.011,.012,.006)
 cord(eye,hair,.011,[[-s*.084,.06,.051],[s*.015,.104,.012],[s*.094,.084,.022],[s*.128,.108,.017]])
 oval(eye,0xfffee3,-.025,.046,.106,.022,.025,.01)
 oval(eye,hair,.002,.161,-.064,.088,.021,.027,-s*.19)
 }
 const hat=group(face,0,.284,-.034)
 dress(hat,'Cap')
 // A sprig of two leaves pinned to the band, with a small enamel flower.
 const pin=group(hat,-.421,-.008,.338)
 pin.rotation.y=-.83
 for(const s of [-1,1])oval(pin,s>0?0x33826a:0x75ad59,-.067,.068*s,.034,.117,.049,.028,-s*.58)
 for(let j=0;j<5;j++)oval(pin,0xffefba,.065*sin(j*1.257),.065*cos(j*1.257),.066,.04,.058,.021,-j*1.257)
 oval(pin,0xffad43,0,0,.085,.045,.046,.026)
 const tassel=group(hat,0,-.226,-.654)
 oval(tassel,0x996ba4,0,-.12,-.037,.221,.194,.148)
 oval(tassel,pink,0,-.268,-.036,.104,.098,.112)
 const shadow=mesh(player,new T.CircleGeometry(1,32),new T.MeshBasicMaterial({color:0x2d3330,transparent:true,opacity:.35,depthWrite:false}),0,.022,0,.483,.301,1)
 shadow.rotation.x=-PI/2
 const cloth=[]
 body.traverse(o=>{if(o.material?.color.getHex()===red)cloth.push(o)})
 function pose(t,phase,pace,jump,vy,landing,tea,turn,greeting=5,pet=false,run=0){
 const greet=Math.min(1,greeting*4,Math.max(0,1.7-greeting)*3)*(1-pace)*(1-Math.min(1,jump*5))
 const crouch=pet?greet:0
 const air=min(1,jump*3.45),stride=pace*(1-air),step=sin(phase),sway=cos(phase)
 rig.position.y=jump
 hips.position.y=1.21+.046*step*step*stride-.128*landing-.067*air-.35*crouch
 hips.position.x=.031*sway*stride
 body.rotation.x=(.095+.121*run)*stride+.035*air+.13*landing+.78*crouch
 body.rotation.z=.043*sway*stride+.012*sin(t*1.67)-turn*.069
 body.rotation.y=.105*step*stride
 body.position.y=.013*sin(t*2.58)*(1-pace)
 face.rotation.set(-.16+.027*cos(phase*2)*stride+.019*sin(t*2.26)+.025*vy,.126*sin(t*1.06)*(1-pace)-.15*step*stride+turn*.29,-.029*sin(t*1.43))
 pack.rotation.x=.065*sin(phase*2+.57)*stride-.024*vy
 hat.rotation.z=-.067+.034*sway*stride
 pin.rotation.z=.054*sin(2.33*t)+.091*step*stride
 tassel.rotation.x=.34+pace*.63+.16*sin(phase*2-.7)*stride+.067*vy
 shadow.scale.set(.489-.121*air,.329-.067*air-.35*crouch,1);shadow.material.opacity=.368-.188*air
 for(let i=0;i<2;i++){
 const s=i?1:-1,a=phase+PI*i,forward=sin(a),lift=max(0,cos(a))
 const {leg,knee,ankle}=legs[i],{arm,elbow}=arms[i]
 const bend=1.47*crouch+(.15+.76*lift*lift)*stride+.61*landing+air*(i?.68:1.12)
 leg.rotation.x=-forward*(.574+.147*run)*stride-bend*.53+air*(i?.36:-.39)
 knee.rotation.x=bend
 ankle.rotation.x=-bend*.47+.322*forward*stride+.19*air
 arm.rotation.x=tea?-1.07:.48*forward*stride+.18*air+.053
 arm.rotation.z=s*(.1+.06*stride+.82*air+.121*landing)
 if(i===1&&!pet)arm.rotation.z+=greet*(2.13+.245*sin(10*t))
 if(i===1&&pet)arm.rotation.x-=crouch*(.33+.22*cos(10*t))
 elbow.rotation.x=tea?-1.03:-.147-.385*stride*max(0,-forward)-.393*air
 eyes[i].scale.y=max(.077,min(1,abs((t+.55)%4.63-2.3)*13))*(1-.669*greet+.138*air)
 flaps[i].rotation.x=-.119*forward*stride+.098*air
 flaps[i].rotation.z=s*(.031+air*.165)
 tails[i].rotation.x=.74+pace*.5+.13*sin(phase+.51*i)+.022*vy
 tails[i].rotation.z=s*(.34+.16*stride)
 }
 }
 function strike(u,key){
  const s=sin(PI*u)
  body.rotation.x+=s*(key==='l'?.84:.23)
  body.rotation.y+=sin(2*PI*u)*.71
  for(let i=0;i<2;i++){
   const {arm,elbow}=arms[i]
   arm.rotation.z+=(i?1:-1)*s*(key==='k'?1.89:.57)
   arm.rotation.x-=s*(i?1.99:.75);elbow.rotation.x-=.38*s
  }
 }
 function climb(t){
  for(let i=0;i<2;i++){
   const a=sin(t*PI*6)*(i?1:-1)
   arms[i].arm.rotation.x=-2.29+a*.51;legs[i].leg.rotation.x=-.64-.51*a
   legs[i].knee.rotation.x=.9+.4*a
  }
 }
 function parkour(b,t){
  const run=b.kind==='wall',grip=b.kind==='hang'
  body.rotation.x=run?.31:grip?.12:-.28
  body.rotation.z=run?b.sign*.38:(b.roll||0)*.76+.08*sin(t*4)
  for(let i=0;i<2;i++){
   const s=i?1:-1,a=sin(t*15)*s
   arms[i].arm.rotation.set(run?.78*a:grip?-2.67:i?-2.84:-1.03,0,s*(run?.79:.24))
   arms[i].elbow.rotation.x=run?-.7:-.34
   legs[i].leg.rotation.x=run?-.35-.87*a:-.79+.33*s
   legs[i].knee.rotation.x=run?.88+.67*a:1+.21*s
  }
 }
 function glide(t,roll){
  body.rotation.x=.4;body.rotation.z=roll*.57
  for(let i=0;i<2;i++){
   arms[i].arm.rotation.set(-2.48,0,(i?1:-1)*.25)
   arms[i].elbow.rotation.x=-.65
   legs[i].leg.rotation.x=.49+.13*sin(t*2.6)*(i?1:-1);legs[i].knee.rotation.x=.47
  }
 }
 const joints=[hips,body,face,pack,hat,...arms.flatMap(a=>[a.arm,a.elbow]),...legs.flatMap(a=>[a.leg,a.knee,a.ankle])]
 return {player,body,rig,joints,pose,cloth,red,cream,strike,climb,parkour,glide}
}
