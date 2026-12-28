import {village as treetopPlan,treetops,board,ride as treeRide} from './treetops.js?v=21'
import {buildVillage} from './treecraft.js?v=21'
import {forestStops,localGrove,barkMap} from './giants.js?v=21'
import {makeSight} from './aim.js?v=21'
import {drawLine} from './windline.js'
import {makeCanopy,climbStep} from './canopy.js?v=21'
import {lotus,steer,unfurl,catchWind} from './lotus.js'
import {createSky,islands,landingSite} from './sky.js'
import {createFrontiers} from './frontiers.js'
import {keeper,contract} from './routes.js'
import {progress} from './progress.js'
import {journal} from './journal.js'
import {createFauna} from './fauna.js'
import {makeRealms,realms,gardenStep} from './realms.js'
import {battleUI} from './battle-ui.js'
import {briars} from './briars.js'
import {surface,tintMaterial} from './surfaces.js'
import {neighbors} from './neighbors.js'
import {groundStep,crates,covers} from './footing.js'
import {regions,district,nearby,outerHit,nearDoor,river,waterLevel} from './country.js'
import {surroundings} from './settlements.js?v=21'
import {keeps,peaks,elevation,biome,streamingLand} from './range.js'
import {makeRoom,doors} from './houses.js'
import {makeTraveler} from './traveler.js'
import {loadPaint,plant} from './paint.js?v=20'
import * as T from './assets/three.module.min.js'
import {decodeWorkshop} from './sculpts.js'
import {guideposts,walkDeck} from './sites.js'
import {wonders} from './wonders.js'
import {makeParty,roster} from './company.js?v=21'
const sculpt=async name=>decodeWorkshop(await (await fetch('./assets/'+name+'.glb')).arrayBuffer())
const [art,company,curios,skyArt,guardians,flora,creatures,vaults,frontier,depths,wilds,silk,joints]=await Promise.all([sculpt('workshop'),sculpt('company'),sculpt('wonders'),sculpt('sky'),sculpt('guardians'),sculpt('garden'),sculpt('fauna'),sculpt('vaults'),sculpt('frontier'),sculpt('depths'),sculpt('wilds'),sculpt('glider'),fetch('./assets/joints.json').then(r=>r.json())])
const $=s=>document.querySelector(s), canvas=$('canvas')
const PI=Math.PI, tau=2*PI, {cos,sin,hypot,abs,min,max}=Math, V=T.Vector3
let seed=760
const r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(r()*a.length)],rnd=(n=1)=>n*(r()-.5),clamp=(v,a,b)=>max(a,min(b,v))
const gpu=canvas.getContext("webgl2",{antialias:true,alpha:false})
const renderer=gpu?new T.WebGLRenderer({canvas,context:gpu,antialias:true}):new (await import("./software.js")).SoftwareRenderer(canvas)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true
const paints=await loadPaint()
const {print,field,atlas:swatches,habitat}=paints
if(!gpu){
 const sampler=document.createElement('canvas')
 sampler.width=sampler.height=1024
 const context=sampler.getContext('2d',{willReadFrequently:true})
 for(const name of ['gouache','thread','skyline']){
  context.drawImage(paints[name].image,0,0,1024,1024)
  renderer[name]=context.getImageData(0,0,1024,1024).data
 }
}
// Use the luminance of the brushwork as a repeatable wash on stone, plaster and timber.
const sheet=document.createElement('canvas');sheet.width=sheet.height=512
const paperCtx=sheet.getContext('2d')
paperCtx.drawImage(field.image,0,0,512,512)
const inkData=paperCtx.getImageData(0,0,512,512).data
const wash=new Uint8Array(512*512)
let average=0
for(let i=0;i<wash.length;i++)average+=inkData[4*i]+inkData[4*i+1]
average/=wash.length
for(let i=0;i<wash.length;i++)wash[i]=clamp(128+1.48*(inkData[4*i]+inkData[4*i+1]-average),0,255)
const pigment=new T.DataTexture(wash,512,512,T.RedFormat)
pigment.wrapS=pigment.wrapT=T.RepeatWrapping
pigment.magFilter=T.LinearFilter; pigment.minFilter=T.LinearMipmapLinearFilter
pigment.generateMipmaps=true; pigment.needsUpdate=true
paperCtx.drawImage(swatches.image,0,0,512,512)
renderer.atlas=paperCtx.getImageData(0,0,512,512).data
renderer.pigment=wash;renderer.meadow=inkData;field.wrapS=field.wrapT=T.RepeatWrapping;field.needsUpdate=true
const scene=new T.Scene(), camera=new T.PerspectiveCamera(44,1,.15,235)
scene.background=new T.Color(0xfffadf)
scene.fog=new T.Fog(0xfffadf,32,59)
const sky=new T.HemisphereLight(0xfff9ed,0xe0edff,1.68),sun=new T.DirectionalLight(0xffebbe,2.13)
sun.position.set(-24,42,18);sun.castShadow=true
sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-32,right:32,bottom:-32,top:32,near:.5,far:95})
sun.shadow.normalBias=.032;sun.shadow.bias=-.00018
scene.add(sky,sun,sun.target)
const cube=new T.BoxGeometry(), ball=new T.SphereGeometry(1,16,10),leaf=new T.DodecahedronGeometry(1,0),rock=new T.IcosahedronGeometry(1,0),stone=new T.DodecahedronGeometry(1,1),pole=new T.CylinderGeometry(1,1,1,10),cone=new T.ConeGeometry(1,1,10),flat=new T.CircleGeometry(1,28)
// Share just six vertices per small leaf and use two triangles per flower stem side.
const bud=new T.BufferGeometry()
bud.setAttribute('position',new T.Float32BufferAttribute([1,0,0, 0,0,1, -1,0,0, 0,0,-1, 0,1,0, 0,-1,0],3))
bud.setIndex([4,1,0,4,2,1,4,3,2,4,0,3,5,0,1,5,1,2,5,2,3,5,3,0])
bud.computeVertexNormals()
const stem=new T.CylinderGeometry(1,1,1,3,1,true),blade=new T.ConeGeometry(1,1,4,1,true)
const treeBark=0x755143, deep=0x403236, wood=0x894728, trim=0x582f24, moss=[0x61a137,0x98c143,0x41833b,0xaac944,0x77b73e], forest=[0x236448,0x4a903b,0x69a737,0x90bb32,0x387e3e],stones=[0x789383,0x96a68d,0xb5b59b,0x6c877a]
const clumps=[]
function brush(x,y,z,w,h,type,tone=1){
 const flip=sin(13*x+2*y+5*z)>0?-1:1
 clumps.push([x,y,z,w*flip,h,type,tone])
}
function painted(g,key){const copy=g.clone();copy.userData={paint:key};return copy}
const verdigris=painted(ball,1),mossBlock=painted(cube,2),masonry=painted(cube,4),stoneDrum=painted(pole,4)
const batches=new Map(), dummy=new T.Object3D(), solid=new T.MeshLambertMaterial(),color=new T.Color(), lamps=new T.MeshBasicMaterial({color:0xffcc60})
const pigments=new Map()
function finish(mat,g){
 const id=g.userData.paint,sculpt=g.userData.sculpt
 if(!id&&!sculpt)return mat
 const key=g.userData.giant?200+g.userData.kind:(id||0)+(sculpt?100:0)
 if(!pigments.has(key)){
 const m=mat.clone()
 if(sculpt)m.vertexColors=true
 if(g.userData.giant&&gpu){
  m.defines={...m.defines,GIANT:1}
  if(g.userData.kind!==2)m.map=barkMap(g.userData.kind)
  else m.defines.PARASOL=1
 }
 if(id&&id<=4)m.defines={...m.defines,SWATCH:id}
 m.onBeforeCompile=shader=>mat.onBeforeCompile(shader)
 if(id>=5)tintMaterial(m,id,paints)
 pigments.set(key,m)
 }
 return pigments.get(key)
}
function put(g,c,x,y,z,sx,sy,sz,rz=0,ry=0,rx=0){
 if(g===cube||g===pole){
  if(c===wood||c===trim||c===treeBark||c===0x624332||c===0xb68153||c===0xae6943||c===0xc89758||c===0x805234||c===0xa46b43||c===0xad7041||c===0xb4835c||c===0x9c6845||c===0xc4915e)g=surface(g,sy>max(sx,sz)?9:5)
  else if(c===0xffe1a1||c===0xffdd99||c===0xffdfa6||c===0xe4cc91||c===0xffe0a1)g=surface(g,7)
 }
 if(g===rock||g===stone||g===leaf&&stones.includes(c))g=surface(g,8)
 if(!batches.has(g))batches.set(g,[])
 dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.scale.set(sx,sy,sz);dummy.updateMatrix()
 batches.get(g).push([dummy.matrix.clone(),c])
}
const shingle=(...a)=>put(surface(cube,6),...a)
const ell=(...a)=>put(ball,...a),box=(...a)=>put(cube,...a),cyl=(...a)=>put(pole,...a),bush=(...a)=>put(a[4]<.242?bud:leaf,...a)
function beam(c,a,b,w,g=pole){
 const A=new V(...a),B=new V(...b),mid=A.clone().lerp(B,.5),vec=B.sub(A)
 dummy.quaternion.setFromUnitVectors(new V(0,1,0),vec.clone().normalize())
 dummy.position.copy(mid);dummy.scale.set(w,vec.length(),w);dummy.updateMatrix()
 if(!batches.has(g))batches.set(g,[])
 batches.get(g).push([dummy.matrix.clone(),c])
}
function mesh(parent,geometry,c,x,y,z,sx=1,sy=sx,sz=sx){
 const m=new T.Mesh(geometry,c.isMaterial?c:new T.MeshLambertMaterial({color:c}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m
}
function group(parent,x=0,y=0,z=0){let p=new T.Group();p.position.set(x,y,z);parent.add(p);return p}
let room=null
const blocks=[]
function block(x,z,a,b=a){blocks.push({x,z,a:a+.29,b:b+.29})}
const canopy=makeCanopy(scene,keeps)
const bridges=[-14,0,14]
let deck=null,liftOffset=0
function hits(x,z,pad=0,feet=-Infinity){
 if(deck)return walkDeck(deck,x,z)===null
 if(room)return room.hits(x,z,pad)
 if(outerHit(x,z,pad)||canopy.blocked(x,z,pad,feet))return true
 if(abs(x)>66||abs(z)>66)return false
 if(hypot(abs(x)-27.21,z-13.55)<3.47+pad)return true
 if(abs(x)<27.4+pad&&z>11.62-pad&&z<15.48+pad&&!bridges.some(b=>abs(x-b)<1.24-pad))return true
 return blocks.some(o=>(!o.top||feet<o.top-.045)&&covers(o,x,z,pad))
}
function wall(x,z,a,b){blocks.push({x,z,a:a+.265,b:b+.265,rect:true})}
const pond=(x,z)=>hypot((x+1.35)/4.05,(z+4.55)/2.69)
block(-1.35,-4.55,4.06,2.69);block(.21,-10,5.85,5.17);block(8.77,-9.71,6.52,5.81)
block(-5.1,-9.9,3.17,2.17)
wall(17,-6.5,2.51,2.22)
wall(7.45,2.35,2.21,1.82);wall(4.75,2.62,.56,2.27);wall(13.1,4.4,2.1,1.82)
wall(-10.88,3.3,2.08,1.85)
wall(-8,18.2,2.06,1.8);wall(20,.72,2.07,1.81)
block(7,18.55,2.12);block(-17,-7.6,2.37,2.14);block(-17,-4.29,2.52,1.69)
const paths=[
 [[1,24],[0,19],[0,14],[0,10],[1,7],[-.47,4.65],[-2.69,1.14],[-5.59,-.13],[-8.78,-3.72],[-10.88,-9],[-6.42,-15],[0,-17.4],[10,-17.81],[17,-12]],
 [[-3.2,1.28],[.36,-.31],[3.5,-1.34],[10,-1.66],[17,-3.12],[21,-5.59],[24,-6.35]],
 [[.81,7.23],[5.52,6.82],[8.45,6.01],[14.39,7.88],[19.28,5.04],[22.5,2.59],[24,-4.5]],
 [[1,8],[-5,6.87],[-10,8.11],[-14,9],[-19,5.19],[-21,-.53],[-21,-6.54],[-17,-11],[-11,-9]],
 [[-5.46,-.13],[-10.39,-.02],[-16.34,-1.18],[-21,-.28]],
 [[-14,9],[-14,13.45],[-13.48,17],[-8.9,21.15],[-1.1,20.15],[7.46,21.63],[13.1,17],[14,14],[14,8]],
 [[-6,6.59],[-5.48,2.73],[-5.5,0]],
 [[10.55,6.62],[10.33,3.45],[10.39,-1.58]]
]
const segments=paths.flatMap(points=>new T.CatmullRomCurve3(points.map(([x,z])=>new V(x,0,z))).getPoints(76))

function road(x,z){let d=1000;for(const a of segments)d=min(d,(x-a.x)**2+(z-a.z)**2);return Math.sqrt(d)}
// Paint the meadow, footpaths, scattered earth and contact shadows into one ground map.
const map=document.createElement('canvas');map.width=map.height=2048
const ctx=map.getContext('2d')
ctx.translate(1024,1024);ctx.scale(32,32)
function dot(x,z,a,b,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,z,a,b,0,0,tau);ctx.fill()}
for(let i=-32;i<32;i+=16)for(let j=-32;j<32;j+=16)ctx.drawImage(field.image,i,j,16,16)
ctx.globalAlpha=.34
for(let i=0;i<18500;i++)dot(rnd(50),rnd(50),r()*1.5,r()*.9,pick(['#6197333b','#d4d53642','#548d452c','#e6ea612e']))
ctx.globalAlpha=1
const sand=document.createElement('canvas')
 sand.width=sand.height=256
 const swatch=swatches.image.width/2
 sand.getContext('2d').drawImage(swatches.image,4,swatch+4,swatch-8,swatch-8,0,0,256,256)
 const sandy=ctx.createPattern(sand,'repeat')
 sandy.setTransform(new DOMMatrix().scale(.035))
 for(const a of segments)dot(a.x,a.z,1.01+r()*.27,1.07+r()*.25,sandy)
 for(let i=0;i<segments.length;i+=2){
 const a=segments[i]
 for(let k=0;k<15;k++){
 const t=k*2.39+i,l=1.08+.33*sin(i+k*79)
 dot(a.x+l*cos(t),a.z+l*sin(t),.089+.08*sin(t),.085,sandy)
 }
 }
for(let i=0;i<5500;i++){
 let a=pick(segments),x=a.x+rnd(3.3),z=a.z+rnd(3.2)
 dot(x,z,.04+r()*.23,.03+r()*.15,pick(['#b68b543d','#ffe6aa63','#f4d59566']))
}
for(let i=0;i<27500;i++)dot(rnd(55),rnd(55),r()*.082,r()*.053,pick(['#ffffb855','#81512d24','#ffed8238']))
ctx.save()
ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=.46
for(let x=-32;x<32;x+=8)for(let z=-32;z<32;z+=8)ctx.drawImage(field.image,x,z,8,8)
ctx.restore()
function shade(x,z,a,b=a){ctx.save();ctx.translate(x,z);ctx.scale(a,b);let g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'#17371ee6');g.addColorStop(.55,'#25452677');g.addColorStop(1,'#23432700');dot(0,0,1,1,g);ctx.restore()}
// Dappled cast shadows and soft contact patches around the spring.
ctx.save()
ctx.globalAlpha=.81
for(const [x,z,a,b] of [[-7,-5,3.7,3.1],[1,-6,6,3.2],[7.42,2.8,3.6,3.8],[12.9,5.01,3.59,3.4],[-11.2,4.24,3.29,3.1],[-9.14,8.2,5.43,4.79],[-4.4,9,3.23,2.51],[5.53,-3.71,4,2.1],[1.18,-8.1,7.58,4.41]]){
 shade(x,z,a,b)
 for(let j=0;j<77;j++){
 const t=j*2.4,R=.48+.62*cos(t*17)
 dot(x+a*cos(t)*R,z+b*sin(t)*R,.14+.096*sin(t),.133+.073*cos(t*6),'#304c3934')
 }
}
ctx.restore()
shade(1,-9,8,7);shade(17,-6.5,5,4.3);shade(10,-9,9,7)
const tex=new T.CanvasTexture(map);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
const floor=mesh(scene,new T.PlaneGeometry(64,64),new T.MeshLambertMaterial({map:tex}),0,0,0)
floor.rotation.x=-PI/2;floor.receiveShadow=true
function tuft(x,y,z,s){
 for(let i=-2;i<=2;i++)put(blade,pick(moss),x+i*s*.22,y+s*.54,z+rnd(.19),s*.18,s*(1+r()*.68),s*.16,-i*.36,r())
}
function flowers(x,y,z,n,rad){
 if(rad>.54)brush(x,y+.298,z,rad*1.29,.64+rad*.32,sin(3*x+z)>.61?5:2,.92)
 const c=pick([0xfff7da,0xfffcde,0xffb736,0xff885e,0xfbb7dd,0xffdb3c])
 for(let i=0;i<n;i++){
 let u=x+rnd(rad),v=z+rnd(rad),h=.1+r()*.24
 put(stem,0x478030,u,y+h/2,v,.012,h,.012)
 bush(c,u,y+h,v,.08,.06,.08)
 if(i%2===0)bush(0xffc034,u,y+h+.045,v,.04,.035,.04)
 }
}
function shrub(x,y,z,s){
 s*=.84;const a=pick(forest)
 brush(x,y+s*.52,z,2.57*s,1.88*s,Math.sin(18*x+z)>.15?1:0,.82+.18*cos(z))
 for(let k=0;k<1;k++)brush(x+(k?1:-1)*s*.62,y+s*.34,z+.253*s,1.36*s,1.17*s,k,.92)
 if(y===0)shade(x,z,s*1.59)
 // Keep the seeded path and flower layout consistent across revisions.
 for(let j=0;j<48;j++)r()
}
function tree(x,z,s){
 shade(x,z,2.35*s);block(x,z,s*.48)
 // Paint broken pools of cool shade beneath the leaves.
 ctx.save()
 ctx.globalAlpha=.46
 shade(x+2.12*s,z-1.63*s,4.56*s,3.78*s)
 for(let i=0;i<115;i++){
 const a=i*2.4,radius=Math.sqrt(i/115)*s
 dot(x+2.12*s+3.81*radius*cos(a),z-1.63*s+3.27*radius*sin(a),(.43+.27*cos(i))*s,.33*s,'#1d51374a')
 }
 ctx.restore()
 const h=(4.8+r()*2.2)*s
 canopy.tree(x,0,z,s,h*.66)
 cyl(treeBark,x,h/2,z,.34*s,h,.34*s)
 for(let j=0;j<5;j++){
 let a=tau*j/5,dx=cos(a)*s,dz=sin(a)*s
 beam(treeBark,[x,.91*s,z],[x+dx,.04,z+dz],.16*s)
 beam(treeBark,[x,h*.53,z],[x+dx*1.34,h*.97,z+dz*1.34],.155*s)
 }
 for(let i=0;i<16;i++){
 let a=tau*i/8,d=(i<8?1.68:1.25)*s
 let X=x+cos(a)*d,Z=z+sin(a)*d,Y=h+s*(i*.117+rnd(.88)),k=s*(1.01+r()*.73)
 if(i%2===0)brush(X,Y,Z,3.86*k,3.17*k,0,i<8?.68:1)
 if(i%4===0)brush(X,Y-.94*k,Z,1.44*k,1.91*k,3,.79)
 for(let j=0;j<10;j++)r()
 }
 shrub(x+.46*s,0,z+.1,.67*s)
}
// The far keeps are open on the south side. The road passes through the gate.
for(const [x,z,name,roof] of keeps){
 const y=3.85,cream=0xf1d7aa
 const brick=(c,u,h,v,w,b,d)=>put(c===cream?masonry:cube,c,x+u,y+h,z+v,w,b,d)
 wall(x,z-3.42,5.89,2.2)
 brick(cream,0,3.76,-3.42,11.52,7.58,4.4)
 brick(0xaa8064,0,.45,-3.42,11.7,.97,4.54)
 brick(roof,0,7.71,-3.42,11.86,.45,4.71)
 for(let j=-5;j<=5;j++){
  brick(cream,j,8.17,-1.31,.59,.75,.76)
  if(j%2===0){
   brick(0x5b4845,j,5.82,-1.16,.69,1.74,.21)
   brick(0xffce7b,j,5.82,-1.02,.42,1.42,.09)
  }
 }
 brick(0x643c30,0,1.71,-1.11,3.16,3.51,.26)
 ell(0x643c30,x,y+3.43,z-1.11,1.58,1.29,.14)
 for(let j=-4;j<=4;j++)brick(0x965330,j*.3,1.89,-.936,.279,3.77-.034*j*j,.12)
 for(let s of [-1,1]){
  ell(0xfcbd53,x+s*.27,y+1.68,z-.78,.114,.14,.112)
  brick(roof,s*2.51,3.19,-1.03,1.17,3.36,.18)
  brick(0xffc753,s*2.51,3.32,-.86,.61,.61,.21)
  for(let k=0;k<3;k++)brush(x+s*(2.58+1.21*k),y+2.71,z+5.92,1.59,1.91+k*.27,3,.917)
  brick(cream,s*5.7,1.46,2.2,.66,3.06,7.11)
  wall(x+s*5.7,z+2.2,.33,3.55)
  brick(cream,s*3.67,1.46,5.43,4.21,3.06,.72)
  wall(x+s*3.67,z+5.43,2.12,.36)
  for(let j=0;j<6;j++)brick(cream,s*5.7,3.18,-.44+j,.72,.64,.51)
  for(let j=0;j<4;j++)brick(cream,s*(1.89+j),3.18,5.43,.51,.64,.75)
  brick(0x916242,s*1.64,2.06,5.48,.26,4.23,.89)
  ell(0xffcb62,x+s*1.63,y+4.31,z+5.48,.211,.285,.21)
 }
 brick(0xe6c895,0,.008,2.32,3.14,.04,7.61)
 for(let [u,v,h,r] of [[-5.54,5.36,5.55,1.31],[5.54,5.36,5.55,1.31],[-5,-3.4,10,1.72],[5,-3.4,10,1.72],[0,-4,12.4,1.96]]){
  block(x+u,z+v,r)
  put(stoneDrum,cream,x+u,y+h*.5,z+v,r,h+.09,r)
  for(let j of [.43,h-2.27,h-.34])cyl(0xc09165,x+u,y+j,z+v,r+.087,.238,r+.087)
  put(art.Turret,0xffffff,x+u,y+h,z+v,r,r,r)
  for(let s of [-1,1]){brick(0x493f42,u,h-1.26,v+s*r,.48,1.28,.11);brick(0x493f42,u+s*r,h-1.26,v,.11,1.28,.48)}
  cyl(0xaa6549,x+u,y+h+3.25*r,z+v,.058,1.85,.058)
  brick(0xcc4e37,u+.754,h+3.48*r,v,1.54,.61,.086)
 }
}
const trailFlags=[]
for(let [x,z] of peaks){
 const h=elevation(x,z)
 cyl(0x634735,x+1.04,h+1.56,z,.083,4.54,.083)
 trailFlags.push(mesh(scene,cube,0xde6233,x+1.97,h+1.45,z,1.84,.76,.094))
 for(let i=0;i<4;i++)put(stone,stones[i],x+1.05,h+.17+i*.31,z,.85-i*.17,.22,.79-i*.17)
}

