import {village as treetopPlan,clearing} from './treetops.js?v=21'
import {plantGiants,localGrove} from './giants.js?v=21'
import {reserved as landmark} from './sites.js'
import {surface} from './surfaces.js'
import * as T from './assets/three.module.min.js'
import {trails,nearby,seed,river,width,woodland,channel,district} from './country.js'
import {elevation,keeps,peaks} from './range.js'
const {sin,cos,abs,PI,hypot,floor,round}=Math
function reserved(x,z){
 const q=district(x,z)?.course
 return landmark(x,z)||q&&abs(q.x-x)<14&&abs(q.z-z)<17
}
const roofs=[[0x216260,0x328980,0x48a294],[0x9a442c,0xcf5834,0xe77840],[0x6b4261,0x91567e,0xb66c88],[0x2d506d,0x366d90,0x5187aa],[0x557033,0x789639,0x9fb94e]]
const timber=0x64372d,plank=0xa55933,cream=0xffe6ad,gold=0xf4b54d,lit=0xffcd66
const cube=new T.BoxGeometry(),pole=new T.CylinderGeometry(1,1,1,10),spire=new T.ConeGeometry(1,1,14),orb=new T.SphereGeometry(1,9,6),disc=new T.CircleGeometry(1,20),rock=new T.IcosahedronGeometry(1,0)
// Path surfaces sit below the player and must stay visible through the camera cutaway.
// Uneven, rounded verges. The y offset keeps the sand clear of the meadow.
const pathShape=new T.BufferGeometry()
{
 const v=[],faces=[]
 for(let j=0;j<=36;j++){
  const f=j/36,edge=Math.min(1,Math.sqrt(11*Math.min(f,1-f)))
  const bend=.105*sin(PI*f)*cos(PI*f*2.7)
  for(const side of [-1,1])v.push(bend+side*edge*(.502+.043*sin(f*12+side*5)+.029*sin(f*77+side)),0,f-.5)
  const n=j*2
  if(j<36)faces.push(n,n+2,n+1,n+1,n+2,n+3)
 }
 pathShape.setAttribute('position',new T.Float32BufferAttribute(v,3));pathShape.setIndex(faces);pathShape.computeVertexNormals()
}
pathShape.userData={path:true,paint:3}
const wall=cube.clone(),moss=cube.clone(),stone=pole.clone(),copper=spire.clone()
wall.userData={paint:4};stone.userData={paint:4};moss.userData={paint:2};copper.userData={paint:1}
function onRoad(x,z){const [u,v,w]=trails(x,z);return w>0&&Math.min(abs(u),abs(v))<1.87}
function builder(art){
 const giants=[],trees=[],wicks=[],foliage=[],batches=new Map(),obj=new T.Object3D()
 function put(g,c,x,y,z,w,h,d,roll=0,tilt=0,yaw=0){
 if((g===pole||g===cube)&&[plank,timber,0xc38453,0xb77842,0xb87741,0xc68b55,0x754737,0x704b32,0x69402f].includes(c))
   g=surface(g,h>Math.max(w,d)?9:5)
 if(g===rock)g=surface(g,8)
 if(!batches.has(g))batches.set(g,[])
 obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(tilt,yaw,roll,'YXZ');obj.updateMatrix()
 batches.get(g).push([obj.matrix.clone(),new T.Color(c)])
 }
 const box=(...args)=>put(cube,...args),cyl=(...args)=>put(pole,...args),ell=(...args)=>put(orb,...args)
 function shade(x,y,z,w,d){put(disc,0x789246,x,y+.017,z,w,d,1,0,-PI/2)}
 function flower(x,y,z,w=1){
 const kind=(sin(13*x+z)>.41?5:cos(x+3*z)>.31?2:4)
 const size=kind===5?.84:.68
 foliage.push([x,y+.339*size,z,w*(kind===5?.66:.91),size,kind,.97])
 }
 function tree(x,y,z,k,n){
 trees.push([x,y,z,k])
 if(hypot(x,z)>33){
  const slope=abs(elevation(x+1,z)-y)+abs(elevation(x,z+1)-y)
  if(slope<.11)shade(x+.41*k,y+.02,z-.2*k,1.72*k,1.22*k)
 }
 cyl(0x754737,x,y+2*k-.2,z,.24*k,4.6*k,.24*k)
 for(let s of [-1,1])cyl(0x704b32,x+s*.51*k,y+3.08*k,z,.127*k,2.22*k,.127*k,-s*.53)
 for(let s of [-1,1])cyl(0x69402f,x+.36*s*k,y+.33*k,z,.17*k,1.31*k,.18*k,s*.91)
 if(n%2===0)foliage.push([x-.49*k,y+.316*k,z+.427*k,2.22*k,1.13*k,4,.821])
 if(n%3===0)foliage.push([x-.29*k,y+.41*k,z+.39*k,1.86*k,1.35*k,1,.83])
 for(let j=0;j<4;j++)foliage.push([x+cos(j*2.39)*k*1.22,y+(3.7+j*.63)*k,z+sin(j*2.39)*k,4.73*k*(j%2?-1:1),4.08*k,0,[.68,.79,.98,1.11][j]])
 if(n%2===0)foliage.push([x-.49*k,y+.316*k,z+.427*k,2.22*k,1.13*k,4,.821])
 if(n%3===0)foliage.push([x+.86*k,y+2.89*k,z+.54*k,1.75*k,2.2*k,3,.82])
 }
 function lamp(x,y,z){
 wicks.push(new T.Vector3(x,y+2.15,z))
 cyl(timber,x,y+1,z,.09,2,.09);box(lit,x,y+2.15,z,.48,.67,.48)
 for(let j of [1.81,2.47])box(timber,x,y+j,z,.64,.097,.64)
 put(spire,0x345b52,x,y+2.68,z,.54,.43,.54)
 }
 function cottage(h,y,style){
 const {x,z,type}=h,C=roofs[style%5],f=z+1.92
 shade(x+.45,y,z,3.68,2.68)
 put(wall,cream,x,y+.46,z,5.08,.96,3.88)
 put(surface(cube,7),cream,x,y+1.85,z,5,2.55,3.8)
 // Cluster plants along the building skirts, leaving all the paths walkable.
 for(const side of [-1,1]){
  const u=x+side*2.56
  foliage.push([u,y+.25,f+.432,1.37*side,.822,4,.97])
  foliage.push([u+side*.208,y+.366,f-.158,1.1,1.27,type%2?5:6,.89])
  foliage.push([u,y+2.717,f+.17,1.45,1.226,3,.96])
 }
 // Matching hanging trade emblems and scalloped fascias in each province.
 const signX=x+2.18
 box(timber,signX,y+2.62,f+.681,.094,.097,1.43)
 for(let dz of [.935,1.346])cyl(gold,signX,y+2.491,f+dz,.021,.37,.021)
 for(let [i,color] of [timber,gold,C[0]].entries()){
  cyl(color,signX,y+2.085,f+1.139,.428-.046*i,.105+i*.035,.428-.046*i,0,PI/2)
 }
 if(type===4){
  ell(0xffc569,signX,y+2.085,f+1.256,.256,.127,.036,.21)
  for(let a of [-1,0,1])ell(cream,signX+.089*a,y+2.129+.019*a,f+1.294,.022,.053,.015,-.37)
 }else if(type===3||type===1){
  for(let a of [-1,1])ell(0xcfe976,signX+.094*a,y+2.101,f+1.255,.083,.194,.027,-a*.65)
 }else{
  box(gold,signX,y+2.086,f+1.255,.29,.29,.057,PI/4)
  box(C[1],signX,y+2.086,f+1.294,.16,.16,.028,PI/4)
 }
 if(type===3){
 // Moss Market has garden beds, fruit crates and hanging vines.
 put(moss,0x9abb4e,x,y+3.25,z,5.52,.55,4.37)
 for(let k=-3;k<4;k++){
 put(moss,0x9abb4e,x+k*.74,y+3.69,z,.48,.34,3.67)
 for(let j=-1;j<=1;j++)foliage.push([x+k*.74,y+3.88,z+j*.91,.97,.719,1,1])
 if(abs(k)>1)foliage.push([x+k*.74,y+3.01,f+.39,1.11,1.69,3,.96])
 }
 for(let s of [-1,1]){
 const u=x+s*1.57
 box(plank,u,y+.42,f+.65,1.46,.82,.78)
 for(let j=0;j<3;j++)box(timber,u,y+.17+j*.283,f+1.06,1.46,.038,.056)
 for(let j=-2;j<=2;j++)for(let k=0;k<2;k++)ell([0xf66537,0xeab732,0xa8c931][(j+k+3)%3],u+j*.249,y+.89+.052*k,f+.57+.27*k,.143,.155,.149)
 }
 }
 if(type!==3){
 for(let v of [.244,2.83,3.075])box(timber,x,y+v,z,5.19,.182,4)
 for(let i=0;i<12;i++)box(cream,x,y+3.16+i*.174,z,4.94*(1-i/12),.185,3.79)
 }
 for(let s of [-1,1]){
  for(let t of [-1,1]){
   box(timber,x+2.42*s,y+1.64,z+t*1.92,.17,3.18,.17)
   box(timber,x+s*.84,y+1.51,z+t*1.94,.149,2.96,.115)
   if(type!==3)box(plank,x+s*1.2,y+3.6,z+t*1.94,.159,2.15,.114,s*.83)
   box(timber,x+2.54*s,y+1.67,z+t*.91,.13,1.37,1.23)
   box(lit,x+2.62*s,y+1.67,z+t*.91,.062,1.17,1.01)
   box(timber,x+2.68*s,y+1.67,z+t*.91,.07,1.21,.082)
   box(timber,x+1.57*s,y+1.6,z+t*1.95,1.16,1.41,.15)
   box(lit,x+1.57*s,y+1.6,z+t*2.04,.986,1.23,.09)
   box(timber,x+1.57*s,y+1.6,z+t*2.105,.075,1.26,.06)
   box(timber,x+1.57*s,y+1.6,z+t*2.11,1.06,.072,.065)
  }
  box(plank,x+1.57*s,y+.92,f+.26,1.38,.22,.45)
  flower(x+1.57*s,y+1.03,f+.31,1.38)
  if(type===3)continue
  const top=u=>3.08+(2.41+.22*(type%3))*(1-u)**1.41
  for(let j=0;j<7;j++){
   let a=j/7,b=(j+1)/7,H=top(a),V=top(b),angle=s*Math.atan2(V-H,2.91/7),w=hypot(H-V,2.91/7)
   const u=x+s*2.91*(a+b)*.5,v=y+(H+V)*.5
   put(surface(cube,6),C[1+j%2],u,v,z,w+.097,.18,4.86,angle)
   if(j%2===0)for(let k=-3;k<=3;k++){
    const bright=seed(round(x)+k,round(z),j)
    put(surface(cube,6),bright>.52?C[2]:C[1],u,v+.093,z+k*.68,w+.06,.038,.663,angle)
   }
   box(C[0],u,v-.104,z,w+.081,.092,4.89,angle)
   for(let t of [-1,1])box(timber,u,v,z+t*2.48,w+.083,.216,.175,angle)
  }
 }
 if(type!==3){
 cyl(C[0],x,y+5.54+.22*(type%3),z,.153,5.16,.153,0,PI/2)
 for(let i of [-1,1])ell(gold,x,y+5.69+.22*(type%3),z+i*2.48,.138,.24,.138)
 box(0xab5935,x+1.43,y+4.29,z-.98,.68,2.7,.63)
 box(timber,x+1.43,y+5.67,z-.98,.846,.193,.814)
 for(let [n,c] of [timber,gold,lit].entries())cyl(c,x,y+4.01,f+.06+n*.056,.59-n*.1,.093,.59-n*.1,0,PI/2)
 for(let s of [-1,1])box(timber,x,y+4,f+.24,.07,.887,.064,s*.76)
 }
 if(art)put(art.Portal,0xffffff,x,y,f+.139,1,1,1)
 else{
 for(let [i,c] of [timber,C[0]].entries()){
 box(c,x,y+.99,f+.08+i*.096,1.42-i*.263,2,.158)
 ell(c,x,y+1.94,f+.08+i*.096,.71-i*.132,.579,.094)
 }
 ell(gold,x+.39,y+1.18,f+.32,.104,.104,.082)
 }
 for(let j=0;j<2;j++)box(plank,x,y+.065+j*.126,f+.758-j*.37,1.77,.136,.49)
 if(type!==5)for(let i=-4;i<=4;i++){
 const u=x+i*.45,c=i%2?cream:C[2]
 box(c,u,y+2.86,f+.496,.454,.112,1.32,0,.28)
 ell(c,u,y+2.623,f+1.09,.232,.188,.071)
 }
 if(type===5||type===7){
 put(stone,cream,x-1.77,y+2.96,z-.81,.972,5.94,.972)
 if(art)put(art.Turret,0xffffff,x-1.77,y+5.92,z-.81,1.05,1.08,1.05)
 else put(copper,C[1],x-1.77,y+7.47,z-.81,1.36,3.36,1.36)
 ell(gold,x-1.77,y+9.21,z-.81,.127,.198,.127)
 }
 foliage.push([x-2.21,y+2.82,f+.21,1.07,1.52,3,.94])
 }
 function castle(t){
 const {x,y,z,style}=t,C=roofs[style]
 shade(x,y,z,10.3,9.95)
 put(wall,cream,x,y+4.18,z-6.35,15,8.49,5.26)
 for(let h of [.5,5.42,8.32])box(plank,x,y+h,z-6.35,15.26,.27,5.61)
 for(let j=-6;j<=6;j++){
  box(cream,x+j,y+8.79,z-3.74,.614,.736,.56)
  if(j%2===0){
   box(timber,x+j,y+6.79,z-3.66,.77,1.91,.16)
   box(lit,x+j,y+6.79,z-3.54,.481,1.48,.094)
   ell(timber,x+j,y+7.604,z-3.643,.384,.41,.109)
   ell(lit,x+j,y+7.554,z-3.532,.248,.299,.06)
   box(timber,x+j,y+6.86,z-3.47,.055,1.847,.06)
   box(timber,x+j,y+7.08,z-3.47,.562,.082,.06)
   box(0xf1cd91,x+j,y+5.768,z-3.526,1.029,.186,.471)
  }
 }
 for(let s of [-1,1]){
 put(wall,cream,x+s*7.31,y+1.62,z+1.13,1.2,3.33,9.94)
 put(wall,cream,x+s*5.03,y+1.68,z+6,6.06,3.44,1.02)
 for(let k=0;k<8;k++)box(cream,x+s*7.3,y+3.62,z-3+k*1.26,.89,.71,.79)
 for(let j=0;j<4;j++)box(cream,x+s*(2.47+j*1.3),y+3.67,z+6,.79,.61,.826)
 for(let k of [-2,3.7])lamp(x+s*2.55,y,z+k)
 box(C[1],x+s*3.69,y+3.87,z-3.53,1.52,3.68,.152)
 const banner=x+s*3.69
 box(gold,banner,y+3.72,z-3.414,.861,.861,.067,PI/4)
 box(C[0],banner,y+3.72,z-3.366,.605,.605,.046,PI/4)
 for(const side of [-1,1]){
  ell(0xffdb77,banner+.106*side,y+3.739,z-3.306,.097,.214,.04,-side*.65)
  box(gold,banner+side*.649,y+3.893,z-3.41,.031,3.599,.079)
 }
 for(let row=0;row<6;row++)box(C[1],banner,y+2.01-.11*row,z-3.53,1.51-.21*row,.143,.151)
 for(const i of [-1,1])box(gold,banner+.33*i,y+1.79,z-3.419,.849,.047,.076,i*.731)
 for(let j=0;j<6;j++){
  const a=(j+.5)*PI/12
  box(j%2===0?0xe0b977:0xf2d69c,x+s*2.032*sin(a),y+3.204+2.032*cos(a),z-3.33,.508,.414,.423,-s*a)
 }
 for(let k=0;k<5;k++)box(k%2?0xc39068:0xe5bd81,x+s*2.01,y+.298+k*.633,z-3.347,.412,.606,.436)
 for(let j of [.83,2.63]){
  box(0x433039,x+s*.849,y+j,z-3.284,1.515,.133,.085)
  for(let k=0;k<4;k++)ell(gold,x+s*(.314+k*.361),y+j,z-3.228,.042,.041,.031)
 }
 ell(gold,x+s*.343,y+1.796,z-3.24,.133,.137,.076)
 for(let k=0;k<4;k++){
  const u=x+s*(2.81+k*1.273)
  foliage.push([u,y+.349,z+8.296,1.45,.909,k%2?4:5,1.0])
  foliage.push([u,y+.28,z-2.747,1.26,1.018,6,.823])
 }
 }
 for(let [u,v,h,r] of [[0,-7,13.6,2.31],[-6.59,-5.72,10.8,1.97],[6.59,-5.72,10.8,1.97],[6.61,6,6.62,1.68],[-6.61,6,6.62,1.68]]){
 put(stone,cream,x+u,y+h/2,z+v,r,h,r)
 for(let j of [.48,h-.39,h-2.51])cyl(plank,x+u,y+j,z+v,r+.09,.239,r+.09)
 for(let s of [-1,1]){
 box(timber,x+u,y+h-1.46,z+v+s*r,.53,1.32,.17)
 box(timber,x+u+s*r,y+h-1.46,z+v,.17,1.32,.53)
 }
 if(art)put(art.Turret,0xffffff,x+u,y+h,z+v,r,r,r)
 else put(copper,C[1],x+u,y+h+1.42*r,z+v,r*1.28,2.96*r,r*1.28)
 cyl(gold,x+u,y+h+3.14*r,z+v,.073,1.99,.073)
 for(let k=0;k<7;k++){
 const a=k/7
 box(0xd84939,x+u+.14+.26*k,y+h+3.3*r-.19*sin(5*a),z+v+.12*sin(7*a),.292,.826-.32*a,.105)
 }
 if(!art)for(let k=1;k<4;k++)cyl(C[0],x+u,y+h+r*.74*k,z+v,r*(1.29-.32*k),.079,r*(1.29-.32*k))

 }
 for(let s of [-1,1]){
 for(let j=0;j<4;j++){
 const u=x+s*(3.39+j*1.14)
 foliage.push([u,y+3.56,z+6.55,1.89,1.15,1,.93])
 foliage.push([u,y+2.7-.166*j,z+6.79,1.39,1.78+.43*j,3,.89])
 foliage.push([u,y+8.19,z-3.31,1.64,1.92+.371*j,3,.91])
 }
 for(let j=0;j<3;j++)foliage.push([x+s*(4+j*1.54),y+.57,z+8,2.14,1.74,1,.85])
 }
 box(timber,x,y+1.94,z-3.56,3.64,3.91,.22)
 ell(timber,x,y+3.91,z-3.57,1.82,1.29,.146)
 for(let j=-4;j<=4;j++)box(plank,x+j*.35,y+2.51,z-3.39,.326,5.02-.082*j*j,.163)
 for(let k=0;k<8;k++){
  const u=x+(k%2?1:-1)*(1.96+.21*cos(k))
  foliage.push([u,y+.228,z+1.687*k-2,1.439,.651,k%3?4:5,.93])
 }
 }
 function lane(x,y,z,u,v,w=2.6){
 const dist=hypot(u-x,v-z)
 put(pathShape,0xf2cf97,(x+u)*.5,y+.022,(z+v)*.5,w,1,dist+1.55,0,0,Math.atan2(u-x,v-z))
 }
 function village(t){
 const {x,y,z}=t
 lane(x,y,z-3,x,z+15,3.2)
 if(t.castle)castle(t)
 for(const [i,h] of t.houses.entries())if(!h.keep){
 cottage(h,y,t.style+i)
 lane(x,y,z+1,h.x,h.z+3.2,2.23)
 }
 for(let s of [-1,1]){
 lamp(x+s*2.24,y,z+10.3)
 if(!t.castle){
 lamp(x+s*3.45,y,z-2.49)
 const u=x+s*5.92
 for(let j=0;j<9;j++){
  const a=x+s*(2.18+seed(t.i,j,541)*3.7),b=z+3.2+j*.695
  foliage.push([a,y+.209,b,1.339,.672,j%4?4:5,.98])
 }
 // A timber flower cart, with hooped wheels and planted crates.
 if(s===-1){
  const cx=x-5.77,cz=z+7.31
  for(let d of [-1,1]){
   cyl(timber,cx+d*.763,y+.423,cz,.412,.133,.412,PI/2)
   cyl(0xd09a55,cx+d*.835,y+.423,cz,.314,.043,.314,PI/2)
   cyl(timber,cx+d*.868,y+.423,cz,.121,.043,.121,PI/2)
   for(let j=0;j<3;j++)box(plank,cx,y+.544+j*.147,cz+d*.433,1.55,.135,.098)
  }
  box(timber,cx,y+.48,cz,1.377,.16,.937)
  for(let j=-2;j<=2;j++)foliage.push([cx+.288*j,y+1.103,cz+.157*sin(j*2),.79,1.046,j%2?5:4,.99])
 }
 for(let j=0;j<3;j++){
 foliage.push([u+j*.73*s,y+.426,z+8.16+.48*sin(j),1.28,.93,j===1?1:2,.93])
 }
 for(let j=0;j<2;j++){
 const v=z+9.96+.28*j,b=x+s*(8.012+.84*j)
 cyl(0xb77842,b,y+.436,v,.397,.882,.397)
 for(let a of [.155,.682,.88])cyl(0x624334,b,y+a,v,.409,.06,.41)
 cyl(0xe7b86c,b,y+.923,v,.37,.042,.37)
 }
 }
 for(let j=0;j<7;j++){
  box(plank,x+s*(3.32+j),y+.55,z+11,.158,1.11,.15)
  if(j<6)for(let h of [.37,.858])box(0xc38453,x+s*(3.82+j),y+h,z+11,1.02,.138,.088)
  if(j%2)flower(x+s*(3.32+j),y,z+11.4,1.93)
 }
 for(let j of [-1,1])tree(x+14.4*s,y,z+10*j,.95,2)
 }
 }
 function grove(i,j){
 const X=i*24,Z=j*24
 giants.push(...plantGiants(i,j,put,foliage,(g,t)=>{
  const plan=treetopPlan(g)
  return clearing(plan,t)?plan.level:null
 }))
 // Shattered waystones and old garden pillars near woodland edges.
 const rx=X+9,rz=Z+11,t=district(rx,rz)
 if(!reserved(rx,rz)&&hypot(rx,rz)>60&&seed(i,j,297)>.805&&!onRoad(rx,rz)&&abs(channel(rx,rz))>11&&(!t||hypot(t.x-rx,t.z-rz)>26)){
 const base=elevation(rx,rz),h=2.52+seed(i,j,71)*3.74
 put(stone,cream,rx,base+h/2-.32,rz,1.08,h+.73,1.08)
 put(wall,cream,rx,base+h,rz,2.43,.43,2.42)
 put(moss,0x9db945,rx,base+h+.32,rz,2.49,.23,2.5)
 for(let k=0;k<4;k++){
 const a=k*1.57
 foliage.push([rx+1.12*cos(a),base+h-.56,rz+1.11*sin(a),2.15,2.91,3,.93])
 foliage.push([rx+.87*cos(a),base+h+.39,rz+.87*sin(a),1.72,1.33,1,.93])
 }
 }
 for(let k=0;k<24;k++){
 const x=X+24*seed(i,j,k*9),z=Z+24*seed(i,j,k*9+1),a=district(x,z),d=abs(channel(x,z))
 if(reserved(x,z)||hypot(x,z)<34||onRoad(x,z)||d<5||a&&hypot(x-a.x,z-a.z)<18||keeps.some(([u,v])=>hypot(x-u,z-v)<11)||peaks.some(([u,v])=>hypot(x-u,z-v)<6))continue
 const y=elevation(x,z),s=seed(i,j,k*9+2)
 if(y>24)continue
 const copse=localGrove(x,z)
 if(copse&&copse.trees.some(t=>hypot(x-t.x,z-t.z)<t.r+1))continue
 if(k<(woodland(x,z)?10:1)&&d>8&&(!copse||abs(trails(x,z)[0])>10)){
 tree(x,y,z,.68+.56*s,k)
 if(k%3===0){
  const side=k%2?-1:1,u=x+side*.81,v=z+.56
  foliage.push([u,elevation(u,v)+.4,v,1.62*side,1.31,6,.84])
 }
 }else if(k%5===0)put(rock,0x8c9b77,x,y,z,.45+s*.49,.381,.628)
 else if(k%4===0)foliage.push([x,y+.39,z,1.67,1.38,y>11||woodland(x,z)?6:1,.92])
 else if(k%3===0&&s>.36){
  for(let q=0;q<3;q++){
   const u=x+q*.697,v=z+sin(q*3.64)
   foliage.push([u,elevation(u,v)+.289,v,q%2?-1.13:1.23,.957,q===1?5:4,.86+q*.076])
  }
 }
 else flower(x,y,z,1.31+s*.84)
 }
 }
 function water(i,j){
 const Z=60*j-24
 const shade=[0x40c6be,0x46cbc3,0x50ccc1]
 for(let k=0;k<40;k++){
 const z=Z+1.5*k+.75,x=river(i,z),w=width(z)
 // Match both ends of the water strip to the neighboring segment.
 const lo=river(i,z-.75),hi=river(i,z+.75)
 const bend=(hi-lo)/1.5
 function strip(c,u,y,w,h){
  const g=w>1?surface(cube,10):cube
  put(g,c,(lo+hi)/2+u,y,z,w,h,1.5)
  batches.get(g).at(-1)[0].elements[8]=1.5*bend
 }
 strip(shade[k%3],0,1.975,w*2,.072)
 for(let s of [-1,1]){
 const u=x+s*(w-.21)
 strip(0x9adfd0,s*(w-.21),2.026,.32,.034)
 if(k%3===0)put(rock,0x779778,u,2.04,z,.59,.302,.551)
 if(k%2===0&&Math.abs(k-20)>1){
  const q=u+.36*s
  foliage.push([q,elevation(q,z)+.41,z,s*1.23,1.29,k%6?7:5,.96])
 }
 if(k%9===0&&Math.abs(k-20)>2){
  for(let b=0;b<3;b++)put(disc,b===2?0x78b760:0x448e5a,u-s*(.67+b*.379),2.03+b*.006,z+.27*cos(4*b),.367-b*.044,.27,1,0,-PI/2)
  for(let b=0;b<5;b++)ell(0xffcccd,u-s*.98+.084*sin(1.257*b),2.092,z-.176+.08*cos(1.257*b),.083,.056,.075)
 }
 }
 }
 const z=Z+30,x=river(i,z)
 for(let k=-12;k<=12;k++)box(k%2?0xb87741:0xc68b55,x+.6*k,2.369,z,.58,.286,3.21)
 for(let s of [-1,1]){
 for(let j=-3;j<=3;j++)cyl(timber,x+j*2.26,2.77,z+s*1.53,.121,1.48,.121)
 for(let h of [2.85,3.29])box(plank,x,h,z+s*1.53,13.6,.125,.131)
 lamp(x+6*s,2.41,z-1.5)
 }
 }
 return {grove,water,village,foliage,batches,wicks,trees,giants}
}
export function surroundings(scene,material,refresh,finish=(mat,g)=>mat,art){
 const live=new Map()
 const paving=material.clone()
 paving.defines={...paving.defines,KEEP_SURFACE:1,SWATCH:3}
 paving.onBeforeCompile=shader=>material.onBeforeCompile(shader)
 const glint=new T.MeshLambertMaterial({color:0xd1ffea,transparent:true})
 const lights=Array.from({length:45},()=>{
  const o=new T.Mesh(cube,glint);scene.add(o);return o
 })
 const grass=new T.MeshLambertMaterial({color:0x82b438,side:T.DoubleSide})
 const blades=new Map()
 function wind(x,z,time){
 const X=round(x/8),Z=round(z/8)
 for(const [id,o] of blades){
  if(abs(X-o.i)>2||abs(Z-o.j)>2){
   scene.remove(o);o.geometry.dispose();o.material.dispose();blades.delete(id)
  }
 }
 for(let i=X-2;i<=X+2;i++)for(let j=Z-2;j<=Z+2;j++){
 const id=i+','+j
 if(hypot(i*8,j*8)<26||blades.has(id))continue
 const v=[],tips=[]
 for(let n=0;n<39;n++){
 const u=(seed(i,j,n*5)-.5)*8,r=(seed(i,j,n*5+1)-.5)*8
 const a=u+8*i,b=r+8*j,t=district(a,b),h=elevation(a,b)
 if(t&&hypot((a-t.course.x)*t.course.flip-7,b-t.course.z-4)<6)continue
 if(h>21||onRoad(a,b)||abs(channel(a,b))<5||t&&(hypot(t.x-a,t.z-b)<14||abs(t.x-a)<2&&b-t.z<16&&b>t.z)||keeps.some(([x,z])=>hypot(x-a,z-b)<10))continue
 for(let k=-2;k<=2;k++){
 const d=k*.085,H=.15+seed(i,j,5*n+k+2)*.249
 v.push(u+d-.04,h-.11,r,u+d+.04,h-.11,r,u+d*1.71,h+H,r+.067*k)
 tips.push([v.length-3,u+d*1.71,H])
 }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(v.map((_,k)=>k%3===1?1:0),3))
 const o=new T.Mesh(g,grass.clone());o.material.color.setHex([0x92ba61,0x95c5d9,0xc5903c,0x7d8fb9,0x51a351,0xd6ad60][district(8*i,8*j)?.zone]||0x82b438);o.material.transparent=true;o.position.set(8*i,0,8*j);o.i=i;o.j=j;o.tips=tips
 blades.set(id,o);scene.add(o)
 }
 for(const o of blades.values()){
 o.material.opacity=1-T.MathUtils.smoothstep(hypot(o.position.x-x,o.position.z-z),10,18)
 o.visible=!!o.tips.length&&o.material.opacity>.003
 if(!o.visible)continue
 const attr=o.geometry.attributes.position.array
 const wave=.36*sin(time*2.37+o.i*.62+o.j*.74)
 for(const [n,u,h] of o.tips)attr[n]=u+h*(wave+.24*sin(time*3.2+u))
 o.geometry.attributes.position.needsUpdate=true
 }
 }
 function glitter(x,z,time){
 const i=floor(x/120)
 glint.opacity=1-T.MathUtils.smoothstep(abs(x-river(i,z)),29,44)
 for(let k=0;k<lights.length;k++){
 const o=lights[k]
 o.visible=abs(x-river(i,z))<44
 if(!o.visible)continue
 const u=(time*.87+k*1.71)%72,depth=u+72*round((z-u)/72)
 o.position.set(river(i,depth)+3.1*sin(k*42.5),2.025,depth)
 o.scale.set(.16+.66*(.5+.5*sin(time*2.9+k*17)),.014,.071)
 }
 }
 let previous=''
 return (x,z,time=0)=>{
 wind(x,z,time);glitter(x,z,time)
 const a=round(x/24),b=round(z/24),tag=a+','+b
 if(previous===tag)return
 previous=tag
 const keep=new Set()
 function make(kind,i,j,t){
  const key=kind+':'+i+','+j
  keep.add(key)
  if(live.has(key))return
  const result=builder(art)
  if(t)result.village(t);else result[kind](i,j)
  const list=[]
  for(const [g,items] of result.batches){
   const m=new T.InstancedMesh(g,g===pathShape?paving:finish(material,g),items.length)
   items.forEach(([matrix,col],k)=>{m.setMatrixAt(k,matrix);m.setColorAt(k,col)})
   m.userData.outside=true;m.castShadow=kind!=='water';m.receiveShadow=true
   scene.add(m);list.push(m)
  }
  const canopy=scene.userData.canopy
  const paths=canopy?result.trees.map(tree=>canopy.tree(...tree)):[]
  if(canopy)for(const tree of result.giants)paths.push(canopy.giant(tree))
  if(t&&canopy)paths.push(canopy.village(t))
  live.set(key,{list,paths,plants:result.foliage,wicks:result.wicks})
 }
 const X=a*24,Z=b*24
 for(let i=a-4;i<=a+3;i++)for(let j=b-4;j<=b+3;j++)if(hypot(i+.5-a,j+.5-b)<4.12)make('grove',i,j)
 for(let i=floor(X/120)-1;i<=floor(X/120)+1;i++)for(let j=round(Z/60)-2;j<=round(Z/60)+2;j++)if(hypot(X-river(i,60*j),Z-j*60)<147)make('water',i,j)
 for(const t of nearby(X,Z,145))make('village',t.i,t.j,t)
 for(const [key,data] of live)if(!keep.has(key)){
 for(const m of data.list){scene.remove(m);m.dispose()}
 for(const remove of data.paths)remove()
 live.delete(key)
 }
 scene.userData.countryWicks=[...live.values()].flatMap(v=>v.wicks)
 refresh([...live.values()].flatMap(v=>v.plants))
 }
}
