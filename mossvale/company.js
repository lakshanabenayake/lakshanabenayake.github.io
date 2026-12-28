import * as T from './assets/three.module.min.js'
import {tintMaterial} from './surfaces.js'

export const roster=['Hammie','Rowan','Cassandee','Chippy','Traveler']
const {sin,cos,min,max,abs,PI}=Math
const group=parent=>{const node=new T.Group();parent.add(node);return node}
function fabricMaterial(paints,id){
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float fringe=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
   outgoingLight+=fringe*(.055+.24*max(0.,normal.y))*vec3(1.,.86,.52);
   outgoingLight+=diffuseColor.rgb*.087;
   #include <opaque_fragment>`)
 }
 if(id)tintMaterial(mat,id,paints)
 return mat
}
export function makeParty(classic,art,spec,paints){
 const player=group(classic.player.parent)
 player.position.copy(classic.player.position)
 player.add(classic.player);classic.player.position.set(0,0,0)
 const rig=group(player),casts=[],materials={}
 const shadow=new T.Mesh(new T.CircleGeometry(1,28),new T.MeshBasicMaterial({color:0x253233,transparent:true,depthWrite:false,opacity:.35}))
 shadow.rotation.x=-PI/2;shadow.position.y=.025;player.add(shadow)
 const cup=group(player)
 for(const who of roster.slice(0,4)){
  const root=group(rig),j={}
  for(const [part,[parent,x,y,z]] of Object.entries(spec[who])){
   const joint=j[part]=group(parent?j[parent]:root)
   joint.name=who+'_'+part;joint.position.set(x,y,z)
   const g=art[joint.name]
   if(!g)continue
   const id=g.userData.paint||0
   const m=new T.Mesh(g,materials[id]??=fabricMaterial(paints,id))
   m.receiveShadow=true;joint.add(m)
  }
  const dye=art[who+'_Dye']
  casts.push({root,j,hip:j.Hip.position.y,dye,base:dye.attributes.color.array.slice(),limbs:['L','R'].map(s=>['Thigh','Calf','Foot','Arm','Fore','Hand'].map(k=>j[k+s]))})
 }
 let active=0
 // Cache only articulated joints. Blending the rig root would move feet off ledges.
 const tracks=[...casts.map(({j,limbs})=>[j.Hip,j.Body,j.Head,j.Cape,...limbs.flat()]),classic.joints]
  .map(nodes=>nodes.filter(Boolean).map(node=>({node,from:node.quaternion.clone(),last:node.quaternion.clone()})))
 let prior='',age=0,duration=.18
 function resetBlend(){prior='';age=0}
 function blend(m,dt){
  const mode=m.transit?.kind||m.action?.kind||(m.climbing?'climb':m.glide?'glide':m.height>.01?'air':'stride')
  const changed=prior!==mode
  if(changed){
   duration=mode==='hang'?.105:mode==='stride'?.13:mode==='glide'?.23:.175
   age=prior?0:duration
  }
  age=min(duration,age+dt)
  const k=T.MathUtils.smoothstep(age,0,duration)
  for(const track of tracks[active]){
   const q=track.node.quaternion
   if(changed)track.from.copy(track.last)
   if(k<1)q.slerp(track.from,1-k)
   track.last.copy(q)
  }
  prior=mode
 }
 function select(i){
  if(!Number.isInteger(i)||i<0||i>4)return
  active=i;resetBlend()
  classic.player.visible=i===4;shadow.visible=rig.visible=i!==4
  casts.forEach(({root},k)=>root.visible=k===i)
  if(i===4){classic.body.add(cup);cup.position.set(0,.599,.542)}
  else{
   casts[i].j.Body.add(cup)
   cup.position.set(0,[.55,.77,.66,.58][i],i===0||i===3?.636:.479)
  }
 }
 function dye(hex){
  if(active===4){classic.cloth.forEach(m=>m.material.color.set(hex));return}
  const {dye:g,base}=casts[active],attr=g.attributes.color,c=new T.Color(),tint=new T.Color(hex),bytes=g.userData.shades
  for(let i=0;i<attr.count;i++){
   c.fromArray(base,i*3)
   const l=.58+.48*c.g+.25*c.r
   c.lerp(tint,.84).multiplyScalar(l)
   attr.setXYZ(i,c.r,c.g,c.b)
   const rgb=c.getHex()
   bytes[i*4]=rgb>>16;bytes[i*4+1]=rgb>>8&255;bytes[i*4+2]=rgb&255
  }
  attr.needsUpdate=true
 }
 function pose(t,phase,pace,jump,vy,landing,tea,turn,greeting=5,pet=false,run=0,riding=false){
  rig.position.y=jump
  if(active!==4){
   const {j}=casts[active]
   for(const item of [j.Staff,j.Sword,j.Shield])if(item)item.visible=true
  }
  if(active===4)return classic.pose(t,phase,pace,jump,vy,landing,tea,turn,greeting,pet,run)
  const {j,hip,limbs}=casts[active],row=active===1,cass=active===2,small=!row&&!cass
  const air=min(1,jump*3.6),walk=pace*(1-air),idle=(1-pace)*(1-air)
  const a=phase*(small?1.5:cass?.925:1),s=sin(a),c=cos(a),bounce=sin(2*a-.65),breath=sin(t*(small?2.66:2.1))
  const hello=idle*max(0,min(1,greeting*4,(1.72-greeting)*3)),bend=pet?hello:0
  const sprint=run*walk
  const reach=tea?0:bend,wave=pet||tea?0:hello
  j.Hip.position.y=hip+walk*((small?.096:.052)*s*s-.025)+sprint*(.097*s*s-.022)-(small?.076:.16)*landing-(small?.092:.32)*bend
  j.Hip.position.x=(small?.052:.033)*c*walk
  j.Body.position.y=.018*breath*idle
  j.Body.rotation.set(.137*sprint+.085*walk+.12*landing+.055*air+.56*reach,.115*s*walk-turn*.08,(small?.106:.046)*walk*c+.016*breath-turn*.117)
  j.Head.rotation.set(-.094+.028*bounce*walk+.023*vy+.017*breath+reach*.21+(tea?-.15:0),.159*sin(t*.928)*idle-.137*s*walk+.38*turn,.033*sin(t*1.49)+wave*.122)
  // Separate eyelids, lashes, brows and smiling mouths preserve the profile in motion.
  const joy=max(tea?.82:0,hello),blink=min(1,abs((t+.34)%4.33-2.15)*11,abs((t+.17)%7.8-5.34)*12)
  const open=max(joy,air*.84)
  j.Joy.visible=joy>.54;j.Eyes.visible=!j.Joy.visible
  j.Eyes.position.z=.006*(1-blink)
  j.Eyes.scale.y=max(.044,blink*(1+air*.118-joy*.487))
  j.Eyes.position.y=(small?0:-.033)*(1-j.Eyes.scale.y)+.003*sin(t*1.88)
  j.Eyes.position.x=.003*sin(.94*t)+.005*turn
  j.Brows.position.y=.025*open-.009*sprint+.004*sin(t*1.71)
  j.Brows.rotation.z=.041*turn+.033*joy
  j.Laugh.visible=open>.265&&!tea;j.Smile.visible=!j.Laugh.visible
  j.Laugh.scale.set(1-.328*air,.31+open*.65+.088*sin(t*15)*joy,1)
  j.Head.rotation.z+=joy*.076*sin(4.128*t)
  j.Head.rotation.x-=air*.096+joy*.068
  j.Body.rotation.z+=wave*.081*sin(6*t)
  if(j.Smile.visible)j.Smile.scale.x=.96+.091*wave+.025*breath
  shadow.scale.set((small?.589:.456)-.086*air,(small?.423:.277)-.05*air,1);shadow.material.opacity=.38-.204*air
  if(j.Hat)j.Hat.rotation.z=.029*sin(t*1.7)+.052*c*walk-.13*turn
  if(j.Plume)j.Plume.rotation.x=.15*breath+.17*bounce*walk+.061*vy
  if(j.Tassel)j.Tassel.rotation.z=.18*sin(t*2.5)+.41*walk*c+.07*vy
  if(j.Cape){
   j.Cape.rotation.x=.025+.245*walk+.126*sprint+.055*sin(t*2.75)+.115*walk*sin(2*a-.93)+.18*air
   j.Cape.rotation.z=.039*walk*s+.022*sin(1.75*t)+.16*turn
  }
  if(j.Pack){
   j.Pack.rotation.x=.079*bounce*walk-.02*vy
   j.Duck.rotation.set(.098*sin(4*t)-.085*walk*bounce,.52*sin(t*1.41),.085*cos(t*1.834))
   j.Bell.rotation.z=.137*sin(2*t)+.31*walk*sin(a-.55)+.45*turn
  }
  for(let i=0;i<2;i++){
   const [leg,knee,boot,arm,elbow,hand]=limbs[i],side=i?1:-1,forward=-side*s,lift=max(0,-side*c)
   const flex=(.103+.749*lift*lift)*walk+(.18+.39*lift)*sprint+.84*landing+air*(i?.72:1.12)+1.36*bend
   leg.rotation.z=side*(cass?-.034*idle:.035*idle)+.065*walk*c
   leg.rotation.x=-forward*walk*(small?.669:cass?.423:.539)-forward*sprint*.193-flex*.53+air*(i?.278:-.348)
   knee.rotation.x=flex
   boot.rotation.x=-flex*.47+.34*forward*walk+air*.31+.226*max(0,-forward)*sprint+.099*sin(a+.27)*walk
   boot.rotation.y=side*(.093+.068*idle)
   hand.rotation.z=side*.115*breath*idle
   const holds=row&&i===1||cass&&i===0,free=!holds&&!(active===3&&i===0)
   const greet=free&&(i===0?row:!row)?wave:0
   arm.rotation.z=side*((small?.419:cass?.264:.201)+.09*walk+.09*landing+(holds?.21:.82)*air+greet*(1.93+.284*sin(11*t)))
   arm.rotation.x=(holds?-.21:.046)+forward*walk*(holds?.14:.51)+.181*forward*sprint-.15*air-(free?reach*(.493+.21*cos(9*t)):0)
   elbow.rotation.x=holds?-1.18:-.198-.42*sprint-.37*walk*max(0,-forward)-.412*air
   if(tea&&free){arm.rotation.z=side*.04;arm.rotation.x=-.77;elbow.rotation.x=-1.39}
   if(holds){
    arm.rotation.z+=side*.55
    // Stabilize the grip in the traveler's local frame, even through turns.
    j.Staff.quaternion.copy(j.Body.quaternion).multiply(arm.quaternion).multiply(elbow.quaternion).invert()
    j.Staff.rotateZ(-side*(.051+.04*walk*c))
    j.Staff.rotateX(-.036+.124*forward*walk+.13*air-.47*reach+.27*sprint)
   }
   if(active===3&&i===0){
    arm.rotation.x=.894+.13*walk*s;arm.rotation.z=-.98;elbow.rotation.x=-2.85
    j.Sword.quaternion.copy(arm.quaternion).multiply(elbow.quaternion).invert()
    j.Sword.rotateZ(.658+.066*bounce*walk);j.Sword.rotateY(.32)
   }
   if(active===3&&i===1){
    elbow.rotation.x=-1.059
    j.Shield.rotation.set(1.01,.533,.15*s*walk+.22*wave)
   }
  }
  if(riding){
   const bob=.5+.5*sin(t*2.25)
   j.Hip.position.y-=.05+.04*bob
   j.Body.rotation.x+=.19+.042*bob
   j.Head.rotation.x-=.165
   if(j.Cape)j.Cape.rotation.x+=.59+.08*sin(t*6)
   if(j.Tassel)j.Tassel.rotation.x+=.95
   if(j.Plume)j.Plume.rotation.x-=.5
   limbs.forEach(([leg,knee,boot,arm],i)=>{
    leg.rotation.x=-.34+.16*(i?1:-1)
    leg.rotation.z=(i?1:-1)*.284
    knee.rotation.x=.59;boot.rotation.x=-.25
    if(small&&active!==3||row&&!i||cass&&i)arm.rotation.z+=(i?1:-1)*.62
   })
  }
  if(j.Gem)j.Gem.rotation.y=t*1.6
 }
 // Layer combat poses over the current walk or jump pose.
 function strike({u,key,combo}){
  if(active===4)return classic.strike(u,key)
  const {j}=casts[active],s=sin(PI*u),arc=sin(2*PI*u),big=key==='k'
  j.Brows.position.y-=.024*s
  j.Head.rotation.x+=.12*s
  if(key==='l'){
   j.Body.rotation.x+=s*.951;j.Hip.position.y-=s*.21
   j.CalfL.rotation.x+=s;j.ThighR.rotation.x-=.86*s
  }else if(active===0||key==='x'){
   j.Hip.position.y+=s*(big?.31:.1)
   j.Body.rotation.x-=arc*.32
   j.ArmL.rotation.z-=s*(big?1.68:.71);j.ArmR.rotation.z+=s*(big?1.68:.71)
   j.ForeL.rotation.x-=s*1.12;j.ForeR.rotation.x-=s*1.12
  }else if(active===1){
   j.Body.rotation.y-=.775*arc;j.Body.rotation.x-=.173*arc
   j.ArmL.rotation.x-=s*1.92;j.ForeL.rotation.x-=max(0,arc)*1.36
   j.ArmR.rotation.z+=s*.4;j.Staff.rotation.x+=s*(big?1.13:.55)
  }else if(active===2){
   j.Body.rotation.z+=.19*arc;j.ArmR.rotation.z+=s*1.79
   j.ArmL.rotation.x-=s*(big?1.18:.55);j.Staff.rotation.x+=s*(big?.35:1.84)
   j.ThighR.rotation.x-=.29*s
  }else{
   const side=combo===1?-1:1
   j.Body.rotation.y+=big?2*PI*u:arc*side*1.13
   j.ArmL.rotation.x-=s*1.59;j.ArmL.rotation.z+=.65*s
   j.ForeL.rotation.x+=s*1.4;j.Sword.rotation.x+=s*1.83
   j.ArmR.rotation.x-=s*.89;j.Shield.rotation.z+=arc*.56
  }
 }
 // Equipment hangs from the torso so the original hand grips stay aligned
 // with the character-specific spells, wave and teacup animations.
 const kit=group(player),metal=new T.MeshLambertMaterial({color:0xf0c071})
 const crystal=new T.MeshBasicMaterial({color:0x8be7ff})
 const coat=new T.MeshLambertMaterial()
 const hard=new T.OctahedronGeometry(1),soft=new T.SphereGeometry(1,10,6),rod=new T.CylinderGeometry(1,1,1,8)
 function piece(parent,shape,mat,x,y,z,w,h,d){
  const m=new T.Mesh(shape,mat);parent.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);return m
 }
 const pauldrons=group(kit)
 for(const s of [-1,1]){
  piece(pauldrons,soft,metal,s*.41,-.048,0,.245,.14,.263)
  piece(pauldrons,soft,coat,s*.409,-.007,0,.241,.163,.263)
  piece(pauldrons,hard,crystal,s*.41,-.024,-.248,.068,.109,.044)
 }
 const sling=group(kit),weapons={}
 for(const id of [0,2,4,5,7,9,11]){
  const arm=weapons[id]=group(sling)
  if(id===4){
   const curve=new T.QuadraticBezierCurve3(new T.Vector3(0,-.92,0),new T.Vector3(.86,0,0),new T.Vector3(0,.92,0))
   piece(arm,new T.TubeGeometry(curve,16,.066,6,false),metal,0,0,0,1,1,1)
   piece(arm,rod,crystal,0,0,0,.016,1.83,.016)
  }else if(id===2||id===7||id===11){
   if(id===11)for(const s of [-1,1])piece(arm,hard,crystal,s*.15,.24,0,.068,.31,.052)
   piece(arm,hard,crystal,0,-.23,0,.124,.837,.048)
   piece(arm,rod,metal,0,.689,0,.046,.52,.046)
   piece(arm,hard,metal,0,.468,0,.33,.095,.084)
   piece(arm,hard,crystal,0,.975,0,.08,.13,.08)
  }else{
   piece(arm,rod,metal,0,-.18,0,.048,1.99,.048)
   piece(arm,hard,crystal,0,.945,0,.125,.313,.125)
   if(id===5)for(const s of [-1,1]){
    piece(arm,hard,crystal,s*.193,.894,0,.069,.291,.064)
    piece(arm,hard,metal,0,.665,0,.29,.06,.073)
   }
   else piece(arm,new T.TorusGeometry(.238,.031,6,17),metal,0,.928,0,1,1,1)
  }
 }
 function equip({weapon,armor}){
  const base=active===4?classic.body:casts[active].j.Body
  base.add(kit)
  kit.position.set(0,[.62,.89,.79,.64,.66][active],0)
  pauldrons.visible=armor!==1
  pauldrons.scale.setScalar([1.31,1.13,.93,1.25,1][active])
  for(const id in weapons)weapons[id].visible=+id===weapon
  sling.position.set(.41,-.21,[-.64,-1.04,-.52,-.51,-.68][active])
  sling.rotation.z=-.586
  sling.visible=weapon!==0
  coat.color.setHex(({3:0xcf8140,6:0xab3526,8:0x35649e,10:0x47a89c,12:0x4f963d})[armor]||0x486455)
  crystal.color.setHex(({2:0xadceff,4:0x84ffd4,5:0x68edff,7:0xbc92ff,9:0xffba60,11:0x81fcff})[weapon]||0xe1fff3)
 }


 function climb(t){
  if(active===4)return classic.climb(t)
  const {j}=casts[active],a=sin(t*PI*6)
  j.Body.rotation.x=.21;j.Head.rotation.x=-.38
  j.ArmL.rotation.x=-2.28+a*.59;j.ArmR.rotation.x=-2.28-a*.59
  j.ThighL.rotation.x=-.66-a*.51;j.ThighR.rotation.x=-.66+a*.51
  j.CalfL.rotation.x=.89+a*.38;j.CalfR.rotation.x=.89-a*.38
 }
 function parkour(b,t){
  if(active===4)return classic.parkour(b,t)
  const {j,limbs}=casts[active],run=b.kind==='wall',grip=b.kind==='hang'
  const swing=sin(t*4.8)
  for(const item of [j.Staff,j.Sword,j.Shield])if(item)item.visible=false
  j.Body.rotation.set(run?.27:grip?.1:-.32,0,run?b.sign*.42:(b.roll||0)*.84+.07*swing)
  j.Head.rotation.x=run?-.24:-.38-(b.tension||0)*.09
  if(b.a)j.Body.rotation.x+=.16*(1-b.tension)
  if(j.Cape)j.Cape.rotation.x=grip?.06:.77+.15*swing
  limbs.forEach(([leg,knee,boot,arm,elbow],i)=>{
   const s=i?1:-1,stride=sin(t*15)*s
   arm.rotation.set(run?stride*.81:grip?-2.68:i?-2.87:-1.06+.26*swing,0,s*(run?.8:.29))
   elbow.rotation.x=run?-.81:-.28
   leg.rotation.x=run?-.37-stride*.91:grip?-.83+.25*s:-.63+s*.39+.2*swing
   knee.rotation.x=run?.91+.77*stride:grip?1.24:.8+.26*s
   boot.rotation.x=.15
  })
 }
 function glide(t,roll){
  if(active===4)return classic.glide(t,roll)
  const {j,limbs}=casts[active]
  for(const item of [j.Staff,j.Sword,j.Shield])if(item)item.visible=false
  j.Body.rotation.set(.39,0,.57*roll)
  j.Head.rotation.set(-.37,-roll*.6,.08*sin(t*2))
  if(j.Cape)j.Cape.rotation.x=.94+.15*sin(7*t)
  limbs.forEach(([leg,knee,boot,arm,elbow],i)=>{
   const side=i?1:-1
   arm.rotation.set(-2.48,.11*side,.43*side)
   elbow.rotation.x=-.57
   leg.rotation.x=.53+.12*sin(t*2.7)*side
   knee.rotation.x=.33-.14*side;boot.rotation.x=.162
  })
 }
 select(0);equip({weapon:0,armor:1})
 return {player,rig,pose,select,blend,resetBlend,climb,parkour,glide,equip,strike,cup,dye,red:classic.red,cream:classic.cream}
}