for(let i=0;i<18;i++){
 let a=i*2.4,d=1.19+r()*.17,x=cos(a)*28*d,z=sin(a)*24*d+1
 tree(x,z,.58+r()*.54)
}
for(let p of [[-14.2,-12.3,1.02],[-9,-16,.67],[15,-14.6,1.02],[-17.7,10.48,.62],[-19,2,.72],[-21,9,.84],[20,11,.71],[-22.9,-5,.86],[22,-9,1.03]])tree(...p)
for(let i=0;i<36;i++){
 let a=r()*tau,x=cos(a)*(27+r()*3),z=sin(a)*(23+r()*2)+1
 if(z<11||z>16)shrub(x,0,z,.34+r()*.59)
}
for(let i=0;i<830;i++){
 let x=rnd(55),z=rnd(46)
 if(road(x,z)<1.31||hits(x,z,-.13)||z>11.69&&z<15.35)continue
 tuft(x,0,z,.085+r()*.19)
 if(i%16===0)flowers(x,0,z,6,.83)
 if(i%62===0)shrub(x,0,z,.34+r()*.27)
}
for(let i=0;i<327;i++){
 let p=pick(segments),x=p.x+rnd(2.43),z=p.z+rnd(2.44),s=.031+r()**3*.12
 if(z<11.64||z>15.48)bush(pick([0xfce1ad,0xe7b789,0xcc9e6c]),x,0,z,s,.018,s*.65,0,r()*6)
}
// Liberty Spring. All of the sculpture is physical geometry, including the eye sockets and hair.
const X=-1.35,Z=-4.55,jade=0xa9decd,dark=0x397d7a,ink=0x234f56,gold=0xffca53
const head=new T.Matrix4().compose(new V(.53,6.37,-11.35),new T.Quaternion().setFromEuler(new T.Euler(-.403,-.214,.755,'YXZ')),new V(1.534,1.646,1.525))
function at(x,y,z){return new V(x,y,z).applyMatrix4(head)}
function part(g,c,x=0,y=0,z=0,w=1,h=1,d=1,az=0,ay=0,ax=0){
 put(g,c,x,y,z,w,h,d,az,ay,ax)
 batches.get(g).at(-1)[0].premultiply(head)
}
const oval=(...a)=>part(verdigris,...a)
function curve(points,radius,c,local=true,n=18){
 let g=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new V(...v))),n,typeof radius==='number'?radius:1,8,false)
 if(typeof radius!=='number'){
 let attr=g.attributes.position
 for(let i=0;i<=n;i++){
 let center=g.parameters.path.getPointAt(i/n)
 for(let j=0;j<=8;j++){
 let q=i*9+j,v=new V().fromBufferAttribute(attr,q).sub(center).multiplyScalar(radius(i/n)).add(center)
 attr.setXYZ(q,v.x,v.y,v.z)
 }
 }
 g.computeVertexNormals()
 }
 if(local)g.applyMatrix4(head)
 if(typeof c==="number"&&((c>>8)&255)>(c>>16)*1.13)g.userData.paint=1
 g.computeBoundingBox()
 let mid=g.boundingBox.getCenter(new V())
 g.translate(-mid.x,-mid.y,-mid.z)
 put(g,c,mid.x,mid.y,mid.z,1,1,1)
}
for(const name of ['Face','Portrait','Locks','Diadem'])part(art[name],0xffffff)
// Neck and broad robed shoulders disappear into the hillside.
oval(0x70afa3,0,-4.92,-.99,2.39,3.67,2.11)
put(verdigris,0x92cfc0,8.63,.42,-10.19,7.38,6.64,5.04)
put(verdigris,0x73ad9e,10.41,1.5,-11.61,4.48,6.06,4.53)
// The mantle is a continuous pleated shell with accent lines on the crests.
{
 const g=new T.BufferGeometry(),v=[],idx=[]
 function fold(u,t){
 const f=sin(PI*t),pleat=cos(u*PI*11+.42*sin(t*6.28))
 return [5.74+u*8.16+t*3.07+f*1.16+.147*pleat, .03+t*(6.31+1.88*u)+f*1.26+.124*pleat,
 -4.59-.047*(u*8-4)**2-6.15*t+1.97*f+.391*pleat]
 }
 for(let i=0;i<=88;i++)for(let j=0;j<=32;j++){
 v.push(...fold(i/88,j/32))
 let a=i*33+j
 if(i<88&&j<32)idx.push(a,a+33,a+1,a+1,a+33,a+34)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.userData.paint=1;g.computeVertexNormals()
 g.translate(-10,-3,7)
 put(g,0x9ed7c2,10,3,-7,1,1,1)
 for(let i=0;i<=11;i++){
 let p=Array.from({length:24},(_,j)=>fold(i/11,j/23))
 curve(p,i%2?.038:.085,i%2?0x286365:0xc7e9c9,false,32)
 }
}
for(let [x,y,z,w] of [[-5.5,.38,-9.1,2.23],[4.59,.38,-6.7,1.56],[9.4,5.38,-10.32,1.47],[11.26,5.16,-9.1,1.14],[6.9,3.02,-6.27,.97],[4.89,3.14,-10.2,1.54],[1.13,.69,-8.24,1.22],[12.33,.44,-5.31,2.08]]){
 for(let i=0;i<4;i++){let u=x+rnd(2*w),v=z+rnd(w),h=y+rnd(.6)
 shrub(u,x<0?0:h,v,w*(.26+.38*r()));if(i%3===0)ivy(u,h+.24,v+.5,5+r()*14)
 }
}
for(let j of [-13,-11,-9,-8,-1,0,1,2,7,8,9,13]){
 let a=j*.132,p=at(4.47*sin(a),4.47*cos(a),.95+.83*cos(a))
 shrub(p.x,p.y-.19,p.z,.42+r()*.31);flowers(p.x,p.y+.18,p.z,8,.68)
 if(j%2)ivy(p.x,p.y,p.z+.47,4+r()*12)
}
for(let j=0;j<14;j++){
 let p=at(-3.26+rnd(.51),rnd(4),1+rnd(.98))
 shrub(p.x,Math.max(0,p.y-.35),p.z-.47,.35+r()*.56)
}
for(let i=0;i<13;i+=2){
 let u=5.45+i*.725,v=-5.9+.037*(u-9.4)**2
 shrub(u,.15,v+1.78,.66+r()*.79)
 if(i%2===0)flowers(u,.75,v+2.21,10,1.23)
}
for(let i=0;i<16;i++){
 let t=i/15,u=5.35+5.42*t,v=-5.35-1.55*t,h=1.39+4.24*t
 shrub(u,h,v,.51+r()*.49)
 if(i%3===0)ivy(u,h,v+.44,9+r()*6)
}
function ivy(x,y,z,n){
 const drop=.145*n
 brush(x,y-drop*.37,z+.064,max(.6,drop*.78),drop*1.29,3,.78)

 for(let i=0;i<n;i++){
 x+=rnd(.117);y-=.141
 pick(forest)
 }
}
// Patina and small vines clinging to the hairline, cheek and crown
{
 let saved=seed
 for(let j=0;j<10;j++){
 let p=at(3.28+rnd(.39),-.22+rnd(2.87),1.18+rnd(.68))
 shrub(p.x,p.y-.21,p.z,.344+r()*.26)
 if(j%3===0)ivy(p.x,p.y,p.z+.26,5+r()*8)
 }
 for(let i=0;i<6;i++){
 let t=i/5,p=at(3.19-.18*t,1.18+t*.81,1.48+t*.38)
 shrub(p.x,p.y,p.z,.29+r()*.27)
 }
 seed=saved
}
// Animated water ribbons follow a gravity curve. Foam and ripples follow the impact.
const falls=[],rings=[],glints=[]
const water=new T.MeshPhongMaterial({color:0x48bfb3,shininess:42,specular:0x82f3ef})
function cascade(start,end,size){
 const layers=[]
 for(let j=0;j<9;j++){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(25*6),3));let idx=[]
 for(let i=0;i<48;i+=2)idx.push(i,i+1,i+2,i+1,i+3,i+2,i+2,i+1,i,i+2,i+3,i+1)
 g.setIndex(idx);g.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(150).fill(.577),3))
 const mat=new T.MeshBasicMaterial({color:pick([0xfffef8,0xbcf7fb,0x84e8ec,0xe6ffff]),transparent:true,opacity:.35+r()*.39,depthWrite:false})
 let m=mesh(scene,g,mat,0,0,0);m.frustumCulled=false
 layers.push([m,j*tau/9])
 }
 for(let i=0;i<4;i++){
 let m=mesh(scene,new T.RingGeometry(.959,1,44),new T.MeshBasicMaterial({color:0xfafffb,transparent:true}),end.x,.153,end.z)
 m.rotation.x=-PI/2;rings.push([m,i,size])
 }
 const foam=[]
 for(let i=0;i<36;i++){
 let a=r()*tau,d=r()*.46*size
 let p=mesh(scene,rock,0xe6fff7,end.x+d*cos(a),.197,end.z+d*sin(a),(.044+r()*.148)*size)
 foam.push([p,a,r()])
 }
 falls.push({start,end,layers,foam,size})
}
function animateFalls(t){
 for(let [m,i,s] of rings){let a=(t*.59+i/4)%1;m.scale.setScalar((.25+a*1.31)*s);m.material.opacity=.91*(1-a)}
 for(let {start,end,layers,foam,size} of falls){
 for(let [m,a] of layers){
 let p=m.geometry.attributes.position
 for(let j=0;j<=24;j++){
 let f=j/24,u=f*1.31-t*1.71
 let R=(.07+.17*f+.045*sin(24*u+a))*size
 let x=start.x+(end.x-start.x)*f+cos(a)*R,y=start.y+(end.y-start.y)*(.2*f+.8*f*f),z=start.z+(end.z-start.z)*f+sin(a)*R
 let w=(.022+.049*(.5+.5*sin(32*u+a)))*size
 p.setXYZ(2*j,x-w,y,z-w*.52);p.setXYZ(2*j+1,x+w,y,z+w*.52)
 }
 p.needsUpdate=true
 }
 for(let [p,a,q] of foam){
 if(q<.56){let u=(t*(1.5+q)+a)%1
 p.position.set(end.x+cos(a)*u*.83*size,.134+u*(1-u)*size*(1.75+q),end.z+sin(a)*u*.91*size)
 p.scale.setScalar(.068*size*(1-u))
 }else p.position.y=.182+.079*sin(13*t+a)
 }
 }
 for(let [m,i] of glints)m.scale.x=.019+.146*(.5+.5*sin(t*2.5+i*113))
}
function basin(x,z,a,b){
 for(let j=0;j<20;j++){
 const t=j*2.4
 if(sin(12*t)>.81)brush(x+cos(t)*a,.51,z+sin(t)*b,1.02,1.24,7,.96)
 }
 // Rings of aqua pigment give shallows a transparent edge in both renderers.
 const pool=mesh(scene,new T.SphereGeometry(1,52,12),water,x,.028,z,a,.081,b)
 for(let i=0;i<6;i++){
 const r0=.61+.064*i
 put(surface(flat,10),[0x2d9e9c,0x43b8ab,0x56c2a8,0x74c9aa,0x99d6a9,0xabd79f][i],x,.113-i*.0075,z,a*r0,b*r0,1,0,0,-PI/2)
 }
 for(let j=0;j<30;j++){
 let t=j*2.4,f=.65+.21*sin(j*29)
 put(flat,0x9eecce,x+a*cos(t)*f,.119,z+b*sin(t)*f,.117+.077*cos(j),.019,1,0,0,-PI/2)
 }
 pool.receiveShadow=true
 for(let j=0;j<58;j++){
 let t=j/58*tau,u=x+cos(t)*a,v=z+sin(t)*b,s=.12+r()*.33
 put(leaf,pick(stones),u,.027,v,s,s*.69,s*.82,rnd(),t)
 if(j%3===0)tuft(u,.12,v,s*.94)
 if(j%14===0)flowers(u,.08,v,7,.69)
 }
 for(let i=0;i<14;i++){
 let t=r()*tau,d=.59+r()*.28,u=x+a*d*cos(t),v=z+b*d*sin(t)
 cyl(0x679f47,u,.122,v,.19,.02,.19)
 if(i%3===0)for(let j=0;j<6;j++)bush(0xffc9de,u+.07*cos(j),.188,v+.07*sin(j),.062,.1,.062)
 }
 for(let i=0;i<48;i++){
 let t=r()*tau,d=Math.sqrt(r())*.94
 glints.push([mesh(scene,pole,new T.MeshBasicMaterial({color:0xbbfff7}),x+a*d*cos(t),.12,z+b*d*sin(t),.1,.008,.016),i])
 }
}
basin(X,Z,4.05,2.69)
const source=at(-.39,-1.193,3.797)
cascade(source,new V(source.x-.14,.12,source.z+.645),1.07)
cascade(at(-.455,-1.19,3.76),new V(source.x-.28,.12,source.z+.693),.51)

// Timber tea house, shingled roof, awning and garden.
const hx=17,hz=-6.5,front=-4.44
box(0xffe1a1,hx,1.56,hz,4.8,3.1,4)
box(trim,hx,.24,hz,4.94,.46,4.14)
for(let i=-1;i<=1;i+=2){
 for(let j of [-2.32,-.76,.76,2.32])box(wood,hx+j,1.6,hz+i*2,.15,3.2,.2)
 for(let j of [-1,0,1])box(wood,hx+i*2.4,1.64,hz+j,.16,3.17,.16)
 {
 let x=hx+i*1.56,y=1.6,z=front
 box(wood,x,y,z,1.23,1.34,.18)
 box(0x496f68,x,y,z+.1,1.02,1.13,.09)
 mesh(scene,cube,lamps,x,y,z+.15,.87,1,.03)
 box(trim,x,y,z+.184,.079,1.12,.053)
 box(trim,x,y+.09,z+.19,1,.063,.046)
 box(wood,x,.92,z+.26,1.32,.3,.43)
 flowers(x,1.1,z+.25,18,.84)

 }
}
for(let i of [.53,2.65,3.08])box(wood,hx,i,hz,4.95,.15,4.23)
box(trim,hx,1.03,front,1.34,2.04,.25)
ell(trim,hx,2.02,front,.67,.58,.122)
box(0x347975,hx,1.04,front+.14,1.09,1.95,.09)
ell(0x347975,hx,1.95,front+.14,.55,.51,.045)
ell(gold,hx+.37,1,front+.26,.085,.085,.08)
mesh(scene,pole,lamps,hx,1.79,front+.205,.29,.031,.29).rotation.x=PI/2
for(let j=0;j<3;j++)box(wood,hx,.05+j*.085,front+.69-j*.29,1.74,.12,.35)
for(let i=0;i<24;i++)box(0xffdd99,hx,3.12+i*.087,hz,4.8*(1-i/24),.092,4)
const tiles=[0xb94029,0xcf5130,0xe56938,0xc34525,0xe46337]
for(let side of [-1,1]){
 box(trim,hx+1.51*side,3.992,hz,3.94,.23,5.36,-side*.685)
 for(let j=0;j<10;j++)for(let i=0;i<15;i++){
 let x=hx+side*(2.926-j*.3),z=hz+(i-7)*.36
 shingle(pick(tiles),x,3.025+j*.244,z,.55,.134,.368,-side*.685)
 }
 box(wood,hx+1.51*side,3.992,hz+2.7,4.11,.2,.19,-side*.685)
 for(let i=0;i<9;i++)ivy(hx+side*(2.18+r()*.84),3.12+r()*.46,hz+2.82,2+r()*7)
}
cyl(0x873323,hx,5.381,hz,.155,5.66,.155,0,0,PI/2)
box(wood,hx,4.03,-4.35,.16,2.27,.18)
for(let [s,c,z] of [[.68,wood,-4.16],[.53,0x42655e,-4.04],[.4,lamps,-3.97]])mesh(scene,pole,c,hx,3.77,z,s,.155,s).rotation.x=PI/2
box(wood,hx,3.77,-3.87,.08,.86,.08);box(wood,hx,3.77,-3.87,.86,.08,.08)
for(let j=0;j<11;j++){
 let x=hx+(j-5)*.436,c=j%2?0xfff4cb:0x47958c
 box(c,x,2.62,front+.5,.442,.086,1.16,0,0,.31)
 ell(c,x,2.414,front+1.037,.222,.185,.059)
}
for(let i of [-1,1])cyl(wood,hx+i*2.32,1.26,front+1,.061,2.48,.061)
for(let j=0;j<9;j++)box(j%2?0xbb805d:0x9e6241,18.28,4.04+j*.226,-7.22,.64,.22,.66)
box(trim,18.28,6.01,-7.22,.84,.22,.85)
let smoke=Array.from({length:8},()=>mesh(scene,leaf,new T.MeshBasicMaterial({color:0xfff9e8,transparent:true,depthWrite:false}),18.28,6,-7.22))
for(let x of [14.38,19.55]){
 shrub(x,0,-4.32,.96);flowers(x,.65,-3.82,14,1.08)
}
function fence(x,z,n,angle){
 let dx=cos(angle),dz=sin(angle)
 for(let i=0;i<=n;i++){
 let u=x+i*dx,v=z+i*dz
 box(wood,u,.495,v,.156,1+r()*.13,.156,0,-angle);block(u,v,.24);blocks.at(-1).top=1.04
 if(i<n)for(let y of [.39,.78])box(0xb97a46,u+dx*.5,y,v+dz*.5,1.028,.129,.09,0,-angle)
 tuft(u,0,v,.27)
 }
}
fence(4.1,-2.91,6,.065);fence(-12.9,1,4,-.1);fence(-5.8,11.32,4,.02);fence(16.6,10.37,4,-.48)
function lantern(x,z){
 ;(scene.userData.wicks??=[]).push(new V(x,2.07,z))
 cyl(trim,x,1,z,.089,2,.089);block(x,z,.18)
 box(trim,x,1.79,z,.67,.1,.67)
 mesh(scene,cube,lamps,x,2.07,z,.45,.54,.45)
 for(let i of [-1,1])for(let j of [-1,1])box(wood,x+.23*i,2.07,z+.23*j,.042,.59,.042)
 put(new T.ConeGeometry(.56,.4,4),0x375952,x,2.531,z,1,1,1,0,PI/4)
 ell(gold,x,2.755,z,.079,.112,.079)
 shade(x,z,.61)
}
for(let p of [[3.56,4.66],[-8.11,5.6],[-16.91,5.6],[4.16,-2.68],[12.56,-3.66],[-1.73,11.47],[1.73,15.69],[-10.03,11.31],[12.3,11.45],[15.7,15.64],[-15.74,15.66],[17.23,6.82],[18.98,-3.61],[-11.69,19.72],[-14.09,-4.47]])lantern(...p)
for(let i of [-1,1]){
 let x=-15.27+i*1.12;cyl(wood,x,1.38,5.28,.143,2.76,.143);block(x,5.28,.19)
 ivy(x,2.87,5.48,10)
}
box(trim,-15.27,2.88,5.28,3.35,.26,.51)
box(0x36705a,-15.27,3.05,5.28,3.69,.134,.68)
cyl(trim,-15.27,2.605,5.28,.043,.41,.043);ell(gold,-15.27,2.15,5.28,.46,.53,.46);cyl(0xda8634,-15.27,1.82,5.28,.53,.21,.53)
const clapper=mesh(scene,ball,0xab5a2b,-15.27,1.66,5.28,.15)
block(-15.27,5.28,1.06,.19)
// Market row. Hand-built letters and awnings stay legible without bitmap signs.
const glyphs={S:'111100111001111',H:'101101111101101',O:'111101101101111',P:'111101111100100',B:'110101110101110',A:'010101111101101',K:'101110100110101',E:'111100110100111',T:'111010010010010',R:'110101110110101',Y:'101101010010010',I:'111010010010111',N:'101111111111101',L:'100100100100111'}
function sign(text,x,y,z,w){
 let unit=w/(text.length*4+1)
 box(0x805234,x,y,z,w+.22,unit*7,.15)
 box(0xa46b43,x,y,z+.077,w+.054,unit*6.41,.05)
 for(let l=0;l<text.length;l++)for(let i=0;i<15;i++)if(glyphs[text[l]][i]==='1')box(0xffefc5,x+((l-(text.length-1)*.5)*4+i%3-1)*unit,y+(2-Math.floor(i/3))*unit,z+.141,unit*1.04,unit*1.04,.086)
}
// Swept gables, painted shingles and recessed rosette windows
const jadeTiles=[0x256363,0x317e78,0x459589,0x28736f,0x368882]
const plumTiles=[0x654161,0x735276,0x966182,0x7d516d,0x85566d]
const oceanTiles=[0x304865,0x3c6280,0x507995,0x426e87,0x39617b]
const saffronTiles=[0x9c4327,0xc96132,0xe58142,0xd16d38,0xc75025]
function rosette(x,y,z,s){
 for(let [i,c] of [trim,0xe8ad58,0x435968,lamps].entries()){
  let size=s*[1,.88,.77,.66][i]
  if(c===lamps)mesh(scene,pole,c,x,y,z+i*.052,size,.065,size).rotation.x=PI/2
  else cyl(c,x,y,z+i*.052,size,.097,size,0,0,PI/2)
 }
 for(let n=0;n<3;n++)box(trim,x,y,z+.205,.061,1.44*s,.066,n*PI/3)
 ell(gold,x,y,z+.26,.092,.092,.06)
}
function gable(x,z,y,peak,colors){
 const front=z+1.8,roofY=t=>y+peak*(.72*(1-t)**2+.28*(1-t))
 for(let i=0;i<18;i++){
  let u=i/18,a=roofY(u),b=roofY(u+1/18)
  box(0xffdfa6,x,(a+b)/2,z,max(.11,4.72*(u+.036)),a-b+.019,3.56)
 }
 for(let side of [-1,1]){
  for(let j=0;j<9;j++){
   let u=j/9,v=(j+1)/9,dx=(v-u)*2.46,dy=roofY(v)-roofY(u),w=hypot(dx,dy),theta=side*Math.atan2(dy,dx)
   let X=x+side*2.46*(u+v)/2,Y=(roofY(u)+roofY(v))/2
   box(trim,X,Y,z,w+.093,.162,4.52,theta)
   for(let i=0;i<11;i++){
    const col=colors[1+((i*23+j*17+(i*j)%7)%4)]
    shingle(col,X,Y+.108,z+(i-5)*.413,w+.083,.135,.422,theta)
   }
   for(let s of [-1,1]){
    box(wood,X,Y,z+2.29*s,w+.088,.218,.154,theta)
    box(0xe5a056,X,Y+.038,z+2.38*s,w+.047,.047,.048,theta)
   }
  }
  for(let s of [-1,1]){
   const Z=z+s*1.81
   beam(wood,[x+side*1.76,y-.055,Z],[x+side*.37,y+peak*.54,Z],.135,cube)
   box(trim,x+side*1.88,y*.5,Z,.19,y,.153)
   beam(wood,[x+side*1.88,y-.77,Z],[x+side*2.43,y-.062,z+s*2.15],.149,cube)
  }
  box(colors[0],x+side*2.45,y+.03,z,.15,.186,4.68)
  box(wood,x+side*2.027,1.5,z,.128,3.01,.18)
  // Diamond panes and exposed timber on the lane behind the shop.
  const rear=z-1.83,wx=x+side*1.02
  beam(wood,[x+side*.14,.34,rear],[x+side*1.94,2.68,rear],.135,cube)
  box(wood,wx,1.61,rear-.095,1.12,1.26,.164)
  box(0xffca69,wx,1.61,rear-.192,.91,1.064,.076)
  for(let a of [-1,1])box(trim,wx,1.61,rear-.24,.069,1.29,.072,.69*a)
  box(wood,wx,.94,rear-.21,1.3,.128,.386)
  if(side>0)box(wood,x,1.46,rear,.156,2.86,.137)
  for(let dz of [-.84,.59]){
   box(wood,x+side*2.178,.96,z+dz,.292,.147,1.22)
   box(trim,x+side*2.172,1.59,z+dz,.098,1.14,.063)
  }
  if(side>0)for(let Y of [.257,2.79])box(trim,x,Y,z,4.18,.185,3.74)
 }
 box(wood,x,y+peak*.487,z, .14,peak,3.71)
 cyl(colors[0],x,y+peak+.113,z,.14,4.88,.14,0,0,PI/2)
 for(let s of [-1,1]){
  const Z=z+s*2.32
  cyl(trim,x,y+peak+.33,Z,.066,.62,.066)
  ell(gold,x,y+peak+.67,Z,.121,.178,.121)
  box(wood,x,y-.07,z+s*1.83,4.66,.18,.19)
 }
 rosette(x,y+.96,front+.084,.531)
 const cx=x+1.17,cz=z-.86
 for(let i=0;i<7;i++)box(i%2?0xc16c45:0xb85439,cx,y+.94+i*.25,cz,.541,.255,.522)
 box(trim,cx,y+2.64,cz,.661,.198,.661)
 cyl(0x8e4632,cx,y+2.91,cz,.197,.36,.197)
}
function spire(x,z,y,r,h,colors){
 for(let i=0;i<7;i++){
  const a=i/7,b=(i+1)/7,base=r*(1-a)**1.68,cap=r*(1-b)**1.68
  put(surface(new T.CylinderGeometry(cap,base+.035,(b-a)*h+.04,24),6),colors[1+i%4],x,y+(a+b)*h/2,z,1,1,1)
 }
 cyl(colors[0],x,y,z,r+.025,.129,r+.025)
 cyl(gold,x,y+h+.16,z,.039,.65,.039)
 ell(gold,x,y+h+.48,z,.121,.17,.121)
}
function stall(x,z,accent,word){
 const y=z+1.83
 shade(x,z,3.82,3.6)
 if(word==='SHOP'||word==='BAKERY'){
 put(word==='SHOP'?art.Shop:art.Bakery,0xffffff,x,0,z,1,1,1)
 if(word==='BAKERY')return
 // Moss Market is a salvaged garden terrace.
 const saved=seed
 box(0x375149,x,2.898,z,4.52,.23,3.88)
 put(mossBlock,0xb7d560,x,3.118,z,4.51,.262,3.96)
 for(let sign of [-1,1]){
 put(mossBlock,0x9abd51,x+sign*2,3.38,z,.439,.51,3.98)
 put(mossBlock,0xa7cc4a,x,3.38,z+sign*1.72,4.26,.49,.487)
 for(let j=0;j<6;j++){
 const u=x-1.93+.77*j,p=z+sign*1.89
 brush(u,3.566,p,1.11,.62,1,.89)
 if(j<2||j>3)ivy(u,3.61,p,4+5*r())
 brush(x+2.07*sign,3.62,z-1.52+j*.57,.78,.56,1,1)
 }
 }
 for(let i=0;i<4;i++){
 box(0x51432b,x-1.29+i*.83,3.27,z,.69,.13,2.78)
 for(let j=0;j<4;j++)brush(x-1.29+i*.83,3.52,z-1.09+j*.67,.85,.7,2,.87)
 }
 seed=saved
 return
 }
 box(0xe4cc91,x,1.446,z,4.08,2.89,3.55)
 box(0x484e43,x,1.33,y,3.76,2.36,.138)
 for(let dx of [-1.94,1.94]){
 box(wood,x+dx,1.41,y,.19,2.82,.19)
 for(let j of [-.84,.59]){
 box(trim,x+dx*1.059,1.59,z+j,.11,1.18,1.04)
 mesh(scene,cube,lamps,x+dx*1.096,1.59,z+j,.07,1,.84)
 box(trim,x+dx*1.12,1.59,z+j,.08,.064,.91)
 }
 }
 for(let j=0;j<5;j++){
 box(0xae6943,x,.166+j*.142,y+.33,3.66,.121,.4)
 box(wood,x,.87+j*.35,y-.006,3.72,.069,.34)
 }
 for(let i=0;i<10;i++){
 let u=x+(i-4.5)*.419,c=i%2?accent:0xfff3cd
 box(c,u,2.36,y+.52,.421,.079,1.22,0,0,.34)
 ell(c,u,2.088,y+1.07,.213,.194,.076)
 for(let j=0;j<3;j++){
 const v=y+.31,h=.88+j*.35
 cyl(pick([0xef9850,0xaec484,0xf8d988,0xd88052]),u,h,v,.12,.237,.12)
 cyl(trim,u,h+.139,v,.092,.054,.092)
 }
 }
 for(let j=0;j<4;j++){
 let u=x+(j-1.5)*.878
 box(0xb68153,u,.83,y+.516,.85,.234,.74)
 for(let k=0;k<8;k++)bush([0xef653f,0xffcb48,0xb8d442,0xeb9561][j],u+rnd(.68),1.01+rnd(.11),y+.54+rnd(.37),.145,.143,.143)
 }
 const [roof,peak]={POST:[plumTiles,2.84],INN:[oceanTiles,3.59]}[word]
 gable(x,z,2.91,peak,roof)
 for(let side of [-1,1]){
  box(wood,x+side*1.32,3.1,y+.29,.12,.71,.16)
  ell(gold,x+side*1.36,2.96,y+.756,.061,.061,.05)
 }
 sign(word,x,3.03,y+.54,2.85)
 if(word==='INN'){
  cyl(0xffe4b6,x+1.48,2.52,z-.99,.939,5.04,.939)
  cyl(trim,x+1.48,4.99,z-.99,1.03,.18,1.03)
  spire(x+1.48,z-.99,5.13,1.42,2.78,roof)
  rosette(x+1.54,4.23,z,.377)
 }
}
stall(7.45,2.35,0x548fa1,'SHOP')
stall(13.1,4.4,0xd26341,'BAKERY')
stall(-8,18.2,0x5e9478,'POST')
stall(20,.72,0xd88945,'INN')
// Flight of weathered steps to the garden.
for(let i=0;i<13;i++){
 const v=4.76-i*.342,h=(i+1)*.247
 box(0x544334,4.621,h/2,v,1.514,h,.344)
 box(i%3?0xa66e49:0x895544,4.621,h,v,1.49,.114,.37)
 box(0xd49968,4.621,h+.043,v+.172,1.43,.045,.039)
 for(let side of [-1,1]){
 put(mossBlock,0x93b749,4.621+side*.809,h+.08,v,.153,.33,.37)
 if(i%2)brush(4.621+side*.823,h+.31,v,.454,.379,1,.89)
 }
}
for(let i=0;i<4;i++){
 let x=4.64+i*.28
 brush(x,3.45,.503,.76,.58,1,1.04)
}
function barrel(x,z){
 cyl(0xad7041,x,.468,z,.429,.933,.429)
 for(let h of [.13,.74,.93])cyl(0x624332,x,h,z,.438,.062,.438)
 cyl(0xc89758,x,.969,z,.386,.021,.386);block(x,z,.31);blocks.at(-1).top=.98
}
for(let p of [[5.12,5.25],[9.8,4.42],[10.97,6.71],[14.96,6.88],[-5.62,19.74],[20.72,3.74]])barrel(...p)
// The violet observatory and its brass telescope
const tx=-10.88,tz=3.3
shade(tx,tz,3.16,2.81)
cyl(0x8d8168,tx,.29,tz,2.16,.58,2)
cyl(0xffe0a1,tx,2.02,tz,1.98,3.23,1.86)
cyl(wood,tx,3.63,tz,2.11,.27,2)
cyl(0xf5be83,tx,4.21,tz,1.43,1.32,1.43)
for(let i=0;i<10;i++){
 const a=i*tau/10
 cyl(wood,tx+sin(a)*2,2,tz+cos(a)*1.88,.093,3.22,.093)
 if(!i)continue
 let x=tx+sin(a)*1.93,z=tz+cos(a)*1.83
 for(let [r,c] of [[0,trim],[.07,0xffc05b]]){
  const w=r?.46:.68
  box(c,x+sin(a)*r,1.98,z+cos(a)*r,w,1.11,.155,0,a)
  ell(c,x+sin(a)*r,2.51,z+cos(a)*r,w*.5,w*.48,.097,0,a)
 }
 box(trim,x+sin(a)*.162,2.13,z+cos(a)*.162,.07,1.24,.075,0,a)
 box(wood,x+sin(a)*.15,1.42,z+cos(a)*.15,.81,.144,.32,0,a)
}
put(new T.CylinderGeometry(1.37,2.52,.87,20),plumTiles[2],tx,4.05,tz,1,1,1)
cyl(plumTiles[0],tx,3.66,tz,2.52,.166,2.52)
cyl(0xf4b561,tx,3.78,tz,2.41,.067,2.41)
spire(tx,tz,4.83,1.84,3.24,plumTiles)
for(let [i,c] of [wood,0xe7a755,0x337472].entries()){
 let w=.78-i*.106
 box(c,tx,1.17,tz+1.91+.074*i,w*2,1.96,.203)
 ell(c,tx,2.12,tz+1.91+.074*i,w,w,.108)
}
rosette(tx,2.05,tz+2.17,.377)
ell(gold,tx+.34,1.04,tz+2.24,.08,.087,.08)
for(let j=0;j<2;j++)box(0xb29271,tx,.067+.143*j,tz+2.36-.25*j,1.86-j*.233,.171,.57)
beam(wood,[tx+.98,4.58,tz+.21],[tx+2.3,5.36,tz+.14],.184)
beam(gold,[tx+1.96,5.16,tz+.16],[tx+2.54,5.51,tz+.12],.24)
beam(0x244552,[tx+2.54,5.51,tz+.12],[tx+2.57,5.53,tz+.12],.208)
// A wood-framed trader's wagon with a curved striped canvas hood
wall(-6.96,9,.84,1.55);blocks.at(-1).top=2.4
for(const [x,z,h] of crates){
 blocks.push({x,z,a:.68,b:.76,rect:true,top:h})
 shade(x,z,1.04,1.06)
 box(0x815139,x,h/2,z,1.13,h-.03,1.14)
 for(const s of [-1,1]){
  for(let j=0;j<5;j++){
   box(0xc88e53,x+.21*(j-2),h-.023,z,.196,.05,1.09)
   box(0xb77a42,x+.21*(j-2),h/2,z+.57*s,.196,h-.13,.025)
  }
  for(const y of [.074,h-.074])box(0xe5b06a,x,y,z+.592*s,1.16,.132,.061)
  beam(wood,[x-.51,.11,z+.63*s],[x+.51,h-.11,z+.63*s],.085)
 }
}
shade(-6.96,9,1.61,2.55)
const wx=-6.96
box(trim,wx,.727,9,1.76,.24,3.16)
for(let s of [-1,1]){
 for(let j=0;j<3;j++)box(j%2?0xa3643b:0xc2894e,wx+s*.819,.91+j*.183,9,.14,.161,3.15)
 for(let i of [-1,1]){
  let x=wx+s*.95,z=9+i*1.04
  put(new T.TorusGeometry(.565,.075,5,20),trim,x,.631,z,1,1,1,0,PI/2)
  for(let j=0;j<5;j++)box(wood,x,.631,z,.09,.082,1.12,0,0,j*.628)
  cyl(gold,x,.631,z,.145,.29,.145,PI/2)
 }
}
for(let i=0;i<9;i++){
 let z=9+(i-4)*.337
 put(new T.CylinderGeometry(1,1,.34,18,1,true,0,PI),i%2?0xf6cb81:0xffedbf,wx,1.35,z,.951,1,1.1,0,0,PI/2)
}
for(let z of [7.5,10.5])put(new T.TorusGeometry(.949,.074,6,20,PI),wood,wx,1.35,z,1,1.16,1)
for(let j=0;j<3;j++)box(0xad6541,wx,.91+j*.183,10.5,1.7,.155,.134)
// The cat has a second spring in the western grove.
basin(-17,-4.29,2.49,1.75)
ell(0x78b9a9,-17,1.91,-7.48,2.62,2.29,2.18)
for(let s of [-1,1]){
 put(cone,0x659e8b,-17+s*1.74,3.75,-7.49,.97,2.55,1.09,-s*.32)
 put(cone,0x386960,-17+s*1.74,3.75,-6.94,.69,1.78,.64,-s*.32)
 curve([[-17+s*.46,2.43,-5.39],[-17+s*.91,2.16,-5.416],[-17+s*1.51,2.47,-5.776]],.076,ink,false)
 ell(0xb6d4b2,-17+s*.38,1.67,-5.49,.69,.45,.338)
 ell(jade,-17+s*1.97,.57,-5.99,.83,.84,.87)
}
ell(ink,-17,1.93,-5.12,.253,.17,.129)
for(let j=0;j<9;j++)shrub(-17+rnd(2.35),3.92,-7.44+rnd(1.78),.49)
cascade(new V(-17,1.48,-5.2),new V(-17,.12,-4.46),.94)
// Three boardwalks cross the mill stream.
put(surface(cube,10),0x47c6b8,0,.029,13.55,56,.048,3.82)
for(let s of [-1,1]){
 mesh(scene,pole,water,s*27.21,.033,13.55,3.25,.062,2.97)
 for(let j=0;j<19;j++){
  const t=-1.96+j*.215
  put(stone,stones[j%4],s*(27.21+3.26*cos(t)),.16+.18*sin(6*t),13.55+3.03*sin(t),.62,.42+.24*cos(5*t),.62)
 }
}
for(let i=0;i<122;i++){
 let x=rnd(51),z=13.55+rnd(3.61)
 glints.push([mesh(scene,cube,new T.MeshBasicMaterial({color:0xa1f2de}),x,.063,z,.15,.017,.031),i])
 if(bridges.some(b=>abs(x-b)<1.69))continue
 let v=13.55+pick([-1,1])*1.9
 bush(pick(stones),x,.036,v,.503,.122+r()*.19,.35)
 if(i%2)tuft(x,.12,v,.41)
}
for(let x of bridges){
 for(let j=0;j<17;j++)box(pick([0xc4915e,0x9c6845,0xb4835c]),x,.068,11.31+j*.28,3.21,.097,.266)
 for(let s of [-1,1]){
 for(let j=0;j<4;j++)cyl(wood,x+s*1.51,.567,11.37+j*1.45,.106,1.15,.106)
 for(let y of [.49,1.028])box(wood,x+s*1.51,y,13.55,.127,.122,4.55)
 }
}
const sails=group(scene,7,4.54,20.83)
put(new T.CylinderGeometry(1.42,2.18,6.1,16),0xfce2b0,7,3.05,18.55,1,1,1)
put(cone,0xa4462a,7,7.22,18.55,2.06,2.96,2.06)
cyl(trim,7,6.08,18.55,2.01,.19,2.01)
cyl(wood,7,3.69,18.55,1.801,.13,1.801)
cyl(0x958364,7,.263,18.55,2.22,.488,2.22)
for(let i=0;i<10;i++){
 const a=(i+.5)*tau/10
 beam(wood,[7+sin(a)*2.11,.49,18.55+cos(a)*2.11],[7+sin(a)*1.44,6.055,18.55+cos(a)*1.44],.119,cube)
}
for(let s of [-1,1]){
 box(trim,7+1.34*s,2.47,20.04,.738,1.15,.185,0,.72*s)
 box(0xffca6c,7+1.43*s,2.47,20.13,.494,.94,.088,0,.72*s)
}
box(trim,7,1.08,20.56,1.44,2.24,.202)
ell(trim,7,2.18,20.56,.72,.62,.12)
box(wood,7,1.06,20.71,1.18,2.11,.159)
ell(wood,7,2.12,20.71,.59,.568,.082)
rosette(7,2.02,20.8,.388)
for(let i=0;i<4;i++){
 let arm=group(sails);arm.rotation.z=i*PI/2
 mesh(arm,cube,wood,0,1.83,.04,.122,3.66,.16)
 mesh(arm,cube,0xffefbc,.41,2.38,.02,.74,2.42,.082)
 for(let j=0;j<6;j++)mesh(arm,cube,wood,.4,1.2+j*.47,.085,.839,.053,.086)
}
mesh(sails,ball,wood,0,0,.2,.32)
for(let j=0;j<54;j++){
 let x=7+rnd(9),z=17.72+rnd(4.82)
 if(abs(x-7)<2.46)continue
 for(let i=0;i<4;i++)bush(pick([0x9c86d7,0xb8a0ed,0x8069bb]),x+rnd(.73),.267,z+rnd(.64),.091,.281,.12,rnd(.52))
}

// Nearby grass is drawn in small patches, with roots fixed in place.
const patches=[]
const grassMat=[0x93bb36,0x649d34,0xb3cc39].map(c=>new T.MeshLambertMaterial({color:c,side:T.DoubleSide}))
for(let i=-5;i<=5;i++)for(let j=-4;j<=4;j++){
 let x=i*5,z=j*5,v=[],ids=[],tips=[]
 for(let n=0;n<31;n++){
 let u=rnd(5),a=rnd(5)
 if(road(x+u,z+a)<1.08||hits(x+u,z+a)||abs(z+a-13.55)<2.03)continue
 for(let b=0;b<6;b++){
 let px=u+rnd(.52),pz=a+rnd(.45),h=.115+r()*.257,t=r()*tau,k=v.length/3,w=.04+r()*.03
 v.push(px-w*cos(t),0,pz-w*sin(t),px+w*cos(t),0,pz+w*sin(t),px+rnd(.38),h,pz+rnd(.18))
 ids.push(k,k+1,k+2,k+1,k,k+2);tips.push([k+2,v.at(-3),h])
 }
 }
 if(!tips.length)continue
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ids)
 g.setAttribute('normal',new T.Float32BufferAttribute(v.map((_,i)=>i%3===1?1:0),3))
 let p=mesh(scene,g,pick(grassMat).clone(),x,0,z);p.material.transparent=true
 patches.push({p,tips,x,z})
}
function breeze(t){
 for(let {p,x,z,tips} of patches){
 p.material.opacity=1-T.MathUtils.smoothstep(hypot(x-pos.x,z-pos.z),gpu?13:7,gpu?21:12);p.visible=p.material.opacity>.005
 if(!p.visible)continue
 const attr=p.geometry.attributes.position
 let w=.39*sin(t*2.5+x*.8+z*.37)+.17*sin(t*4+x-z)
 for(let j=0;j<tips.length;j++){
 let [k,u,h]=tips[j]
 attr.setX(k,u+h*(w+.28*sin(t*2.9+u+z*.37+x*.8)))
 }
 attr.needsUpdate=true
 }
}
// Tiny woodland visitors
const buddies=[]
for(let [x,z,s] of [[-5.5,-1.63,.91],[-6.93,-1.52,.68],[-4.91,.44,.58],[9.33,8.12,.76],[16,-2,.71],[-12,7.18,.72],[-4,19.62,.83]]){
 const b=group(scene,x,.041,z);b.scale.setScalar(s)
 const body=group(b);mesh(body,ball,0xffa575,0,.479,0,.53,.387,.39)
 const hood=new T.LatheGeometry([[.651,.598],[.703,.669],[.552,.814],[.401,1.289],[.264,1.589],[.103,1.71],[.011,1.68]].map(p=>new T.Vector2(...p)),18)
 mesh(body,hood,0x587e3a,0,0,0).rotation.z=.082
 for(let side of [-1,1]){
  mesh(body,ball,0x82a83e,side*.114-.155,1.727,0,.184,.084,.063).rotation.z=side*.478
  mesh(body,ball,0xfff2dc,side*.178-.009,.461,.411,.019,.024,.014)
  mesh(body,ball,0xea7a5e,side*.294,.381,.326,.078,.036,.033)
 }
 mesh(body,ball,0x85a339,0,.63,0,.666,.145,.647)
 mesh(body,ball,0xf3e9ab,.125,1.24,.337,.072)
 for(let i of [-1,1]){
 mesh(body,ball,0x292738,i*.176,.428,.375,.038,.075,.035)
 mesh(body,ball,0xe48050,i*.492,.229,.12,.167,.245,.14).rotation.z=i*.54
 mesh(body,ball,0xf3e9ab,i*.344,.91,.265,.074)
 }
 let sh=mesh(b,flat,new T.MeshBasicMaterial({color:0x2e421c,opacity:.26,transparent:true}),0,0,0,.54,.401,1);sh.rotation.x=-PI/2
 buddies.push([b,body,x,z])
}
// Leave broad strips of meadow on either side of each path
for(let i=0;i<segments.length;i+=17){
 const p=segments[i],x=p.x+cos(3.58*i)*1.71,z=p.z+sin(3.58*i)*1.71
 if(!hits(x,z)&&road(x,z)>1.15&&abs(z-13.55)>2.31)brush(x,.204,z,1.014,.608,i%3===0?5:4,1.03)
}
// Small copperleaf runners follow the rim instead of filling the plaza with shrubs.
for(let a of [-1.38,-.98,-.216,.137,.69,1.15,1.47]){
 const base=at(4.5*sin(a),4.5*cos(a),1.36+.89*cos(a))
 const count=8+Math.floor(5*cos(6*a))
 const points=[]
 for(let j=0;j<count;j++){
  const side=j%2?-1:1,u=j/Math.max(1,count-1)
  const x=base.x+.169*sin(4*u+8*a),y=base.y-.129*j,z=base.z+.117*sin(u*3)
  points.push([x,y,z])
  const size=(.145+.031*cos(j+3*a))*(1-.36*u)
  ell([0x93b634,0xabc944,0xd9d951,0x679942][j%4],x+.089*side,y+.011,z,size,.82*size,.056,side*.59)
  if(j%4===1)ell(0xffdf61,x-.062*side,y+.041,z+.053,.063,.069,.065)
 }
 curve(points,.023,0x60733d,false,count)
}
// Clusters of sunlit leaves at the hairline and where the robe meets the earth.
for(let j=0;j<9;j++){
 const t=j/8,p=at(3.18-.23*t,1.39+t*1.12,1.83+.275*t)
 brush(p.x,p.y+.04,p.z,.91,.81,j%3?1:4,1.12)
}
for(let i=0;i<25;i++){
 let p=at(4.35*sin(i*.145-1.74),4.35*cos(i*.145-1.74),1.78)
 if(i%5<2)brush(p.x,p.y,p.z,.862,1.32,i%2?3:1,.99)
}
// Overgrown remnants beyond the spring frame the old road.
{
 for(const [x,z,w,h] of [[-18,-17,6.4,11.8],[-10.7,-20.3,5.28,7.9],[5,-22,8.8,15.4],[17.8,-21.5,6.2,12.2]]){
 put(masonry,0x739d95,x,h/2,z,w,h,3.9)
 wall(x,z,w/2,1.96)
 for(let j=0;j<5;j++){
 let v=1.93+j*2.69
 if(v>h-.48)break
 box(0xafc2a8,x,v-1.14,z,w+.222,.21,4.24)
 for(let n=-1;n<=1;n++){
 let u=x+n*w*.32
 box(0x4d6e70,u,v,z+1.99,w*.226,1.83,.14)
 box(0x304f58,u,v+.085,z+2.08,w*.184,1.59,.012)
 box(0x83a5a0,u,v,z+2.111,.074,1.7,.043)
 box(0x83a5a0,u,v+.32,z+2.111,w*.196,.077,.044)
 if((n+j)%3===0)brush(u,v,z+2.25,1.94,3.42,3,.91)
 }
 }
 put(mossBlock,0x9dbc46,x,h,z,w+.37,.482,4.15)
 for(let k=0;k<9;k++){
 let u=x+w*(k/8-.5)
 brush(u,h+.26,z+1.99,2.39,1.71,k%2,.97)
 brush(u,h-.96,z+2.44,1.77,3.8+1.44*sin(k),3,.86)
 }
 }
 for(let j=0;j<47;j++){
 let a=2.399*j,d=.27+.52*sin(j*3.84)**2
 let x=10.42+3.93*cos(a)*d,y=6.31+.52*(x-10)+1.28*sin(a)*d,z=-7.1-.67*(x-10)+.72*sin(a)
 if(j%5===0)brush(x,y-.48,z+.613,1.53,2.37,3,.79)
 brush(x,y,z,1.53,1.11,1,.93+.16*sin(a))
 }
 for(let j=0;j<18;j++){
 let u=5.37+.51*j,v=-3.27-.043*(u-8)**2
 brush(u,.424+.4*sin(j)**2,v,1.7,1.48,1,.865+.16*sin(j))
 }
 for(let j=0;j<25;j++){
 let a=j*2.4
 brush(-1.35+cos(a)*4.38,.28,-4.55+sin(a)*2.9,1.08,.84,j%6===0?6:j%4===0?5:4,.98)
 }
}
// Keep the center of the path clear, with pockets of wildflowers at its edge.
for(let j=0;j<segments.length;j+=8){
 const a=segments[j],x=a.x+cos(2.39*j)*1.88,z=a.z+sin(2.39*j)*1.88
 if(hits(x,z)||road(x,z)<1.32||abs(z-13.55)<2.29)continue
 const f=.72+.28*cos(j*33)
 brush(x,.25*f,z,1.31*f,.79*f,j%11===0?5:4,.93)
}
for(let j=0;j<36;j++){
 const x=sin(j*31)*25
 if(bridges.some(b=>abs(x-b)<2.06))continue
 brush(x,.44,13.55+(j%2?1:-1)*(1.96+.17*cos(j)),1.24,1.26,j%3?7:5,.96)
}
for(const [x,z] of [[-4.85,-7.16],[2.9,-4.43],[4.28,4.42],[-6.83,6.62],[-9.26,-.42],[11.7,-1.83],[-18,6.8]]){
 brush(x,.384,z,1.48,1.19,6,.95);brush(x-.596,.28,z+.19,.865,.814,5,.98)
 shade(x,z,1.08,.61)
}
// Split dense batches into cells for frustum culling.
for(let [g,all] of batches){
 const cells=new Map()
 for(const entry of all){
 const e=entry[0].elements
 const key=all.length>700?Math.floor(e[12]/12)*100+Math.floor(e[14]/12):0
 if(!cells.has(key))cells.set(key,[])
 cells.get(key).push(entry)
 }
 for(let list of cells.values()){
 const b=new T.InstancedMesh(g,finish(solid,g),list.length)
 list.forEach(([mat,c],i)=>{b.setMatrixAt(i,mat);b.setColorAt(i,color.set(c))})
 b.castShadow=b.receiveShadow=!g.userData.horizon;scene.add(b)
 }
}
batches.clear()
const party=makeParty(makeTraveler(scene,mesh,group,art,paints),company,joints,paints)
const {player,rig,pose,red,cream}=party
const terrainMaterial=new T.MeshLambertMaterial({vertexColors:true})
const stream=streamingLand(scene,terrainMaterial)
const updateLeaves=plant(scene,renderer,gpu,print,clumps,habitat)
const extraLeaves={wild:[],magic:[],isles:[]}
const foliageSource=name=>list=>{
 extraLeaves[name]=list
 updateLeaves.extend(extraLeaves.wild.concat(extraLeaves.magic,extraLeaves.isles))
}
const drawLotus=lotus(party.player,silk)
const towns=treetops(scene,canopy,v=>buildVillage(scene,v,solid,finish))
const countryside=surroundings(scene,solid,foliageSource('wild'),finish,art)
const residents=neighbors(scene,(x,z)=>deck?outerHit(x,z):hits(x,z))
const sights=wonders(scene,curios,foliageSource('magic'))
const aviation=createSky(scene,{...curios,...skyArt},foliageSource('isles'))
const adventure=progress()
const brambles=briars(scene,{...skyArt,...guardians,...vaults,...depths},Math.random,undefined,adventure)
const fauna=createFauna(scene,creatures)
let friend=null,outerDoor=null,foreignRoom='',journey='',nextLeg=null
let book=true,bookMix=1
const storyboard=$('#storybook')
function viewMode(){
 if(room||aviation.ride)return
 book=!book
 desiredPitch=book?.508:.222;desiredZoom=book?1.018:.835
 storyboard.setAttribute('aria-pressed',book)
 storyboard.title=book?'Switch to exploration camera (C)':'Switch to storybook camera (C)'
}
storyboard.onclick=viewMode
let desiredYaw=.242,desiredPitch=.508,desiredZoom=1.018
let airMix=0,treeMix=0
let yaw=.242,pitch=.508,zoom=1.018,focus=player.position.clone(),camDistance
function resize(){
 renderer.setPixelRatio(min(devicePixelRatio,1.7,2300/max(innerWidth,innerHeight)))
 renderer.setSize(innerWidth,innerHeight,false)
 camera.aspect=innerWidth/innerHeight
 camera.updateProjectionMatrix()
}
resize();window.addEventListener('resize',resize)
function locate(dt){
 if(room){
 camera.fov=40;camera.updateProjectionMatrix()
 camDistance=max(19,16/camera.aspect)
 const center=new V(focus.x*.24,1.49,focus.z*.24)
 camera.position.set(0,.555,.832).multiplyScalar(camDistance).add(center)
 camera.lookAt(center);camera.updateMatrixWorld()
 renderer.hero=heroView.copy(pos).applyMatrix4(camera.matrixWorldInverse)
 renderer.distance=camDistance;return
 }
 const ease=1-Math.exp(-11*dt)
 const flightView=motion.action?.kind==='swing'?.35:motion.glide?.65:aviation.ride&&!aviation.ride.landing?1:0
 airMix+=(flightView-airMix)*(1-Math.exp(-5*dt))
 if(abs(airMix-flightView)<.001)airMix=flightView
 bookMix+=((book?1:0)-bookMix)*(1-Math.exp(-6.8*dt))
 yaw+=(desiredYaw-yaw)*ease
 pitch+=(desiredPitch-pitch)*ease
 zoom+=(desiredZoom-zoom)*(1-Math.exp(-8*dt))
 if(abs(yaw-desiredYaw)<.0002)yaw=desiredYaw
 if(abs(zoom-desiredZoom)<.0002)zoom=desiredZoom
 if(abs(pitch-desiredPitch)<.0002)pitch=desiredPitch
 const reveal=1-T.MathUtils.smoothstep(hypot(focus.x+.91,focus.z-4.48),2.2,15.5)
 const portrait=1-T.MathUtils.smoothstep(camera.aspect,.46,1.04)
 const story=(.46+.54*reveal)*T.MathUtils.smoothstep(zoom,.35,.93)*bookMix
 camDistance=max(7.04,zoom*(31+7*portrait+story*16))
 let open=T.MathUtils.smoothstep(zoom,.33,1.02)
 const lead=zoom*(4.69+story*.42-4.35*airMix)*open
 // Swing the lens up around eye height instead of pushing the camera underground.
 const skyward=T.MathUtils.smoothstep(-pitch,-.065,.22)
 camDistance=T.MathUtils.lerp(camDistance,9.1,skyward)
 const onRope=motion.transit?.kind==='zip'||motion.perch?.town
 treeMix+=((onRope?1:0)-treeMix)*(1-Math.exp(-6*dt))
 camera.fov=35+treeMix*22*(1-skyward)+open*9-story*13+airMix*5+skyward*38
 camera.updateProjectionMatrix()
 let target=focus.clone().add(new V(-sin(yaw)*lead,1.65+(.068+min(motion.height,1.25)*.48)*(1-open)+open*(2.14+1.19*story)-4.49*airMix,-cos(yaw)*lead))
 camera.position.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)).multiplyScalar(camDistance).add(target)
 if(skyward&&!deck){
  const y=focus.y+1.45
  const boom=camDistance*cos(pitch)
  const eyeY=y+camDistance*Math.max(-.054,sin(pitch))+T.MathUtils.smoothstep(-pitch,.52,1.38)*1.85
  camera.position.lerp(new V(focus.x+sin(yaw)*boom,eyeY,focus.z+cos(yaw)*boom),skyward)
  target.lerp(new V(focus.x,eyeY-camDistance*sin(pitch),focus.z),skyward)
 }
 if(deck?.k===6){
  // Keep both combatants visible while the player circles a guardian.
  const center=new V(deck.x,deck.level+1.46,deck.z)
  target.lerp(center,gpu?.78:1)
  camDistance=max(camDistance,32,28/camera.aspect)
  camera.position.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)).multiplyScalar(camDistance).add(target)
 }
 // Lift the camera above intervening ridgelines.
 let lift=0
 for(let j=1;j<=20;j++){
 const f=j/20
 const x=pos.x+(camera.position.x-pos.x)*f,z=pos.z+(camera.position.z-pos.z)*f
 const h=elevation(x,z)+.84
 lift=max(lift,(h-(pos.y+motion.height+1.54)*(1-f)-camera.position.y*f)/f)
 }
 camera.position.y+=lift
 camera.lookAt(target)
 camera.updateMatrixWorld();heroView.copy(pos);heroView.y+=1.42+motion.height;heroView.applyMatrix4(camera.matrixWorldInverse);renderer.hero=heroView;renderer.distance=camDistance;updateLeaves(heroView,night,motion.clearance||0)
}
$("#loading").hidden=true

// Navigation grid for tap-to-walk. Keyboard controls use the same obstacle tests.
const step=.4,grid=1401,half=700
const pos=player.position
function clearLine(a,b){
 const lo=0,hi=1
 const dx=b.x-a.x,dz=b.z-a.z,n=max(1,Math.ceil(hypot(dx,dz)*(hi-lo)/.1))
 for(let j=1;j<=n;j++){
  const t=lo+(hi-lo)*j/n
  if(hits(a.x+dx*t,a.z+dz*t,0,a===pos&&t*hypot(dx,dz)<3?pos.y:-Infinity))return false
 }
 return true
}
function pathTo(x,z){
 if(!Number.isFinite(x+z))return []
 const goal={x,z}
 if(clearLine(pos,goal))return [goal]
 const start={x:pos.x,z:pos.z},target=goal
 const cx=Math.round((x+pos.x)/2/step)*step,cz=Math.round((z+pos.z)/2/step)*step
 const indexOf=(x,z)=>(Math.round((z-cz)/step)+half)*grid+Math.round((x-cx)/step)+half
 function coords(i){return {x:(i%grid-half)*step+cx,z:(Math.floor(i/grid)-half)*step+cz}}
 const end=indexOf(x,z)
 let root=-1,near=Infinity
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
  const k=indexOf(start.x,start.z)+i+j*grid,a=coords(k),d=hypot(start.x-a.x,start.z-a.z)
  if(d<near&&!hits(a.x,a.z,.041)&&clearLine(start,a)){near=d;root=k}
 }
 if(root<0)return []
 const prev=new Map([[root,-1]]),cost=new Map([[root,0]]),done=new Set(),heap=[]
 function push(i,f){
 let j=heap.length
 while(j>0&&heap[(j-1)>>1][1]>f){heap[j]=heap[(j-1)>>1];j=(j-1)>>1}
 heap[j]=[i,f]
 }
 function pop(){
 const best=heap[0][0],tail=heap.pop()
 if(heap.length){
 let j=0
 while(2*j+1<heap.length){
  let s=2*j+1;if(heap[s+1]?.[1]<heap[s][1])s++
  if(heap[s][1]>=tail[1])break
  heap[j]=heap[s];j=s
 }
 heap[j]=tail
 }
 return best
 }
 push(root,0)
 let best=root,dist=Infinity
 while(heap.length&&done.size<42000){
  const i=pop();if(done.has(i))continue
  done.add(i)
  const a=coords(i),d=hypot(a.x-target.x,a.z-target.z)
  if(d<dist){dist=d;best=i}
  if(i===end||d<.61&&clearLine(a,target))break
  for(let k of [1,-1,grid,-grid,grid-1,grid+1,-grid+1,-grid-1]){
   const j=i+k
   if(j<0||j>=grid*grid||done.has(j))continue
   const v=cost.get(i)+(abs(k)===1||abs(k)===grid?step:step*Math.SQRT2)
   if(cost.has(j)&&cost.get(j)<=v)continue
   const b=coords(j)
   if(abs(a.x-b.x)>.51||hits(b.x,b.z,.044)||!clearLine(a,b))continue
   prev.set(j,i);cost.set(j,v);push(j,v+1.65*hypot(b.x-target.x,b.z-target.z))
  }
 }
 let path=[]
 for(let j=best;j!==-1;j=prev.get(j))path.unshift(coords(j))
 if(clearLine(path.at(-1),goal))path.push(goal)

 path.unshift(start)
 const out=[];let a=pos
 for(let i=0;i<path.length;){
 let j=path.length-1;while(j>i&&!clearLine(a,path[j]))j--
 a=path[j];out.push(a);i=j+1
 }
 return out
}

const keys=new Set(),pointers=new Map(),guide=$('dialog'),bar=$('#bar'),action=$('#action'),msg=$('#message')
const marker=mesh(scene,new T.RingGeometry(.236,.294,28),new T.MeshBasicMaterial({color:0xfffada,transparent:true,opacity:.88}),0,.038,0)
marker.rotation.x=-PI/2;marker.visible=false
let route=[],moved=false,span=0,night=0,dusk=false,near=-1,time=0,bell=-12,wish=-12,tea=-12,angle=.29,pace=0,phase=0,notice
function tell(text){
 msg.hidden=false;msg.textContent=text;clearTimeout(notice);notice=setTimeout(()=>msg.hidden=true,3800)
}
// [map name, interaction, arrival x/z, landmark x/y/z, tap radius]
const places=[
 ['Liberty Spring','Make a wish',-1.25,-.98,.53,6.37,-11.35,6.3],
 ['Clover Tea House','Have some tea',17,-3.11,17,2.38,-6.5,2.89],
 ['Bell Grove','Ring the bell',-15.27,6.66,-15.27,1.85,5.28,1.28],
 ['Moss Market','Try a new coat',7.4,5.55,7.45,1.83,2.35,2.31],
 ['Sunrise Bakery','Share a bun',13.1,7.52,13.1,1.83,4.4,2.35],
 ['Willow Inn','Rest until dusk',20,4.12,20,1.83,.72,2.26],
 ['Mill Meadow','Catch the breeze',7,21.65,7,3.36,18.55,2.81],
 ['River Post','Fly a paper plane',-8,21.48,-8,1.83,18.2,2.35],
 ['Cat Spring','Wake the fireflies',-17,-1.96,-17,2.11,-7.49,2.85],
 ['Starwatch Tower','Read the stars',-10.88,6.4,-10.88,3.4,3.3,2.51],
 ...keeps.map(([x,z,title])=>[title,'Visit the library',x,z+.59,x,9.97,z-2.3,5.7]),
 ...peaks.map(([x,z,title])=>[title,'Raise a trail flag',x,z,x+1,elevation(x,z)+1.86,z,2.03])
]
const atlas=$('#atlas'),way=$('#way'),chart=$('#chart')
let destination=-1,cloak=0,buns=-14,flight=-14,gust=-14,cat=-14
const paper=group(scene)
for(let i of [-1,1]){
 const wing=mesh(paper,new T.ConeGeometry(.266,1.22,3),0xfffbe9,i*.196,0,0,1,1,.093)
 wing.rotation.x=-PI/2;wing.rotation.y=i*.28
}
paper.visible=false
const roomCache=new Map()
const entryPoint=new V(),exitButton=$('#outside'),roam=$('#roam')
let cruise=false,storedView,insideAction='',visit=new Set()
function setCruise(value){
 if(value&&(deck||motion.action||motion.transit))return
 if(value&&aviation.ride)aviation.ride.goal=null
 if(cruise||value){journey="";nextLeg=null;residents.release();route=[];destination=-1;way.hidden=true}
 cruise=value;roam.setAttribute('aria-pressed',value);displayMode()
 if(value){firstWalk();route=[];bar.classList.add('idle')}
}
roam.onclick=()=>setCruise(!cruise)
function arrival(){
 treeMix=0;motion.transit=null
 party.resetBlend()
 motion.action=motion.lastHook=null;motion.air=motion.lock=0;motion.clearance=0;motion.perch=motion.glide=null;motion.support=false;motion.rock=motion.aboard=motion.climbing=null;motion.boost=false
 openFlights(false);displayMode()
 deck=null;liftOffset=0;near=-1;action.hidden=true;bar.classList.add('idle');marker.visible=false
 motion.height=motion.queue=motion.vy=motion.land=pace=0
 focus.copy(pos);player.rotation.y=angle
 msg.hidden=true
}
let storedDeck=null
function cabin(){
 if(!deck)return
 const u=pos.x-deck.x,v=pos.z-deck.z
 if(deck.k===5&&hypot(u,v+1.71)<1.54)return ['Cloud Tea House',1]
 if(deck.k===0){
  const n=Math.round(u/8)
  if(hypot(u-n*8,v-1.3)<.68)return [['Bough Bakery',4],['Lantern Inn',5],['Canopy Tea House',1]][n+1]
 }
}
function enter(i,upper=false){
 stop()
 if(!room){storedDeck=deck;entryPoint.copy(pos);storedView=[desiredYaw,desiredPitch,desiredZoom]}
 const key=i+':'+upper
 if(!roomCache.has(key))roomCache.set(key,makeRoom(i,upper,paints))
 room=roomCache.get(key)
 room.scene.add(player,marker)
 if(upper)exitButton.textContent="Leave castle";else exitButton.textContent="Exit building"
 angle=PI;pos.set(0,.08,3.15)
 desiredYaw=yaw=0;desiredPitch=pitch=.59;desiredZoom=zoom=.65
 exitButton.hidden=false;roam.hidden=true;$('#portrait').hidden=storyboard.hidden=true
 arrival()
}
function leave(){
 if(!room)return
 stop();foreignRoom="";room=null;scene.add(player,marker);pos.copy(entryPoint)
 ;[desiredYaw,desiredPitch,desiredZoom]=storedView
 yaw=desiredYaw;pitch=desiredPitch;zoom=desiredZoom;angle=0
 exitButton.hidden=true;roam.hidden=false;$('#portrait').hidden=storyboard.hidden=false
 arrival();deck=storedDeck;storedDeck=null;displayMode()
 const porch=!deck&&towns.floor(pos.x,pos.z,pos.y,.15)
 if(porch&&abs(porch.h-pos.y)<.2){motion.perch=porch.s;motion.support=true}
}
exitButton.onclick=leave
function roomPrompt(){
 const i=room.index
 const name=(foreignRoom||places[i][0])+(room.upper?' · Library':'')
 const back=pos.z>3.86&&abs(pos.x)<2
 let text=back?(room.upper?'Return to hall':'Leave building'):i>=10?(room.upper?'Read the atlas':'Visit the library'):places[i][1]
 if(!back&&i===5&&dusk)text='Rest until morning'
 if(!back&&i===9)text='Read the stars'
 insideAction=back?'exit':'use'
 near=i;action.hidden=false;way.hidden=true
 if($('#area').textContent!==name)$('#area').textContent=name
 if($('#action span').textContent!==text)$('#action span').textContent=text
}
function useRoom(){
 if(insideAction==='exit'){if(room.upper)enter(room.index);else leave();return}
 const i=room.index
 if(i>=10){
 if(!room.upper)enter(i,true)
 else if(foreignRoom)tell('The atlas shows a river crossing every 60 m. Open Nearby on your map to find the next town.')
 else tell(['A silver trail runs northwest to Cloudbreak Peak.','Look southeast for Amber Summit.','Follow the sunset toward Moonrise Ridge.','The road east leads home to Liberty Spring.'][i-10])
 return
 }
 if(i===9){$('#light').click();tell(dusk?'The first star appears above Starfall Keep.':'Morning light fills the observatory.');return}
 useLandmark()
}

function leaveDeck(){
 if(deck){
  if(deck.k===0){pos.x=deck.x+clamp(Math.round((pos.x-deck.x)/8)*8,-8,8);pos.z=deck.z+2.49}
  liftOffset=pos.y-elevation(pos.x,pos.z);deck=null;displayMode()
 }
}
function navigate(x,z,i=-1,title=''){
 if(motion.transit)return
 if(motion.action)canopy.trail.release(motion,false)
 if(deck&&walkDeck(deck,x,z)===null)leaveDeck()
 setCruise(false)
 firstWalk()
 journey=title;nextLeg=null
 const distance=hypot(x-pos.x,z-pos.z)
 if(distance>358){
 nextLeg=[x,z,i,title]
 for(let n=275;n>188;n-=9){
 const u=pos.x+(x-pos.x)*n/distance,v=pos.z+(z-pos.z)*n/distance
 if(!hits(u,v,.22)){x=u;z=v;break}
 }
 }
 route=pathTo(x,z);bar.classList.add('idle')
 if(route.length){let end=route.at(-1);marker.position.set(end.x,room ? .154 : (deck?walkDeck(deck,end.x,end.z):elevation(end.x,end.z))+.128,end.z)}
 destination=i
 if((title||i>=0)&&route.length)way.textContent='Walking to '+(title||places[i][0])+'   ×'
}
way.onclick=()=>stop()
const ascend=$('#ascend'),sail=$('#sail')
function canSoar(){
 return !motion.transit&&!brambles.dead&&!room&&!aviation.ride&&(!motion.climbing||!!motion.climbing.route)&&(!deck||[0,5,7].includes(deck.k))
}
function climbable(){
 if(!canSoar()||motion.climbing)return null
 const y=pos.y+motion.height
 return canopy.target({x:pos.x,y,z:pos.z},deck?.k||0)
}
function useCanopy(){
 if(motion.action?.kind==='hang'){canopy.trail.pull(pos,motion);return}
 if(motion.glide){
  if(catchWind(motion))firstWalk()
  return
 }
 const a=climbable()
 if(!a)return
 const carried=motion.height+pos.y
 stop();firstWalk();openFlights(false)
 pos.y=carried;motion.height=motion.vy=motion.air=0;motion.action=motion.glide=null
 if(deck?.k===0){deck=null;liftOffset=0;displayMode()}
 motion.rock=motion.perch=motion.aboard=null;motion.boost=false
 motion.climbing={t:0,x:pos.x,y:pos.y,z:pos.z,route:a,duration:min(5,.76+(a.h-pos.y)*.198)}
 angle=Math.atan2(a.s.x-pos.x,a.s.z-pos.z)
 if(a.s.tree){
  const target=Math.atan2(-a.dx,-a.dz)
  desiredYaw=yaw+Math.atan2(sin(target-yaw),cos(target-yaw))
  desiredPitch=.56;desiredZoom=.636
 }
}
function toggleGlider(){
 if(!canSoar())return
 leaveClimb()
 if(motion.action){
  const swing=motion.action.kind==='swing'
  canopy.trail.release(motion,swing)
  motion.air=0
 }
 firstWalk();openFlights(false)
 if(deck){
  const y=elevation(pos.x,pos.z)
  motion.height+=pos.y-y;pos.y=y;deck=null;liftOffset=0;displayMode()
 }
 setCruise(false);route=[];way.hidden=true;journey='';nextLeg=null
 if(!motion.glide&&motion.height<=.015){
  motion.vy=7.4;motion.height=.016
 }
 motion.perch=null
 unfurl(motion,yaw)
 if(motion.glide){
  if(book)viewMode()
  desiredPitch=.395;desiredZoom=.74
 }
}
function hookLine(manual){
 if(manual===null){tell('No clear anchor there · Aim at a marked point');return}
 const m=motion,t=canopy.trail
 if(!canSoar())return
 if(!manual&&m.action?.kind==='swing'){t.release(m);return}
 const a=manual||t.aim(pos,m,yaw,deck?.k||0)
 if(!a){tell('Turn toward a tree or rooftop within 32 m');return}
 firstWalk();openFlights(false);setCruise(false);route=[];journey='';nextLeg=null;way.hidden=true
 if(deck?.k===0){deck=null;liftOffset=0;displayMode()}
 leaveClimb()
 t.hook(pos,m,a)
}
function parkour(){
 if(!canSoar())return
 const m=motion,t=canopy.trail
 if(m.action?.kind==='hang'){t.pull(pos,m);return}
 if(m.action?.kind==='wall'){t.release(m);return}
 const f=t.face(pos,m,deck?.k||0)
 if(!f){tell('Move alongside a wall or jump toward a ledge');return}
 firstWalk();openFlights(false);setCruise(false);route=[];journey='';nextLeg=null;way.hidden=true
 if(deck?.k===0){deck=null;liftOffset=0;displayMode()}
 leaveClimb()
 t.wall(pos,m,f,m.speed>.5?m.vx:-sin(yaw),m.speed>.5?m.vz:-cos(yaw))
}
function canopyUI(){
 const m=motion,g=m.glide,a=climbable()
 const b=m.action,t=canopy.trail,zone=deck?.k||0
 const active=canSoar(),hook=$('#hook'),run=$('#wallrun')
 const aim=active?(b?.a||t.aim(pos,m,yaw,zone)):null
 lineTarget=aim
 hook.hidden=$('#aim').hidden=!active
 reel.hidden=!b?.a
 if(!b?.a)m.reeling=false
 const hookText=b?.a?'Release':aim?'Hook · '+Math.round(aim.d)+' m':'Hook'
 if(hook.lastElementChild.textContent!==hookText)hook.lastElementChild.textContent=hookText
 hook.classList.toggle('locked',!!aim)
 run.hidden=!active||(!b||b.a)&&!t.face(pos,m,zone)
 const runText=b?.kind==='hang'?'Pull up':b?.kind==='wall'?'Kick off':'Wall run'
 if(run.lastElementChild.textContent!==runText)run.lastElementChild.textContent=runText
 const ready=max(0,Math.ceil((m.windReady||0)-time))
 ascend.hidden=!g&&!a
 ascend.disabled=!!g&&ready>0
 const title=g?(ready?'Lift in '+ready+'s':'Updraft'):a?'Climb '+(a.s.tree?'tree':a.s.shape==='turret'?'tower':a.s.shape==='steps'?'stairs':'roof'):''
 if(ascend.lastElementChild.textContent!==title)ascend.lastElementChild.textContent=title
 sail.hidden=!canSoar()
 const label=g?'Fold wings':'Glide'
 if(sail.lastElementChild.textContent!==label)sail.lastElementChild.textContent=label
 $('#fly').hidden=!!g||!!b||!!m.transit
 document.body.classList.toggle('gliding',!!g)
 if(b?.kind==='hang')return 'Ledge grip · Space to pull up · Q to drop'
 if(b?.kind==='wall')return 'Wall run · Space to kick off · Z to hook'
 if(b?.a)return 'Swing · Shift to reel in · Z release · Space glide'
 if(g)return Math.round(m.height)+' m above landing · R lift · Q dive · Space fold'
 if(m.climbing?.route)return 'Climbing · '+m.climbing.route.s.name
 if(m.perch?.town)return m.perch.side?'Rope bridge · Shift to run':'Turquoise gates · Zip line   /   Green vines · Climb'
 if(m.perch)return (m.perch.forks?'Branch run':m.perch.name)+' · Shift to run · Jump twice to glide'
 return ''
}
let lineTarget=null
const reel=$('#reel')
reel.onpointerdown=e=>{reel.setPointerCapture(e.pointerId);motion.reeling=true}
reel.onpointerup=reel.onlostpointercapture=reel.onpointercancel=()=>{motion.reeling=false}
$('#hook').onclick=()=>hookLine();$('#wallrun').onclick=parkour
ascend.onclick=useCanopy;sail.onclick=toggleGlider
function canopyStart(tower=false){
 if(tower){
  travelTo(51+5.54,-18+7.53,'Tower run')
  desiredYaw=yaw=.04;desiredPitch=pitch=.34;desiredZoom=zoom=.81
  tell('R to climb · V to wall run · Z to hook the next spire')
  return
 }
 travelTo(22,-7.47,'Canopy run')
 desiredYaw=yaw=Math.atan2(5,-2.5)
 desiredPitch=pitch=.56;desiredZoom=zoom=.68
 tell('Climb with R · Follow the moss towards the tea house')
}
function promptNearby(){
 const special=deck?.k===7||deck?.k===8
 const high=canopyUI()
 const stopAt=!room&&!deck&&!aviation.ride&&towns.prompt(pos,motion)
 if(stopAt||motion.transit){
  const on=motion.transit
  action.hidden=!!on;way.hidden=true
  $('#trail').hidden=!on
  if(on)$('#trail').textContent=(on.kind==='zip'?'Zip line':'Climbing vine')+' · Space to glide'
  else $('#action span').textContent=stopAt.label
  $('#area').textContent=towns.at(pos.x,pos.z)?.name||'Treetops'
  return
 }
 const hint=high||(special?realmArt.hint(pos,deck):!room&&!deck&&!aviation.ride?frontierArt.hint(pos):'')
 $('#trail').hidden=!hint
 if($('#trail').textContent!==hint)$('#trail').textContent=hint
 if(high){
  action.hidden=true;way.hidden=true
  $('#area').textContent=motion.glide?biome(pos.x,pos.z):motion.perch?.name||'Canopy'
  return
 }
 if(!room&&!aviation.ride){
  const offer=motion.climbing?null:realmArt.prompt(pos,deck)||(!deck&&frontierArt.prompt(pos,motion))
  if(offer||special){
   $('#area').textContent=deck?.name||district(pos.x,pos.z)?.name||'Bloomway gate'
   action.hidden=!offer;way.hidden=true
   if(offer)$('#action span').textContent=offer[0]
   return
  }
 }
 if(deck?.k===6){
  if($('#area').textContent!==deck.name)$('#area').textContent=deck.name
  action.hidden=!brambles.won;way.hidden=true
  if(brambles.won)$('#action span').textContent='Return to the spring'
  return
 }
 if(aviation.ride)return flightPrompt()
 if(deck){
  action.hidden=false;way.hidden=true;roam.hidden=true
  const name=deck.name
  if($('#area').textContent!==name)$('#area').textContent=name
  const door=cabin()
  const label=door?'Enter '+door[0]:deck.k===0?'Descend from the bridges':lastMount?'Board the airship':'Ride the sky whale'
  if($('#action span').textContent!==label)$('#action span').textContent=label
  return
 }
 if(room){roomPrompt();return}
 const {x,z}=pos
 const ds=places.map(p=>hypot(p[2]-x,p[3]-z))
 let closest=ds.indexOf(min(...ds)),index=ds[closest]<1.88?closest:-1
 if(pond(x,z)<1.49)index=0
 if(hypot((x+17)/2.49,(z+4.29)/1.75)<1.52)index=8
 if(!route.length){destination=-1;journey=''}
 way.hidden=!(destination>=0||journey)
 outerDoor=nearDoor(x,z)
 near=index
 const quest=friend?.kind==='person'&&(adventure.next(friend.id)>=0||keeper(friend.id)&&!contract(adventure,keeper(friend.id)).done)
 if(quest&&index<0)near=-1
 const label=route.length||cruise?'':quest&&index<0?'Quest · '+friend.name:sights.prompt(pos)?sights.prompt(pos):outerDoor?'Enter '+outerDoor.name:doors.includes(index)?'Enter '+places[index][0]:visit.has(index)?'Admire the view':places[near]?.[1]||(friend?residents.label(friend):'')
 action.hidden=!label
 if($('#action span').textContent!==label)$('#action span').textContent=label
 const name=sights.site?.name??localGrove(x,z)?.name??(abs(x)<30&&abs(z-13.55)<2.1?'Millstream':index>=0?places[index][0]:ds[closest]<5.5?places[closest][0]:hypot(x,z)>28?biome(x,z):z>15?'Honeymeadow':z< -9?'Oldwood Trail':x< -6?'Starwatch Lane':'Liberty Spring')
 if($('#area').textContent!==name)$('#area').textContent=name
}
// Look across the village from outside its triangle, keeping the cable in profile.
function villageView(line){
 return Math.atan2(line.dir.x,line.dir.z)+Math.sign(line.side(line.middle))*1.05
}
function interact(){
 if(motion.transit)return
 const o=!room&&!deck&&!aviation.ride&&towns.prompt(pos,motion)
 if(o){
  stop();firstWalk()
  if(o.kind==='door'){foreignRoom=o.p.shop;enter(o.p.room);return}
  if(o.kind==='cross'){
   const b=o.b,dest=o.forward?b.b:b.a
   route=o.forward?[b.start,b.finish,dest]:[b.finish,b.start,dest]
   marker.position.copy(dest);marker.position.y+=.13
   const facing=Math.atan2(pos.x-dest.x,pos.z-dest.z)
   desiredYaw=facing+tau*Math.round((yaw-facing)/tau)
  }else{
   board(pos,motion,o)
   const facing=o.kind==='zip'?villageView(o.line):motion.transit.yaw
   desiredYaw=facing+tau*Math.round((yaw-facing)/tau)
  }
  desiredPitch=o.kind==='vine'&&o.up?-.12:.28;desiredZoom=.38
  return
 }
 if(motion.action||motion.climbing||motion.glide||motion.perch)return
 if(!room&&!aviation.ride){
  const offer=realmArt.prompt(pos,deck)||(!deck&&frontierArt.prompt(pos,motion))
  if(offer){stop();offer[1]();return}
  if(deck?.k===7||deck?.k===8)return
  if(!deck&&near<0&&friend?.kind==='person'&&(adventure.next(friend.id)>=0||keeper(friend.id)&&!contract(adventure,keeper(friend.id)).done)){talk(friend);return}
 }
 if(deck?.k===6){if(brambles.won)home();return}
 if(room){useRoom();return}
 if(action.hidden)return
 if(aviation.ride){requestLanding();return}
 if(deck){
  const door=cabin()
  if(door){foreignRoom=door[0];enter(door[1]);return}
  if(deck.k===0){stop();leaveDeck()}else takeOff(lastMount)
  return
 }
 if(sights.prompt(pos)){
  stop();firstWalk();const site=sights.site
  if(site.k===0){
   deck=site;pos.x=site.x;pos.z=site.z+2.21
   liftOffset=pos.y-walkDeck(site,pos.x,pos.z)
   desiredPitch=.355;desiredZoom=.715;desiredYaw=0;angle=0
  }else{greeting=time;petting=false;angle=PI}
  if(site.k===3||site.k===4){sights.use();takeOff(site.k===4);aviation.ride.origin=site.key;return}
  if(site.k===2)ringBell()
  tell(sights.use());return
 }
 if(outerDoor){foreignRoom=outerDoor.name;enter(outerDoor.type);return}
 if(near<0&&friend){talk(friend);return}
 if(doors.includes(near)){enter(near);return}
 if(near>=14){
 visit.add(near);trailFlags[near-14].material.color.set(0xfac448);tell(places[near][0]+' · '+visit.size+' of 3 summits visited')
 return
 }
 useLandmark()
}
function talk(actor){
 stop();firstWalk()
 const p=actor.root.position
 angle=Math.atan2(p.x-pos.x,p.z-pos.z)
 greeting=time;petting=actor.kind!=='person'
 const place=keeper(actor.id)
 const job=place?contract(adventure,place).talk():adventure.talk(actor.id)
 tell(job||residents.interact(actor,pos,time))
}
function useLandmark(){
 if(near<0)return
 route=[]
 if(near===0){wish=time;tell('The spring carries your wish into the forest.');angle=Math.atan2(X-pos.x,-4.5-pos.z)}
 if(near===1){tea=time;tell('A warm cup of jasmine tea. Take a moment.');angle=yaw}
 if(near===2){ringBell();bell=time;tell('The bell stirs a cloud of fireflies.');angle=Math.atan2(-15.27-pos.x,5.28-pos.z)}
 if(near===3){
 const colors=[red,0x277b92,0x734fa4,0x49933f,0xe69b29]
 cloak=(cloak+1)%colors.length
 party.dye(colors[cloak])
 angle=yaw;tell(['Coral','Lake blue','Wild lavender','Fern green','Marigold'][cloak]+' suits you.')
 }
 if(near===4){buns=time;tell('Fresh honey bread, still warm from the oven.')}
 if(near===5){$('#light').click();tell(dusk?'Lanterns glow along the river.':'Morning light spills across the meadow.')}
 if(near===6){gust=time;tell('A gust sends the sails spinning.')}
 if(near===7){flight=time;tell('Your paper plane glides over the village.')}
 if(near===8){cat=time;tell('Fireflies rise from the sleeping cat’s paws.')}
}
function showMap(){
 if(aviation.ride)aviation.ride.goal=null
 stop();openFlights(false)
 const where=room?entryPoint:pos,r=hypot(where.x,where.z)
 drawMap(r>80?'wild':r>29)
 atlas.showModal()
}
let suggestions=[]
function drawMap(wide){
 const trees=wide==='treetops',forests=wide==='forests'
 $('#treetops').setAttribute('aria-pressed',trees)
 $('#forests').setAttribute('aria-pressed',forests)
 const wondersTab=wide==='wonders'
 $('#wonders').setAttribute('aria-pressed',wondersTab)
 $('#places').classList.toggle('wonders',wondersTab||forests||trees)
 $('#wild').setAttribute('aria-pressed',wide==='wild')
 $('#places').classList.add('trips')
 $('#atlas p').textContent='Select a name or pin to teleport instantly.'+(!aviation.ride&&!deck?' Use Walk for a guided ground route.':'')
 if(wide==='wild'||wondersTab||forests||trees)return drawNearby(wondersTab,forests||trees,trees)
 const where=room?entryPoint:pos
 const xy=(x,z)=>[280+x*(wide?1.8:9),216+z*(wide?1.72:9)]
 const list=places.map((p,i)=>[p,i]).filter(([p,i])=>wide?i===0||i>=10:i<10)
 $('#local').setAttribute('aria-pressed',!wide);$('#far').setAttribute('aria-pressed',wide)
 const river='<path d="M0 337H560" stroke="#84c5bf" stroke-width="31"/>'
 const remote=Array.from({length:23},(_,i)=>{
  const a=i*2.4,[x,z]=xy(118*cos(a),111*sin(a))
  return '<path transform="translate('+x+' '+z+')" fill="#89a698" d="M-21 12L0 -16L21 12Z M-6 -8L0 -16L6 -8Z"/>'
 }).join('')+'<ellipse cx="280" cy="216" rx="48" ry="44" fill="#c2d590"/><path d="M234 239H326" stroke="#84c5bf" stroke-width="7"/>'
 const local=river+paths.map(line=>'<polyline fill="none" stroke="#fff6d7" stroke-linecap="round" stroke-linejoin="round" stroke-width="15" points="'+line.map(([x,z])=>xy(x,z).join(',')).join(' ')+'"/>').join('')+
 bridges.map(x=>'<rect x="'+(xy(x,0)[0]-12)+'" y="317" width="24" height="41" rx="3" fill="#b88d5d"/>').join('')+
 '<ellipse cx="268" cy="175" rx="37" ry="23" fill="#74b9b0"/><ellipse cx="127" cy="177" rx="22" ry="15" fill="#74b9b0"/>'
 const pts=xy(where.x,where.z),beyond=abs(pts[0]-280)>269||abs(pts[1]-216)>205
 chart.innerHTML='<rect width="560" height="450" rx="23" fill="#dfeabf"/>'+(wide?remote:local)+list.map(([[title,_,x,z,u,v,w],i],j)=>{
 const [a,b]=xy(u,w)
 return '<g data-loc="'+i+'" transform="translate('+a+' '+b+')"><title>'+title+'</title><circle r="20" fill="'+(i>=14?'#53688a':'#275947')+'"/><text text-anchor="middle" y="7" font-size="22" fill="#fffae6">'+(j+1)+'</text></g>'
 }).join('')+(beyond?'':'<circle cx="'+pts[0]+'" cy="'+pts[1]+'" r="9" pointer-events="none" fill="#d95937" stroke="#fff8de" stroke-width="4"/>')
 $('#places').innerHTML=list.map(([[name],i],j)=>'<div><button aria-label="Teleport to '+name+'" data-loc="'+i+'"><span>'+(j+1)+'</span>'+name+'</button>'+walkButton('loc',i,name)+'</div>').join('')
 $('#distance').textContent=(beyond?'Beyond this map · ':'')+Math.round(hypot(where.x+.91,where.z-4.48))+' m from home'
}
function drawNearby(wondersTab,forests,trees){
 const where=room?entryPoint:pos
 $('#local').setAttribute('aria-pressed',false);$('#far').setAttribute('aria-pressed',false)
 if(forests)$('#atlas p').textContent='Choose a grove. Drag up to see the crowns. Press R near a trunk to climb in stages.'
 suggestions=forests?forestStops(where.x,where.z):wondersTab?[...realms.filter((s,i)=>i<3||adventure.data.found.includes(i)),...guideposts(where.x,where.z),islands(where.x,where.z)[0]]:nearby(where.x,where.z,288).slice(0,8)
 if(trees){
  $('#atlas p').textContent='Choose a deck or start at the vines below. Use E at doors, bridges, vines and zip lines.'
  suggestions=suggestions.map((g,i)=>{
   const town=treetopPlan(g)||treetopPlan(forestStops(0,0)[i])
   return {...town.line.start,town,name:town.name,kind:g.kind,note:town.grove.name}
  })
 }
 const k=193/max(160,...suggestions.map(t=>max(abs(where.x-t.x),abs(where.z-t.z))))
 const xy=(x,z)=>[280+(x-where.x)*k,225+(z-where.z)*k]
 let water=''
 for(let i=Math.floor(where.x/120)-3;i<=Math.floor(where.x/120)+3;i++){
 const points=Array.from({length:81},(_,j)=>{const z=where.z+(j-40)*6/k;return xy(river(i,z),z).join(',')})
 water+='<polyline fill="none" stroke="#82c9c1" stroke-width="11" points="'+points.join(' ')+'"/>'
 }
 chart.innerHTML='<rect width="560" height="450" rx="23" fill="#dfeabf"/>'+water+suggestions.map((t,i)=>{
 const [x,y]=xy(t.x,t.z)
 return '<g data-travel="'+i+'" transform="translate('+x+' '+y+')" style="cursor:pointer"><title>'+t.name+'</title><circle r="22" fill="'+(forests?['#a25134','#557b72','#5c9634','#29614b'][t.kind]:wondersTab?['#346d55','#a55578','#885438','#346590','#895d40','#357c91','','#377a4c','#933a54'][t.k]:t.castle?'#725075':'#275947')+'"/><text text-anchor="middle" y="7" font-size="22" fill="#fffae6">'+(i+1)+'</text></g>'
 }).join('')+'<circle cx="280" cy="225" r="8" pointer-events="none" fill="#d95937" stroke="#fff8de" stroke-width="3"/>'
 $('#places').innerHTML=suggestions.map((t,i)=>'<div><button aria-label="Teleport to '+t.name+'" data-travel="'+i+'"><span>'+ (i+1)+'</span>'+(forests?'<b>'+t.name+'<small>'+t.note+'</small></b>':wondersTab?'<b>'+t.name+'<small>'+['Treehouses & bridges','Golems & mushrooms','Train & mossy cars','Sky whale ride','Airship ride','Floating garden','','Sky garden & parkour','Dungeon'][t.k]+'</small></b>':'<b>'+t.name+'<small>'+regions[t.zone]+'</small></b>')+'</button>'+(trees?'<button data-travel="'+i+'" data-vine aria-label="Vines below '+t.name+'">Vines</button>':t.k>=5?'':walkButton('travel',i,t.name))+'</div>').join('')
 $('#distance').textContent=Math.round(hypot(where.x+.91,where.z-4.48))+' m from home'
}
$('#treetops').onclick=()=>drawMap('treetops')
$('#forests').onclick=()=>drawMap('forests')
$('#wonders').onclick=()=>drawMap('wonders')
$('#wild').onclick=()=>drawMap('wild')
atlas.addEventListener('click',e=>{
 const el=e.target.closest('[data-travel]')
 if(!el)return
 const t=suggestions[Number(el.dataset.travel)]
 if(t.town){
  const v=t.town,p=v.ps[0],ground=el.hasAttribute('data-vine')
  const q=ground?p.vine.base:v.line.start
  travelTo(q.x,q.z,v.name)
  towns.update(q,motion)
  pos.copy(q);focus.copy(q)
  if(!ground){motion.perch=p;motion.support=true}
  book=false;bookMix=0;storyboard.setAttribute('aria-pressed','false')
  storyboard.title='Switch to storybook camera (C)'
  treeMix=ground?0:1
  desiredPitch=pitch=ground?-.25:.30;desiredZoom=zoom=ground?.37:.39
  desiredYaw=yaw=ground?Math.atan2(q.x-p.x,q.z-p.z):villageView(v.line)
  player.rotation.y=angle=yaw+PI
  return
 }
 if(realms.includes(t)){atlas.close();goRealm(realms.indexOf(t));return}
 travelTo(t.x,t.z+(t.approach??(t.castle?11.9:5.55)),t.name,el.hasAttribute('data-walk'),-1,t)
})

$('#local').onclick=()=>drawMap(false)
$('#far').onclick=()=>drawMap(true)
$('#home').onclick=()=>{atlas.close();home()}

$('#map').onclick=showMap
atlas.addEventListener('click',e=>{
 let el=e.target.closest('[data-loc]');if(!el)return
 let i=Number(el.dataset.loc),p=places[i]
 travelTo(p[2],p[3],p[0],el.hasAttribute('data-walk'),i)
})
$('#leaveMap').onclick=()=>atlas.close()

action.onclick=interact
const sound=new Audio('assets/forest.mp3'),music=new Audio('assets/woodland.mp3')
sound.loop=music.loop=true;sound.volume=.46;music.volume=.43
function label(sel,str){let el=$(sel);el.title=str;el.setAttribute('aria-label',str)}
function wave(){
 label('#sound',sound.paused?'Turn on forest sounds':'Mute forest sounds')
 $('#waves').setAttribute('d',sound.paused?'M16 10l5 5m0-5-5 5':'M16 8Q20 12 16 16 M19 5Q26 12 19 19')
}
$('#sound').onclick=async()=>{
 if(sound.paused){try{await sound.play()}catch{tell('Forest sounds could not load.')}}else sound.pause()
 wave()
}
let started=false
const playMusic=async()=>{
 started=true
 try{await music.play()}catch{started=false;tell('Tap the music note to play the soundtrack.')}
 refreshMusic()
}
function refreshMusic(){
 const on=!music.paused
 label('#music',on?'Pause music':'Play music')
 $('#music').setAttribute('aria-pressed',on)
 $('#musicBox').classList.toggle('on',on)
}
$('#music').onclick=()=>{if(music.paused)playMusic();else{music.pause();refreshMusic()}}
$('#volume').oninput=e=>{music.volume=Number(e.target.value)/100;if(music.paused&&music.volume>0)playMusic()}
canvas.addEventListener('pointerdown',()=>{if(!started)playMusic()})
function firstWalk(){if(!started)playMusic()}

$('#light').onclick=()=>{
 dusk=!dusk
 label('#light',dusk?'Switch to daylight':'Switch to dusk')
 $('#sky').setAttribute('d',dusk?'M16 12a4 4 0 1 1-8 0a4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4L19 5':'M20.7 14A9 9 0 0 1 10 3.3A9.1 9.1 0 1 0 20.7 14Z')
}
// Flight and landing share one player transform with ground navigation.
const fly=$('#fly'),choices=$('#choices'),helm=$('#helm'),info=$('#landingInfo'),vital=$('#vital')
let lastMount=false,respawn=0,stung=0,previousHealth=0
function openFlights(value){
 choices.hidden=!value;fly.setAttribute('aria-expanded',value)
}
fly.onclick=()=>openFlights(choices.hidden)
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#voyage'))openFlights(false)})
function displayMode(){
 const f=aviation.ride
 document.body.classList.toggle('soaring',!!f)
 helm.hidden=info.hidden=!f
 $('#voyage').hidden=!!room||!!f||deck?.k===8||deck?.k===6
 roam.hidden=!!room||!!deck
 roam.textContent=f?cruise?'Stop flying':'Cruise':cruise?'Stop walking':'Keep walking'
 roam.title=f?'Cruise forward (F)':'Walk forward until stopped (F)'
}
function releaseMount(){
 aviation.reset();player.rotation.z=player.rotation.x=0
 pose(time,phase,0,0,0,0,false,0)
}
function takeOff(ship){
 if(motion.transit)return
 if(room||deck?.k===6||deck?.k===8||brambles.dead||aviation.ride)return
 stop();openFlights(false);firstWalk();lastMount=ship
 motion.action=null;motion.air=0;motion.perch=motion.climbing=motion.glide=null;motion.boost=false
 deck=null;liftOffset=motion.height=motion.vy=motion.queue=pace=0;marker.visible=false
 book=false;storyboard.setAttribute('aria-pressed','false');storyboard.title='Switch to storybook camera (C)'
 desiredZoom=1.013;desiredPitch=.318
 angle=yaw+PI+.78;aviation.launch(ship,pos,angle);displayMode()
 tell('WASD to fly · Space to rise · Q to dive · E to land')
}
$('#whale').onclick=()=>takeOff(false)
$('#ship').onclick=()=>takeOff(true)
function seek(){
 const f=aviation.ride
 if(!f||f.landing)return
 stop()
 if(f.goal){f.goal=null;return}
 const options=islands(pos.x,pos.z)
 f.goal=options.find(g=>hypot(g.x-pos.x,g.z-pos.z)>16)??options[0]
 const delta=Math.atan2(pos.x-f.goal.x,pos.z-f.goal.z)-yaw
 desiredYaw=yaw+Math.atan2(sin(delta),cos(delta))
 desiredPitch=.489;desiredZoom=1.025
 tell('Flying to '+f.goal.name+' · E to land when close')
}
$('#seek').onclick=seek
for(const [id,key] of [['#rise',' '],['#sink','q']]){
 const btn=$(id)
 btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);keys.add(key)}
 btn.onlostpointercapture=()=>keys.delete(key)
 btn.onpointerup=btn.onpointercancel=()=>keys.delete(key)
}
function requestLanding(){
 if(!aviation.ride||aviation.ride.landing)return
 const site=keys.has('shift')?null:landingSite(pos)
 stop()
 if(!aviation.land(pos,site,hits))tell('Fly a little farther to find open ground.')
 else{
  msg.hidden=true;desiredZoom=.719;desiredPitch=.392
  if(site)desiredYaw=Math.round(yaw/tau)*tau
 }
}
function flyStep(dt){
 const f=aviation.ride
 const h=pressed('d','arrowright')-pressed('a','arrowleft'),v=cruise?-1:pressed('s','arrowdown')-pressed('w','arrowup')
 if(h||v)f.goal=null
 const dx=h*cos(yaw)+v*sin(yaw),dz=-h*sin(yaw)+v*cos(yaw)
 const done=aviation.step(pos,dt,time,dx,dz,+keys.has(' ')-keys.has('q'),keys.has('shift'))
 angle=f.heading;player.rotation.set(0,angle,0)
 player.rotateZ(f.bank);player.rotateX(f.climb)
 pose(time,phase,0,0,0,0,false,f.bank,time-greeting,false,0,true)
 focus.lerp(pos,1-Math.exp(-8*dt))
 if(done){
  stop();releaseMount();angle=PI;arrival();deck=done.site??null
  displayMode();motion.land=.69
  tell(deck?'Landed at '+deck.name+' · Explore on foot':'Landed safely')
 }
}
function flightPrompt(){
 const f=aviation.ride,site=landingSite(pos),isle=f.goal||islands(pos.x,pos.z)[0]
 const label=site&&!keys.has('shift')?'Land at '+site.name:'Land on ground'
 action.hidden=!!f.landing
 if($('#action span').textContent!==label)$('#action span').textContent=label
 const air=f.ship?'Ancient airship':'Sky whale'
 if($('#area').textContent!==air)$('#area').textContent=air
 const text=Math.round(pos.y-elevation(pos.x,pos.z))+' m up  ·  '+isle.name+'  '+Math.round(hypot(isle.x-pos.x,isle.z-pos.z))+' m'
 if(info.textContent!==text)info.textContent=text
 const seekText=f.goal?'Stop':site?.k===5?'Next isle':'To isle'
 if($('#seek').textContent!==seekText)$('#seek').textContent=seekText
}
function beginHunt(id){
 if(adventure.data.peace){tell('Switch to Adventure mode with P to fight');return}
 if(room)leave()
 stop();releaseMount();showCast(false);firstWalk()
 const site=brambles.start(id)
 pos.set(site.x,site.level,site.z+6)
 book=false;bookMix=airMix=0;storyboard.setAttribute('aria-pressed','false')
 storyboard.title='Switch to storybook camera (C)'
 yaw=desiredYaw=0;pitch=desiredPitch=.706;zoom=desiredZoom=.91;angle=PI
 tea=greeting=-10;previousHealth=0;stung=0;queueSpell=0
 arrival();deck=site;displayMode()
}
let queueSpell=0
function fight(key,buffer=true){
 if(motion.transit||motion.action||motion.glide||motion.climbing||motion.perch||room||aviation.ride||!brambles.active||brambles.dead||battle.open||guide.open||atlas.open)return
 let dir=motion.speed>.1?Math.atan2(motion.vx,motion.vz):player.rotation.y+PI
 if(key==='k'&&buffer&&!brambles.cooldown('k'))queueSpell=time+.43
 if(brambles.cast(key,pos,dir,hits)){
  if(key==='k'||key==='l')queueSpell=0
  if(cruise)setCruise(false)
  if(key==='l'){route=[];destination=-1}
  greeting=tea=-10
  if(!sound.paused&&window.AudioContext){
   const c=audioContext??=new AudioContext(),o=c.createOscillator(),g=c.createGain(),now=c.currentTime
   const hz=key==='k'?435:key==='l'?194:120+brambles.hero*22
   o.type='triangle';o.frequency.setValueAtTime(hz,now);o.frequency.exponentialRampToValueAtTime(42,now+.16)
   g.gain.setValueAtTime(.034,now);g.gain.exponentialRampToValueAtTime(.0001,now+.191)
   o.connect(g).connect(c.destination);o.start();o.stop(now+.2)
  }
 }
}
const battle=battleUI(brambles,{start:beginHunt,home,stop,cast:fight})
const realmArt=makeRealms(scene,{...skyArt,...curios,...vaults,...flora,...depths},adventure,brambles,{
 go:goRealm,tell,begin:beginHunt,home,
 climb(){motion.climbing={t:0,x:pos.x,z:pos.z-200};angle=PI}
})
function visitTrail(t,trail){
 const a=trail?t.course:t
 travelTo(a.x,a.z+(trail?12.7:11.85),t.name+(trail?' trail':''))
 desiredPitch=pitch=trail?.47:.31
 desiredZoom=zoom=trail?.91:.83
}
const frontierArt=createFrontiers(scene,{...flora,...frontier,...wilds,...depths},adventure,{go:goRealm,tell,travel:visitTrail})
function goRealm(i){
 if(i===-1)return home()
 if(room)leave()
 stop();releaseMount();showCast(false);firstWalk();brambles.clear()
 const site=realms[i]
 realmArt.enter(i)
 pos.set(site.x,site.level,site.z+site.approach)
 book=false;bookMix=airMix=0;storyboard.setAttribute('aria-pressed','false')
 storyboard.title='Switch to storybook camera (C)'
 yaw=desiredYaw=0;pitch=desiredPitch=i===0?.435:.684;zoom=desiredZoom=i===0?.64:.858
 angle=PI;tea=greeting=-10
 arrival();deck=site;displayMode()
}
function changeMode(){
 if(brambles.dead)return
 const peace=adventure.toggle()
 if(deck?.k===6)home()
 else if(deck?.k===8&&!peace)goRealm(realms.indexOf(deck))
 else brambles.reset()
 pack.sync()
 tell(peace?'Explore mode · No hostile monsters':'Adventure mode · Combat enabled')
}
const pack=journal(adventure,brambles,{stop,go:goRealm,mode:changeMode,visitTrail,canopyStart,
 findNPC:q=>{travelTo(q.x,q.z+.41,q.where);tell('Talk to '+q.name+' with E or tap the villager')},
 tonic(){if(brambles.hp<brambles.hearts&&adventure.drink())brambles.heal(3)},
 gearChanged:()=>{brambles.refresh();party.equip(adventure.current)}})
let flightSeconds=0

function life(dt){
 if(brambles.dead){
  if(time>=respawn){
   document.body.classList.remove('fallen');$('#veil').setAttribute('aria-hidden','true')
   home();tell('Back at Liberty Spring · Hearts restored')
  }
  return
 }
 if(aviation.ride&&!aviation.ride.ship&&night>.76){
  flightSeconds+=dt
  if(flightSeconds>=1){
   flightSeconds-=1
   const result=adventure.mark('flight')
   if(result)tell(result)
  }
 }
 pos.jump=motion.height
 if(time<queueSpell)fight('k',false)
 else if(battle.holding||keys.has('j'))fight('j')
 const state=brambles.update(pos,time,dt,!!motion.transit||!!motion.action||!!motion.glide||!!motion.climbing||!!motion.perch||!!room||!!deck&&deck.k!==6||!!aviation.ride,hits)
 const q=brambles.pose
 if(q){
  player.rotation.y=angle=q.aim
  party.strike(q)
 }
 battle.update(state,time);pack.sync()
 vital.hidden=!!room||!!aviation.ride||adventure.data.peace
 const hp=brambles.hp
 if(previousHealth!==hp||vital.childElementCount!==brambles.hearts){
  if(hp<previousHealth&&hp>0&&vital.childElementCount===brambles.hearts){
   stung=time+.27;msg.hidden=true
   if(!brambles.boss)tell('Hold J to attack · K magic · L dodge · X repel')
  }
  previousHealth=hp
  vital.setAttribute('aria-label',hp+' of '+brambles.hearts+' hearts')
  vital.innerHTML=Array.from({length:brambles.hearts},(_,i)=>i).map(i=>'<svg class="'+(i>=hp?'lost':'')+'" viewBox="0 0 24 24"><path d="M12 21 3 12C-3 4 7 0 12 6 17 0 27 4 21 12Z"/></svg>').join('')
 }
 document.body.classList.toggle('stung',stung>time)
 if(state==='death'){
  $('#veil').setAttribute('aria-hidden','false');stung=0;document.body.classList.remove('stung')
  stop();respawn=time+2;document.body.classList.add('fallen')
 }
}
function travelTo(x,z,title,walk=false,index=-1,t=null){
 atlas.close();if(room)leave()
 const aerial=aviation.ride||deck&&deck.k!==0
 stop();releaseMount();leaveDeck();liftOffset=airMix=0
 if(walk&&!aerial&&!motion.transit){displayMode();return navigate(x,z,index,title)}
 firstWalk()
 pos.set(x,t?.k===5?walkDeck(t,x,z):elevation(x,z),z)
 desiredYaw=yaw=0;desiredPitch=pitch=book?.456:.222;desiredZoom=zoom=book?1.018:.835;angle=PI
 if(t?.forest){
  book=false;bookMix=0;storyboard.setAttribute('aria-pressed','false')
  storyboard.title='Switch to storybook camera (C)'
  desiredPitch=pitch=t.kind===2?-.326:-.234;desiredZoom=zoom=.33
  desiredYaw=yaw=Math.atan2(t.x-t.x0,14)
 }
 if(t?.approach){
  book=false;bookMix=0;storyboard.setAttribute('aria-pressed','false')
  storyboard.title='Switch to storybook camera (C)'
  desiredYaw=yaw=t.k===0?.48:0
  desiredPitch=pitch=t.k===3?.154:t.k===0||t.k===4?.197:t.k===5?.393:.265
  desiredZoom=zoom=t.k===0?1.015:t.k===3?.91:t.k===4?.975:.785
 }
 arrival();if(t?.k===5)deck=t
 displayMode();brambles.clear();tell('Welcome to '+title)
}
function walkButton(attr,i,title){
 return aviation.ride||deck&&deck.k!==0?'':'<button data-'+attr+'="'+i+'" data-walk aria-label="Walk to '+title+'">Walk</button>'
}

function stop(){motion.reeling=false;queueSpell=0;battle.release();journey="";nextLeg=null;residents.release();setCruise(false);motion.vx=motion.vz=motion.speed=0;keys.clear();pointers.clear();route=[];way.hidden=true;destination=-1}
$('#help').onclick=()=>{stop();guide.showModal()}
$('#close').onclick=()=>guide.close()
$('#reset').onclick=home
function home(){
 releaseMount();deck=null;brambles.reset()
 if(room)leave()
 if(!book)viewMode()
 stop();deck=null;airMix=0;displayMode();desiredYaw=yaw=.242;angle=.29;desiredPitch=.508;desiredZoom=1.018;motion.height=motion.vy=motion.queue=0;pos.set(-.91,0,4.48);focus.copy(pos);arrival()
 bar.classList.remove('idle');msg.hidden=true;guide.close()
}
const selector=$('#choose'),list=$('#cast')
const titles=['Spring mage','Wandering merchant','Star keeper','Acorn knight','Original explorer']
function showCast(open){
 list.hidden=!open
 selector.setAttribute('aria-expanded',String(open))
}
function choose(i,remember=true){
 battle.select(i);party.select(i);party.equip(adventure.current)
 $('#current').textContent=roster[i]
 selector.setAttribute('aria-label','Choose character, currently '+roster[i])
 Array.from(list.children).forEach((btn,k)=>btn.setAttribute('aria-pressed',String(k===i)))
 showCast(false)
 if(remember){
  try{localStorage.setItem('mossvale.hero',roster[i])}catch{}
  if(!pace&&!route.length)angle=yaw
 }
}
roster.forEach((name,i)=>{
 const btn=document.createElement('button')
 btn.innerHTML='<i>'+ (i+1) +'</i><span>'+name+'<small>'+titles[i]+'</small></span>'
 btn.onclick=()=>{choose(i);selector.focus()}
 list.append(btn)
})
let selected=''
try{selected=localStorage.getItem('mossvale.hero')}catch{}
choose(Math.max(0,roster.indexOf(selected)),false)
selector.onclick=()=>showCast(list.hidden)
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#company'))showCast(false)})
window.addEventListener('blur',()=>{stop();if(aviation.ride)aviation.ride.goal=null})
atlas.addEventListener('keydown',e=>{
 if(e.key.toLowerCase()==='m'&&!e.repeat){e.preventDefault();atlas.close()}
})
window.addEventListener('keydown',e=>{
 if(brambles.dead||pack.visible||battle.open||atlas.open||guide.open||e.altKey||e.metaKey||e.ctrlKey)return
 const k=e.key.toLowerCase()
 if(k==='y'&&!e.repeat){sight.toggle();return}
 if(sight.open){
  if(k==='escape'){e.preventDefault();sight.cancel();return}
  if(k==='z'&&!e.repeat){sight.shoot();return}
  if(!['w','a','s','d','shift','y','z'].includes(k))sight.cancel()
 }
 if(!e.repeat&&(k==='i'||k==='b'||k==='p'||k==='h')){
  if(k==='p')changeMode()
  else if(k==='h'&&!adventure.data.peace)battle.display()
  else pack.open(k==='i'?0:3)
  return
 }
 if(['j','k','x','l'].includes(k)){
  if(k==='j')keys.add(k)
  if(!e.repeat)fight(k)
  return
 }
 if(k==='z'&&!e.repeat)hookLine()
 if(k==='v'&&!e.repeat)parkour()
 if(k==='q'&&motion.action)canopy.trail.release(motion,false)
 if(k==='r'&&!e.repeat)useCanopy()
 if(k==='q'&&motion.glide)keys.add('q')
 if(k==='t'&&!e.repeat)seek()
 if(aviation.ride&&(k==='q'||e.code==='Space')){e.preventDefault();keys.add(k);return}
 if(/^[1-5]$/.test(k)){if(!e.repeat)choose(Number(k)-1);return}
 if(!choices.hidden&&k==='escape'){openFlights(false);return}
 if(!list.hidden&&k==='escape'){showCast(false);selector.focus();return}
 if(!list.hidden&&k!=='tab'&&k!=='enter'&&k!==' ')showCast(false)
 if(e.code==='Space'&&e.target.closest?.('#company')&&!list.hidden)return
 if(e.target?.type==='range'&&k.startsWith('arrow'))return
 if(e.code==='Space'){
 e.preventDefault()
 if(!e.repeat){firstWalk();jump()}
 return
 }
 if(k==='escape'&&deck?.k===0){stop();leaveDeck();return}
 if(k==='escape'&&room){leave();return}
 if(k==='f'&&!e.repeat&&!room&&!motion.action&&!motion.glide&&!motion.climbing)setCruise(!cruise)
 if(k==='shift')keys.add(k)
 if(k==='g'&&!e.repeat)waveHello()
 if(k==='c'&&!e.repeat)viewMode()
 if(k==='m'&&!e.repeat)showMap()
 if(k==='e'&&!e.repeat)interact()
 if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){
 e.preventDefault();if(e.target.closest?.('#musicBox'))e.target.blur();setCruise(false);firstWalk();journey="";nextLeg=null;residents.release();keys.add(k);route=[];bar.classList.add('idle')
 }
})
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
const ray=new T.Raycaster(),ground=new T.Plane(new V(0,1,0),0)
function walkTo(e){
 if(motion.transit)return
 if(aviation.ride||brambles.dead||motion.action||motion.climbing||motion.glide)return
 ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera)
 if(deck){
 const q=ray.ray.intersectPlane(new T.Plane(new V(0,1,0),-pos.y),new V())
 if(q&&walkDeck(deck,q.x,q.z)!==null)navigate(q.x,q.z)
 else if(q&&deck.k===0)navigate(clamp(q.x,deck.x-9.21,deck.x+9.21),deck.z+2.11)
 return
 }
 if(room){
 const q=ray.ray.intersectPlane(ground,new V())
 if(q)navigate(clamp(q.x,-6.34,6.34),clamp(q.z,-4.79,4.79))
 return
 }
 if(motion.perch){
  const target=ray.ray.intersectPlane(new T.Plane(new V(0,1,0),-pos.y),new V())
  if(target){
   stop();firstWalk()
   route=[{x:target.x,z:target.z}]
   if(!motion.perch.town&&hypot(target.x-pos.x,target.z-pos.z)>2.8&&canopy.at(target.x,target.z,pos.y+1.65)?.s!==motion.perch)jump()
  }
  return
 }
 // Tap the visible top of a nearby platform to aim a normal jump.
 for(const o of blocks){
  if(!o.top||hypot(pos.x-o.x,pos.z-o.z)>2.9||o.top>pos.y+1.30)continue
  const hit=ray.ray.intersectPlane(new T.Plane(new V(0,1,0),-o.top),new V())
  if(!hit||!covers(o,hit.x,hit.z))continue
  stop();firstWalk();route=[{x:o.x,z:o.z}];jump();return
 }
 const actor=residents.select(ray.ray)
 if(actor){
 const p=actor.root.position,dist=hypot(pos.x-p.x,pos.z-p.z)
 if(dist<2.94)talk(actor)
 else{
 const f=1.42/dist
 navigate(p.x+(pos.x-p.x)*f,p.z+(pos.z-p.z)*f)
 }
 return
 }
 let to=null
 for(let d=.35;d<169;d+=.46){
 const p=ray.ray.at(d,new V())
 if(p.y<=elevation(p.x,p.z)){
 let lo=d-.46,hi=d
 for(let i=0;i<9;i++){
 const mid=(lo+hi)*.5;ray.ray.at(mid,p)
 if(p.y<=elevation(p.x,p.z))hi=mid;else lo=mid
 }
 to=p;break
 }
 }
 let nearest=Infinity,place=-1
 places.forEach(([name,label,a,b,x,y,z,s],i)=>{
 const hit=ray.ray.intersectSphere(new T.Sphere(new V(x,y,z),s),new V())
 if(hit&&camera.position.distanceTo(hit)<nearest){
 nearest=camera.position.distanceTo(hit);to=new V();to.set(a,0,b);place=i
 }
 })
 for(const t of nearby(pos.x,pos.z,122))for(const h of t.houses){
 const p=ray.ray.intersectSphere(new T.Sphere(new V(h.x,t.y+(h.keep?4:2.2),h.z),h.keep?4:2.64),new V())
 if(p&&camera.position.distanceTo(p)<nearest){
 nearest=camera.position.distanceTo(p);place=-1;to=new V(h.x,0,h.z+(h.keep?3.1:3.32))
 }
 }
 if(to)navigate(to.x,to.z,place)
}
function spacing(){let [a,b]=pointers.values();return max(1,hypot(a.x-b.x,a.y-b.y))}
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY})
 moved=pointers.size>1;if(moved)span=spacing()
}
canvas.onpointermove=e=>{
 let p=pointers.get(e.pointerId);if(!p)return
 let dx=e.clientX-p.x,dy=e.clientY-p.y
 p.x=e.clientX;p.y=e.clientY
 if(room){if(hypot(p.x-p.startX,p.y-p.startY)>6)moved=true;return}
 if(pointers.size>=2){let d=spacing();desiredZoom=clamp(desiredZoom*span/d,.228,1.68);span=d}
 else if(moved||hypot(p.x-p.startX,p.y-p.startY)>5){
 if(cruise)route=[]
 moved=true;desiredYaw-=dx*.005;desiredPitch=clamp(desiredPitch+dy*.0035,(deck||aviation.ride) ? .065 : -1.44,1.04)
 }
}
canvas.onpointerup=e=>{if(!moved&&pointers.has(e.pointerId))walkTo(e);pointers.delete(e.pointerId)}
canvas.onpointercancel=e=>pointers.delete(e.pointerId)
canvas.onwheel=e=>{e.preventDefault();if(room)return;desiredZoom=clamp(desiredZoom*Math.exp(e.deltaY*.00084),.228,1.68)}
canvas.oncontextmenu=e=>e.preventDefault()
function waveHello(){stop();angle=yaw;greeting=time;petting=false}
 $('#wave').onclick=waveHello
 $('#jump').onclick=()=>{firstWalk();jump()}
$('#portrait').onclick=()=>{
 const close=desiredZoom<=.34
 desiredYaw=close?Math.round(yaw/tau)*tau:player.rotation.y+Math.round((yaw-player.rotation.y)/tau)*tau-.135
 desiredZoom=close?1.018:.244;desiredPitch=close?(book?.492:.235):.103
}
const pressed=(a,b)=>+(keys.has(a)||keys.has(b))
function leaveClimb(){
 if(!motion.climbing?.route)return
 motion.climbing=null;motion.support=false
 const base=deck?deck.level:elevation(pos.x,pos.z)
 motion.height=max(.03,pos.y-base)
 pos.y=base;motion.vy=1.25
}
const motion={run:0,vx:0,vz:0,speed:0,height:0,vy:0,land:0,queue:0,turn:0}
function jump(){
 if(guide.open||atlas.open||brambles.dead)return
 if(motion.transit){
  motion.transit=null
  const h=elevation(pos.x,pos.z)
  motion.height=max(0,pos.y-h);pos.y=h
  toggleGlider();return
 }
 if(motion.climbing){if(motion.climbing.route)toggleGlider();return}
 if(motion.action){
  if(motion.action.kind==='swing')toggleGlider()
  else if(motion.action.kind==='hang')canopy.trail.pull(pos,motion)
  else canopy.trail.release(motion)
  return
 }
 if(!room&&(!deck||[0,5,7].includes(deck.k))&&(motion.height>.015||motion.glide)){
  toggleGlider();return
 }
 if(motion.height<.001||motion.vy< -4)motion.queue=.139
 bar.classList.add('idle')
}
function move(dt){
 const m=motion
 if(m.transit){
  const a=m.transit
  player.rotation.y=angle=treeRide(pos,m,dt)
  pose(time,phase,0,0,0,0,false,0)
  if(a.kind==='zip')party.parkour({kind:'hang'},time)
  else{
   party.climb(a.t*4)
   if(!m.transit&&a.up)desiredPitch=.29
  }
  party.blend(m,dt)
  m.clearance=1;focus.lerp(pos,1-Math.exp(-13*dt))
  return
 }
 const horizontal=pressed('d','arrowright')-pressed('a','arrowleft'),vertical=cruise?-1:pressed('s','arrowdown')-pressed('w','arrowup')
 let dx=horizontal*cos(yaw)+vertical*sin(yaw),dz=-horizontal*sin(yaw)+vertical*cos(yaw)
 // Continuous walking borrows the map planner near the village and courtyards.
 if(cruise&&!route.length&&!m.glide&&!m.climbing){
  if(!clearLine(pos,{x:pos.x+dx*2.1,z:pos.z+dz*2.1})){
   for(let length of [24,38,53,71,95]){
    const u=pos.x+dx*length,v=pos.z+dz*length
    if(!hits(u,v,.35)){route=pathTo(u,v);break}
   }
  }
 }
 const automatic=route.length>0
 if(automatic){dx=route[0].x-pos.x;dz=route[0].z-pos.z}
 if(m.climbing)dx=dz=0
 const d=hypot(dx,dz),speed=m.glide?14:m.perch?(keys.has("shift")?10:5.35):room?3.72:keys.has("shift")||cruise||automatic&&hypot(pos.x,pos.z)>29?8.9:4.45,oldX=pos.x,oldZ=pos.z
 const easing=1-Math.exp(-(d>.001?9.5:13)*dt)
 const zone=deck?.k||0,active=m.action
 if(active){
  angle=canopy.trail.step(pos,m,dt,dx,dz,zone?()=>deck.level:elevation,zone,m.reeling||keys.has('shift'))
  dx=dz=0
 }else if(m.air>0&&m.height&&!m.glide&&!m.climbing){
  m.air=max(0,m.air-dt)
  m.vx+=(dx*9-m.vx)*dt*1.32;m.vz+=(dz*9-m.vz)*dt*1.32
  dx=m.vx*dt;dz=m.vz*dt
 }else if(m.glide){
  steer(m,yaw,dx,dz,dt,keys.has('shift'),keys.has('q'))
  dx=m.vx*dt;dz=m.vz*dt
 }else if(automatic){
 let goal=route.length===1?min(speed,Math.sqrt(25*d)):speed
 m.speed+=(goal-m.speed)*easing
 const amount=min(d,max(.34,m.speed)*dt)
 dx=d>1e-6?dx*amount/d:0;dz=d>1e-6?dz*amount/d:0
 m.vx=dx/dt;m.vz=dz/dt
 }else{
 const k=speed/max(1,d)
 m.vx+=(dx*k-m.vx)*easing;m.vz+=(dz*k-m.vz)*easing
 if(!d&&hypot(m.vx,m.vz)<.025)m.vx=m.vz=0
 m.speed=hypot(m.vx,m.vz)
 dx=m.vx*dt;dz=m.vz*dt
 }
 // Center a sideways crossing before it reaches the narrow rope span.
 if(deck?.k===0&&!automatic&&abs(dx)>.0001&&abs(dx)>abs(dz)*2.5&&pos.z>deck.z+1.15){
  dz+=(deck.z+2.11-pos.z)*(1-Math.exp(-8.5*dt))
 }
 if((!deck||deck.k===7)&&m.boost&&(!automatic||!deck)&&dz<0&&(!automatic||dz< -7.07*dt))dz=-7.07*dt
 if(hypot(dx,dz)>.00001){
 angle=Math.atan2(dx,dz)
 const feet=pos.y+m.height
 function clear(x,z){
  if(!deck&&!room&&(canopy.blocked(x,z,0,feet)||canopy.towns?.blocked(x,z,feet)))return false
  if(zone===5&&(m.perch||m.height)&&hypot(x-deck.x+5,z-deck.z+1)<1.4)return true
  if(!deck&&!room&&(m.perch||m.height>.01||m.climbing?.route)){
   if(canopy.at(x,z,feet,m.perch?.46:.15))return true
   if(feet>elevation(x,z)+1.52&&!canopy.at(x,z,Infinity))return true
  }
  return !hits(x,z,0,feet)
 }
 if(clear(pos.x+dx,pos.z+dz)){pos.x+=dx;pos.z+=dz}
 else{
 if(clear(pos.x+dx,pos.z))pos.x+=dx
 if(clear(pos.x,pos.z+dz))pos.z+=dz
 }
 }
 const rail=m.perch
 if(rail?.town&&rail.side&&!m.height&&!m.vy&&rail.along(pos)>0&&rail.along(pos)<1){
  const side=rail.side(pos),push=side-clamp(side,-.84,.84)
  pos.x+=rail.dir.z*push;pos.z-=rail.dir.x*push
 }
 const traveled=hypot(pos.x-oldX,pos.z-oldZ)
 if(automatic&&hypot(pos.x-route[0].x,pos.z-route[0].z)<.001){
 route.shift()
 if(!route.length)m.vx=m.vz=m.speed=0
 }else if(automatic&&traveled===0){
 const end=route.at(-1);route=pathTo(end.x,end.z)
 }
 marker.visible=!cruise&&!!route.length
 m.land*=Math.exp(-10*dt)
 if(active){
  if(zone===5&&hypot(pos.x-deck.x,pos.z-deck.z)>8.15){pos.x=oldX;pos.z=oldZ;canopy.trail.release(m,false)}
  if(zone===7&&walkDeck(deck,pos.x,pos.z)===null){
   const r=hypot(pos.x-deck.x,pos.z-deck.z)
   if(r>33.84){pos.x=oldX;pos.z=oldZ;canopy.trail.release(m,false)}
  }
 }else if(m.climbing?.route){
  const ledge=m.climbing.route
  climbStep(pos,m,dt)
  if(!m.climbing)angle=Math.atan2(ledge.dx,ledge.dz)
 }else if(zone===7){
  gardenStep(pos,m,dt,m.clock,canopy.at(pos.x,pos.z,pos.y+m.height,.22,7))
 }else if(zone===5&&(m.perch||m.height||m.vy)){
  const hit=canopy.at(pos.x,pos.z,pos.y+m.height,.2,5)
  groundStep(pos,m,dt,deck.level+.05,[],hit)
  if(!m.height&&!m.perch&&walkDeck(deck,pos.x,pos.z)===null){
   pos.set(deck.x-5,deck.level+.05,deck.z+.25)
  }
 }else if(m.climbing?.q){
  const a=m.climbing,q=a.q
  a.t=min(1,a.t+dt/1.2)
  pos.set(a.x+(q.x-a.x)*a.t,a.y+(q.y+4.97-a.y)*T.MathUtils.smoothstep(a.t,0,1),a.z+(q.z-6.4-a.z)*a.t)
  m.queue=m.vx=m.vz=0
  if(a.t>=1){m.climbing=null;m.support=true}
 }else if(!room&&!deck){
  liftOffset*=Math.exp(-4.61*dt)
  if(abs(liftOffset)<.001)liftOffset=0
  const ground=elevation(pos.x,pos.z)+liftOffset+(abs(pos.x)<17?.112*(1-T.MathUtils.smoothstep(abs(pos.z-13.55),2.27,2.53)):0)
  const ledge=(m.perch||m.height||m.support)?canopy.at(pos.x,pos.z,pos.y+m.height,m.perch?.46:.15):null
  const high=m.perch||m.height>0
  groundStep(pos,m,dt,ground,blocks,ledge)
  if(high&&!m.height&&!m.support&&hits(pos.x,pos.z)){
   for(let i=1;i<=600;i++){
    const r=Math.sqrt(i)*.42,x=pos.x+sin(i*2.4)*r,z=pos.z+cos(i*2.4)*r
    if(!hits(x,z,.05)){pos.set(x,elevation(x,z),z);break}
   }
  }
 }else{
 if(m.queue>0&&m.height===0){m.vy=7.21;m.queue=0;m.land=0}
 m.queue=max(0,m.queue-dt)
 if(m.height>0||m.vy>0){
 m.height+=m.vy*dt-9.86*dt*dt;m.vy-=19.72*dt
 if(m.height<=0){m.vy=m.height=0;m.land=1}
 }
 liftOffset*=Math.exp(-4.61*dt)
 if(abs(liftOffset)<.001)liftOffset=0
 pos.y=room ? .08 : liftOffset+(deck?walkDeck(deck,pos.x,pos.z):elevation(pos.x,pos.z))+(abs(pos.x)<17 ? .112*(1-T.MathUtils.smoothstep(abs(pos.z-13.55),2.27,2.53)):0)
 }
 if(!m.height)m.air=0
 if(m.lastHook&&m.clock>m.rehook)m.lastHook=null
 if(!room&&!active&&!m.climbing&&!m.glide&&!automatic&&m.height>.15&&m.vy<0&&
    !(m.lock>m.clock)&&(!deck||zone===7||zone===5)&&keys.has('shift')){
  const f=canopy.trail.face(pos,m,zone)
  if(f&&f.h-pos.y-m.height<=1.62&&f.nx*m.vx+f.nz*m.vz<-.32)canopy.trail.hang(pos,m,f)
 }
 const da=angle-player.rotation.y,turn=Math.atan2(sin(da),cos(da))
 player.rotation.y+=turn*(1-Math.exp(-12*dt))
 m.turn+=(clamp(turn,-1,1)-m.turn)*(1-Math.exp(-9*dt))
 pace+=(min(1,traveled/dt/speed)-pace)*(1-Math.exp(-13*dt))
 m.run=(m.run||0)+(T.MathUtils.smoothstep(m.speed,4.5,8.8)-(m.run||0))*(1-Math.exp(-8*dt))
 phase=(phase+traveled*(2.62-.79*m.run))%(tau*40)
 pose(time,phase,m.climbing?1:pace,m.height,m.vy,m.land,typeof tea==='number'&&time-tea<3.6&&pace<.2,m.turn,typeof greeting==='number'?time-greeting:5,typeof petting!=='undefined'&&petting,m.run)
 if(m.climbing)party.climb(m.climbing.t)
 if(m.action)party.parkour(m.action,time)
 if(m.glide)party.glide(time,m.glide.roll)
 party.blend(m,dt)
 // Follow the ground point, keeping the horizon stable through the jump.
 m.clearance=(m.clearance||0)+((m.action||m.climbing||m.perch||m.glide||m.height>1.45?1:0)-(m.clearance||0))*(1-Math.exp(-10*dt))
 const follow=1-Math.exp(-(m.action?11:m.glide?8.1:5.8)*dt)
 const eye=pos.y+m.height
 const start=focus.y
 focus.lerp(pos,follow)
 focus.y=start+follow*(eye-start)
 if(!m.height&&focus.distanceTo(pos)<.003)focus.copy(pos)
}
const creamCup=party.cup
mesh(creamCup,pole,cream,0,0,0,.148,.2,.148)
mesh(creamCup,pole,0xa65422,0,.102,0,.125,.012,.125)
const dots=[]
for(let i=0;i<85;i++){
 let p=mesh(scene,rock,new T.MeshBasicMaterial({color:0xffef86}),rnd(25),.38+r()*3,rnd(24),.04)
 dots.push([p,p.position.clone()])
}
const flies=[]
for(let i=0;i<11;i++){
 const b=group(scene),c=pick([0xff9236,0xfff1a0,0x78f4fe,0xffb4c4])
 for(let s of [-1,1]){let w=group(b);mesh(w,ball,c,.085*s,0,0,.1,.024,.136)}
 flies.push([b,rnd(19),rnd(14)])
}
// White caps follow feet across the shallow country rivers.
const wakes=[]
let lastStep=-1
for(let j=0;j<6;j++){
 const ring=mesh(scene,new T.RingGeometry(.868,1,28),new T.MeshBasicMaterial({color:0xfffdea,transparent:true,depthWrite:false}),0,0,0)
 ring.rotation.x=-PI/2;ring.visible=false;wakes.push({ring,t:-4})
}
let greeting=-5,petting=false
const daySky=new T.Color(0xfff9ed),blueSky=new T.Color(0x98b0ff),dayFog=new T.Color(0xc8e6ed),blueFog=new T.Color(0x89779f)
function animate(dt){
 trailFlags.forEach((flag,j)=>{
  const [x,z]=peaks[j],y=elevation(x,z)+(visit.has(j+14)?3.22:1.45)
  flag.position.y+=(y-flag.position.y)*(1-Math.exp(-6*dt))
  flag.rotation.y=.12*sin(time*2.1+j)
  flag.position.z=z-.92*sin(flag.rotation.y)
 })
 night=clamp(night+(dusk?dt:-dt)*.82,0,1)
 sky.color.copy(daySky).lerp(blueSky,night);sky.intensity=1.68-night*.97
 sun.intensity=2.21-1.74*night
 sun.color.setRGB(1,.848-.43*night,.574-.356*night)
 scene.fog.color.copy(dayFog).lerp(blueFog,night)
 scene.background.copy(scene.fog.color);renderer.night=night;
 if(!deck&&!room&&pace>.11&&motion.height<.09&&time-lastStep>.23&&waterLevel(pos.x,pos.z)===1.79){
 const wake=wakes.shift()
 wake.t=lastStep=time;wake.ring.position.set(pos.x,2.046,pos.z);wakes.push(wake)
 }
 for(const {t,ring} of wakes){
 const age=time-t
 ring.visible=age<1.09
 if(ring.visible){ring.scale.setScalar(.167+age*.95);ring.material.opacity=.7*(1-age/1.09)}
 }
 animateFalls(time);breeze(time);sails.rotation.z+=dt*(.32+3.17*max(0,1-(time-gust)/7))
 paper.visible=time-flight<5
 if(paper.visible){let t=time-flight;paper.position.set(-8+2.35*t,1.79+t*1.41,21.54-2.91*t);paper.rotation.set(.32,-.68,.41*sin(3*t))}

 buddies.forEach(([b,visitor,x,z],i)=>{
 b.position.x=x+.41*sin(time*.79+i*37);b.position.z=z+.29*cos(time*.82+i)
 if(i===3&&time-buns<8){
 let u=min(1,(time-buns)*.73,(8-time+buns)*.84)
 b.position.x+=(13.92-b.position.x)*u;b.position.z+=(7.87-b.position.z)*u
 }
 visitor.position.y=.14*abs(sin(3.2*time+i));visitor.rotation.z=.124*sin(time*3+i)
 b.rotation.y=sin(time*.53+i)*.61
 })
 smoke.forEach((m,i)=>{
 let a=(time*.157+i/8)%1
 m.position.set(18.28+a*1.24,6.13+a*2.89,-7.22+sin(a*6)*.22)
 m.scale.setScalar(.12+a*.62);m.material.opacity=.47*(1-a)
 })
 clapper.position.x=-15.27+sin((time-bell)*12)*max(0,1-(time-bell)*.38)*.3
 creamCup.visible=time-tea<3.6&&pace<.2

 dots.forEach(([p,o],i)=>{
 let a=min(time-wish,time-bell,time-cat,time-gust),origin=cat>max(bell,wish)?[-17,-4.6]:wish>bell?[X,-3.3]:[-15.27,5.28];if(gust>max(wish,bell,cat))origin=[7,20.88]
 if(a<4&&i<44){
 let d=.4+a*(.35+(i%6)*.125)
 p.position.set(origin[0]+cos(i*23+a)*d,.49+a*(.42+(i%9)*.15),origin[1]+sin(i*23+a)*d)
 p.scale.setScalar(.086*(1-a/4))
 }else{
 const u=o.x+sin(time*.44+i),v=o.z+cos(time*.56+i)
 const x=u+25*Math.round((pos.x-u)/25),z=v+24*Math.round((pos.z-v)/24)
 p.position.set(x,o.y+.28*sin(time+i*5)+(hypot(x,z)>30?elevation(x,z):0),z)
 p.scale.setScalar((.023+.033*night)*(.64+.36*sin(time*2+i)))
 }
 })
 flies.forEach(([b,x,z],i)=>{
 const u=x+cos(time*.76+i)*1.71+30*Math.round((pos.x-x)/30),v=z+sin(time*.98+i)*1.38+29*Math.round((pos.z-z)/29)
 b.position.set(u,elevation(u,v)+.89+sin(time*2+i)*.34,v)
 b.scale.setScalar(1-T.MathUtils.smoothstep(hypot(pos.x-u,pos.z-v),9,13.4));b.visible=b.scale.x>.005
 b.rotation.y=-time*.77-i
 b.children[0].rotation.z=.34+sin(time*17+i);b.children[1].rotation.z=-b.children[0].rotation.z
 })
}
// Select nearby wicks in view space. New districts supply their own positions.
const wickList=Array.from({length:10},()=>new V()),localPoint=new V()
function updateLanterns(){
 let count=0
 if(room||night>.001){
  const data=(room?.scene??scene).userData
  const lit=[]
  for(const point of [...(data.wicks||[]),...(data.countryWicks||[]),...(data.wonderLights||[]),...(data.treeLights||[]),...(data.islandLights||[])]){
   localPoint.copy(point).applyMatrix4(camera.matrixWorldInverse)
   if(localPoint.z>-.26||-localPoint.z>camDistance+42)continue
   if(abs(localPoint.x)*camera.projectionMatrix.elements[0]>-localPoint.z+4)continue
   lit.push(point)
  }
  lit.sort((a,b)=>a.distanceToSquared(pos)-b.distanceToSquared(pos))
  for(const p of lit.slice(0,wickList.length))wickList[count++].copy(p).applyMatrix4(camera.matrixWorldInverse)
 }
 renderer.wickList=wickList;renderer.wickCount=count
}
// Depth discontinuities give the landscape fine ink contours.
let composite=null
if(gpu){
 const layer=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),samples:0})
 const screen=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const dims=new T.Vector2()
 const mat=new T.ShaderMaterial({
 uniforms:{wicks:{value:wickList},litCount:{value:0},skyline:{value:paints.skyline},axes:{value:new T.Matrix3()},lens:{value:new T.Vector2()},mood:{value:new T.Vector4()},base:{value:layer.texture},depthMap:{value:layer.depthTexture},px:{value:new T.Vector2()},clip:{value:new T.Vector2(camera.near,camera.far)}},
 vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 st;
 uniform sampler2D base, depthMap, skyline;
 uniform mat3 axes;
 uniform vec2 lens;
 uniform vec4 mood;
 uniform vec3 wicks[10];
 uniform int litCount;
 vec3 panorama(vec3 ray,float dusk){
   float u=abs(fract(.25+atan(ray.x,-ray.z)/3.14159265)*2.-1.);
   vec3 day=texture2D(skyline,vec2(u,clamp(ray.y*1.63+.047,.002,.998))).rgb;
   float veil=1.-smoothstep(-.045,.064,ray.y);
   vec3 sunset=day*vec3(.34,.174,.409)+vec3(.366,.104,.052)*(1.-smoothstep(.0,.235,ray.y));
   vec3 mist=mix(vec3(.57,.802,.88),vec3(.25,.187,.346),dusk);
   return mix(mix(day,sunset,dusk),mist,.926*veil);
 }
 uniform vec2 px,clip;
 float dist(vec2 uv){return clip.x*clip.y/(clip.y-texture2D(depthMap,uv).r*(clip.y-clip.x));}
 void main(){
  float d=dist(st);
  float dusk=mood.x, outside=mood.z;
  vec3 ray=normalize(axes*vec3((st*2.-1.)*lens,-1.));
  float backlight=clamp(dot(ray,normalize(vec3(-.69,.42,.48))),0.,1.);
  float haze=1.-exp(-max(0.,d-mood.y-3.)*.021);
  float altitude=1.-smoothstep(.01,.24,ray.y);
  float flare=pow(backlight,6.);
  vec3 tint=mix(vec3(.89,.906,.75),vec3(.502,.239,.283),dusk);
  float edge=max(max(dist(st+vec2(px.x,0.)),dist(st-vec2(px.x,0.))),max(dist(st+vec2(0.,px.y)),dist(st-vec2(0.,px.y))))-d;
  vec3 col=texture2D(base,st).rgb;
  // Keep all five silhouettes in focus. Reject nearer taps along the outline.
  float portrait=outside*(1.-smoothstep(9.5,16.,mood.y))*smoothstep(-.16,.06,axes[2].y);
  float blur=portrait*smoothstep(2.1,12.,d-mood.y);
  if(blur>.01){
   vec3 accum=col;float weight=1.;
   for(int i=1;i<=12;i++){
    float a=float(i)*2.39996;
    vec2 at=st+vec2(px.x/px.y,1.)*vec2(cos(a),sin(a))*(.00151*sqrt(float(i))*blur);
    float k=smoothstep(1.9,3.,dist(at)-mood.y);
    accum+=texture2D(base,at).rgb*k;weight+=k;
   }
   col=accum/weight;
  }
  edge*=1.-.96*blur;
  col*=mix(vec3(1.),vec3(.238,.362,.396),smoothstep(.005,.026,edge/d)*(1.-.74*smoothstep(52.,132.,d)));
  vec3 halo=vec3(0.);
 for(int i=0;i<6;i++){
 float angle=float(i)*1.047198;
 vec3 light=texture2D(base,st+px*7.*vec2(cos(angle),sin(angle))).rgb;
 halo+=max(light-.68,vec3(0.));
 }
 col+=halo*mix(vec3(.042,.035,.019),vec3(.075,.044,.025),max(dusk,1.-outside));
 float lum=dot(col,vec3(.23,.66,.11));
 col*=mix(vec3(.902,.979,1.086),vec3(1.072,1.032,.954),smoothstep(.072,.655,lum));
 if(outside>.5){
  if(d>clip.y-.5)col=panorama(ray,dusk);
  else{
   // Low mist collects behind the focus plane. The narrow warm bands
   // use the world-space light direction to stay fixed during an orbit.
   vec3 q=cross(ray,normalize(vec3(-.62,1.,.43)));
   float stripe=dot(q,vec3(.8,.3,.86));
   float gap=.5+.24*sin(24.*stripe+mood.w*.073)+.17*sin(55.*stripe+.25)+.09*sin(113.*stripe);
   float mist=haze*(.096+.157*altitude);
   col=mix(col,mix(vec3(.446,.721,.872),vec3(.222,.154,.32),dusk),mist);
   col+=tint*(.12+.38*haze)*smoothstep(.491,.95,gap)*(.088+.165*st.y)*(1.-.7*dusk);
  }
  col+=tint*flare*(.064+haze*.28);
 }else{
  col+=vec3(.045,.019,.004)*smoothstep(.19,.74,lum);
 }
 vec3 viewPoint=vec3((st*2.-1.)*lens,-1.)*d;
 float pool=0.;
 for(int i=0;i<10;i++){
  if(i>=litCount)break;
  vec3 delta=viewPoint-wicks[i];
  float falloff=max(0.,1.-dot(delta,delta)*(outside>.5?.071:.33));
  vec2 angle=(st*2.-1.)*lens*wicks[i].z+wicks[i].xy;
  float haloFalloff=max(0.,1.-dot(angle,angle)*(outside>.5?.52:1.59));
  float glow=haloFalloff*haloFalloff*smoothstep(-.66,-.14,-delta.z);
  pool+=(.67*glow+.33*falloff*falloff)*(.956+.044*sin(mood.w*4.+float(i)));
 }
 col+=pool*vec3(1.,.462,.108)*mix(.41,dusk,outside);
 vec2 off=st-.5;
 col*=1.-.179*smoothstep(.063,.48,dot(off,off));
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  col=col*vec3(.987,.979,.953)+vec3(.005,.006,.011)+grain*(.008+col*.039);
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`
 })
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
 composite=()=>{
 renderer.getDrawingBufferSize(dims)
 if(layer.width!==dims.x||layer.height!==dims.y){
 layer.setSize(dims.x,dims.y);mat.uniforms.px.value.set(1/dims.x,1/dims.y)
 }
 mat.uniforms.litCount.value=renderer.wickCount
 mat.uniforms.axes.value.setFromMatrix4(camera.matrixWorld)
 mat.uniforms.lens.value.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5])
 mat.uniforms.mood.value.set(room?0:night,camDistance,room?0:1,time)
 renderer.setRenderTarget(layer);renderer.render(room?.scene??scene,camera);renderer.setRenderTarget(null);renderer.render(screen,cam)
 }
}

const sight=makeSight(canvas,canopy,camera,pos,motion,()=>deck?.k||0,()=>canSoar()&&!guide.open&&!atlas.open&&!pack.visible&&!battle.open,hookLine)
let last=0,shadowRegion=""
function loop(now){
 let dt=last?min(gpu?.084:.25,(now-last)/1000):1/60;last=now
 if(guide.open||atlas.open||battle.open||pack.visible){sight.cancel();requestAnimationFrame(loop);return}
 if(sight.open)dt*=.32
 time+=dt;paints.clock.value=time
 if(!brambles.dead)for(let t=dt;t>.00001;t-=1/90){
  const d=min(t,1/90)
  motion.clock=time-t+d
  if(aviation.ride)flyStep(d)
  else move(d)
 }
 life(dt)
 realmArt.update(pos,time,night,deck,room)
 frontierArt.update(pos,time,night,!!room||!!deck,aviation.ride?null:motion)
 fauna.update(pos,time,night,!!room||!!brambles.boss||deck?.k===8)
 if(!room){
 if(nextLeg&&!route.length)navigate(...nextLeg)
 stream(pos.x,pos.z);countryside(pos.x,pos.z,time);towns.update(pos,motion);friend=residents.update(pos,time,dt);sights.update(pos,time,night,aviation.ride);aviation.update(pos,time,night)
 }
 if(gpu&&!room){
 const stand=localGrove(pos.x,pos.z)
 groveCenter.set(stand?.x0??1e6,stand?.z0??1e6)
 const x=Math.round(pos.x/16)*16,z=Math.round(pos.z/16)*16,key=x+','+z
 if(shadowRegion!==key){
 shadowRegion=key
 const y=elevation(x,z)
 sun.target.position.set(x,y,z);sun.position.set(x-24,y+42,z+18)
 renderer.shadowMap.needsUpdate=true
 }
 }
 canopy.update(pos,!!room||!!deck&&deck.k!==0)
 drawLotus(motion,time,adventure.hero)
 promptNearby();animate(dt)
 locate(dt);drawLine(camera,pos,motion,sight.open?motion.action?.a:lineTarget,time);sight.draw();battle.project(camera);if(!gpu)renderer.duel=deck?.k===6;renderer.playerX=pos.x;renderer.playerZ=pos.z;updateLanterns();scene.fog.near=camDistance+12;scene.fog.far=camDistance+148;if(composite)composite();else renderer.render(room?.scene??scene,camera)
 requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
// Cut a small opening in foreground scenery when it would hide the traveler.
const heroView=new V(),groveCenter=new T.Vector2(1e6,1e6)
if(gpu){
 solid.onBeforeCompile=shader=>{
 shader.uniforms.heroView={value:heroView}
 shader.uniforms.washTexture={value:pigment};shader.uniforms.palette={value:swatches}
 shader.vertexShader='varying float canopyFade; uniform vec3 heroView;\n'+shader.vertexShader.replace('#include <project_vertex>',`
 #include <project_vertex>
 canopyFade=1.;
 #if defined(USE_INSTANCING) && !defined(KEEP_SURFACE)
 vec3 center = (modelViewMatrix * instanceMatrix[3]).xyz;
 #ifndef GIANT
 if(instanceMatrix[3].y > 3.25 && center.z < 0.) {
   vec2 edge = (center.xy / center.z - heroView.xy / heroView.z) * heroView.z;
   canopyFade=1.-smoothstep(1.62,4.12,center.z-heroView.z)*(1.-smoothstep(7.,31.,dot(edge,edge)));
 }
 #endif
 #endif
 `)
 shader.fragmentShader='varying float canopyFade; uniform sampler2D washTexture,palette; uniform vec3 heroView;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
 #include <clipping_planes_fragment>
 vec3 eyePoint = -vViewPosition;
 vec2 delta = (eyePoint.xy/eyePoint.z - heroView.xy/heroView.z)*heroView.z;
 #ifndef KEEP_SURFACE
 float veil=1.-smoothstep(.47,1.64,eyePoint.z-heroView.z)*(1.-smoothstep(2.36,9.9,dot(delta,delta)));
 #ifdef GIANT
 float cover=(1.-smoothstep(51.,73.,length(((eyePoint-heroView)*mat3(viewMatrix)).xz)))*veil;
 #else
 float cover=veil*canopyFade*(1.-smoothstep(51.,73.,distance(eyePoint,heroView)));
 #endif
 if(cover<.999 && cover<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;
 #endif
 vec3 wp=eyePoint*mat3(viewMatrix)+cameraPosition;
 vec2 paperUV=wp.xy+wp.z*vec2(.47,-.73);
 float brush=(texture2D(washTexture,paperUV*.19).r-.5)*.32+(texture2D(washTexture,paperUV*.61).r-.5)*.19;
 #ifdef GIANT
 float pool=texture2D(washTexture,wp.xz*.05+wp.y*vec2(.041,-.018)).r;
 #ifdef PARASOL
 diffuseColor.rgb*=mix(vec3(.82,.94,.91),vec3(1.13,1.08,.97),smoothstep(.32,.65,pool));
 #else
 diffuseColor.rgb*=mix(vec3(.48,.68,.8),vec3(1.28,1.16,.95),smoothstep(.42,.55,pool+brush*.7));
 #endif
 #endif
 diffuseColor.rgb*=1.+brush*vec3(1.15,.84,.64);
 #ifdef SWATCH
 #if SWATCH == 1
 vec2 puv=vec2(wp.x+.514*wp.z,-wp.y-.291*wp.z)/7.29;
 #elif SWATCH == 2
 vec2 puv=(wp.xz+vec2(.34,-1.)*wp.y)/2.12;
 #elif SWATCH == 3
 vec2 puv=wp.xz/7.14;
 #else
 vec2 puv=vec2(wp.x+wp.z,-wp.y)/4.9;
 #endif
 vec2 cell=vec2(mod(float(SWATCH)-1.,2.),floor((float(SWATCH)-1.)*.5));
 vec2 sampleUV=(cell+.018+.964*fract(puv))*.5;
 vec3 layer=texture2D(palette,vec2(sampleUV.x,1.-sampleUV.y)).rgb;
 #endif
 `)
 shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 #ifdef SWATCH
 #if SWATCH == 1
 diffuseColor.rgb*=mix(vec3(1.),clamp(layer/vec3(.30,.622,.4),vec3(.26),vec3(2.)),.194);
 #else
 diffuseColor.rgb=mix(diffuseColor.rgb,layer,.72);
 #endif
 #endif
 `).replace('#include <opaque_fragment>',`
 vec3 lightDir=mat3(viewMatrix)*normalize(vec3(-.56,1.,.47));
 float lit=dot(normal,lightDir);
 float band=smoothstep(.206,.296,lit+.09*brush),glow=smoothstep(.74,.904,lit);
 float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
 float rim=pow(1.-facing,3.)*smoothstep(.09,.46,lit);
 vec3 cel=diffuseColor.rgb*mix(vec3(.298,.526,.71),vec3(1.083,1.018,.855),band);
 cel+=glow*vec3(.159,.121,.078)*diffuseColor.rgb;
 cel+=rim*vec3(.162,.158,.102)*sqrt(diffuseColor.rgb);
 float sunlit=smoothstep(.155,.823,max(outgoingLight.g,outgoingLight.r)/max(.067,max(diffuseColor.g,diffuseColor.r)));
 outgoingLight=mix(outgoingLight,cel,.59*sunlit);
 #ifdef USE_COLOR
 if(distance(vColor.rgb,vec3(1.,.6105,.13287))<.006){
   outgoingLight=max(outgoingLight,vec3(1.,.57,.15));
 }
 #endif
 outgoingLight*=mix(vec3(.88,.954,1.055),vec3(1.),band);
 float aerial=smoothstep(8.,46.,heroView.z-eyePoint.z);
 outgoingLight=mix(outgoingLight,vec3(.58,.752,.79)*max(.23,ambientLightColor.g+.93),aerial*.46*smoothstep(.2,.68,max(outgoingLight.g,outgoingLight.r)));
 #include <opaque_fragment>
 `)
 }
}

terrainMaterial.defines={...terrainMaterial.defines,KEEP_SURFACE:1}
if(gpu)terrainMaterial.onBeforeCompile=shader=>{
 solid.onBeforeCompile(shader)
 shader.uniforms.groveCenter={value:groveCenter}
 shader.uniforms.traveler={value:pos}
 shader.uniforms.springPaint={value:field};shader.uniforms.cliffSheet={value:paints.gouache}
 shader.vertexShader='attribute vec3 routes; varying vec3 track;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n track=routes;')
 shader.fragmentShader='varying vec3 track; uniform vec3 traveler; uniform vec2 groveCenter; uniform sampler2D springPaint,cliffSheet;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec3 meadow=texture2D(springPaint,wp.xz/16.).rgb;
 float patchwork=texture2D(washTexture,wp.xz/21.).r;
 diffuseColor.rgb=mix(diffuseColor.rgb,meadow,(.41+.26*patchwork)*(1.-smoothstep(17.,24.,wp.y)));
 vec2 ledgeUV=vec2(wp.x+.21*wp.z,wp.z-.48*wp.y)/5.1;
 vec3 crag=texture2D(cliffSheet,vec2(.51,.49)+vec2(.48,-.48)*fract(ledgeUV)).rgb;
 float cliff=smoothstep(10.,20.,wp.y+patchwork*3.)*(1.-smoothstep(23.,27.,wp.y));
 diffuseColor.rgb=mix(diffuseColor.rgb,crag,cliff*.87);
 float verge=min(abs(track.x),abs(track.y))+brush*2.23+(patchwork-.5)*.57;
 vec3 sand=texture2D(palette,vec2(.01,.49)+vec2(1.,-1.)*fract(wp.xz/7.14)*.48).rgb;
 float roadAlpha=(1.-smoothstep(.86,1.53,verge))*track.z;
 diffuseColor.rgb=mix(diffuseColor.rgb,sand,roadAlpha*.94);
 vec2 groveDelta=(wp.xz-groveCenter)/vec2(27.,34.);
 float woodland=(1.-smoothstep(.64,1.,length(groveDelta)))*(1.-smoothstep(25.,35.,length(traveler.xz-groveCenter)));
 if(woodland>.0){
  float spots=texture2D(washTexture,wp.xz*.066).r+brush*1.27;
  float shade=1.-smoothstep(.4,.53,spots);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.32,.57,.63)+vec3(.008,.033,.025),woodland*shade);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.135,.4,.057),.32*woodland*(1.-roadAlpha));
  float foot=length((wp.xz-traveler.xz)/vec2(.82,.52));
  diffuseColor.rgb*=1.-.48*(1.-smoothstep(.02,1.,foot))*(1.-smoothstep(.1,1.,abs(wp.y-traveler.y)));
 }
 `)

}
// A struck bell effect, with each partial fading independently.
let audioContext
function ringBell(){
 if(sound.paused||!window.AudioContext)return
 const c=audioContext??=new AudioContext()
 c.resume()
 for(let [hz,gain,life] of [[542,.066,3.3],[1184,.021,2],[1717,.013,1.1],[2840,.006,.47]]){
 const o=c.createOscillator(),amp=c.createGain()
 o.frequency.value=hz;const now=c.currentTime
 amp.gain.setValueAtTime(0,now);amp.gain.linearRampToValueAtTime(gain,now+.008)
 amp.gain.exponentialRampToValueAtTime(.0001,now+life)
 o.connect(amp).connect(c.destination);o.start(now);o.stop(now+life)
 }
}
