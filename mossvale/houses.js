import {surface,tintMaterial} from './surfaces.js'
import * as T from './assets/three.module.min.js'
const {PI,sin,cos,abs}=Math
export const doors=[1,3,4,5,6,7,9,10,11,12,13]
const brass=0xffc466,oak=0x864635,grain=0xb96b41,walnut=0x522f31,ivory=0xffebba,plaster=0xf2cb93
const trim=[0,0x367c70,0,0x327884,0xb94d38,0x36678c,0xa74833,0x5c4c83,0,0x814d80,0x384e86,0xb85135,0xa74d74,0x247060]
const books=[0x418a82,0xb25345,0x575288,0xd4a654,0x784059]
export function makeRoom(index,upper=false,paints){
 const hall=index>=10,c=trim[index],scene=new T.Scene(),blocks=[]
 scene.background=new T.Color(hall?0x253347:0x332632)
 scene.add(new T.HemisphereLight(0xfff5df,0xffdab4,1.84))
 const sun=new T.DirectionalLight(0xffe1b7,2.07)
 sun.position.set(-5,10,4);scene.add(sun)
 const cube=new T.BoxGeometry(),pole=new T.CylinderGeometry(1,1,1,16),sphere=new T.SphereGeometry(1,12,8)
 const plain=new T.MeshLambertMaterial(),lit=new T.MeshBasicMaterial(),sets=new Map(),obj=new T.Object3D()
 function add(g,col,x,y,z,w,h,d,rotation=0,roll=0,glow=false){
 if(!glow&&g===cube){
  if([walnut,grain,oak,0xbf7c4e,0xc98351,0xc1794b].includes(col))g=surface(g,h>Math.max(w,d)?9:5)
  if(col===plaster||col===0xb4afb0)g=surface(g,7)
 }
 let key=g.id+'-'+glow
 if(!sets.has(key))sets.set(key,{g,m:glow?lit:plain,items:[]})
 obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rotation,0,roll);obj.updateMatrix()
 sets.get(key).items.push([obj.matrix.clone(),new T.Color(col)])
 }
 const box=(...a)=>add(cube,...a),disc=(...a)=>add(pole,...a),ell=(...a)=>add(sphere,...a)
 function obstacle(x,z,a,b){blocks.push([x,z,a+.26,b+.26]);ell(0x744132,x,.014,z,a*1.2,.013,b*1.2)}
 function candle(x,y,z){
 ;(scene.userData.wicks??=[]).push(new T.Vector3(x,y+.51,z))
 disc(brass,x,y+.034,z,.163,.062,.163)
 disc(ivory,x,y+.22,z,.081,.39,.081)
 ell(0xffd05e,x,y+.51,z,.075,.14,.075,0,0,true)
 }
 function bottle(x,y,z,k){
 disc(k,x,y+.185,z,.15,.375,.15);disc(k,x,y+.399,z,.074,.16,.074);disc(brass,x,y+.49,z,.079,.074,.079)
 }
 function shelf(x,z,width){
 obstacle(x,z,width/2,.39)
 box(walnut,x,1.62,z,width,3.24,.64)
 for(let i=0;i<4;i++){
  const y=.21+i*.768
  box(grain,x,y,z+.16,width+.14,.124,.78)
  for(let j=0;j<7;j++){
   const u=x+(j-3)*width*.131
   if((j+i)%4===0&&!upper)bottle(u,y+.067,z+.324,books[(j+i)%5])
   else{const h=.41+.22*abs(sin(i*7+j*11));box(books[(j+i*3)%5],u,y+.063+h*.5,z+.29,width*.114,h,.366)
    box(brass,u,y+.12,z+.49,width*.1,.041,.031)}
  }
 }
 box(oak,x,3.25,z,width+.32,.18,.94)
 candle(x,3.34,z)
 }
 function bench(x,z,w,h,d){
 obstacle(x,z,w/2,d/2)
 box(walnut,x,h-.16,z,w,.22,d)
 box(grain,x,h-.04,z,w+.11,.129,d+.08)
 for(let s of [-1,1])for(let t of [-1,1])box(oak,x+s*(w*.5-.163),h/2,z+t*(d*.5-.159),.182,h,.182)
 }
 function pennant(x,z,y){
 box(walnut,x,y+1.5,z,1.86,.11,.14)
 box(c,x,y,z,1.44,2.92,.088)
 for(let s of [-1,1])box(brass,x+s*.616,y,z+.068,.04,2.91,.042)
 box(brass,x,y,z+.082,.72,.72,.07,0,PI/4)
 box(c,x,y,z+.134,.42,.42,.062,0,PI/4)
 }
 function windowAt(x){
 for(let [j,color] of [walnut,brass,0x8ccdc8].entries()){
 const w=1.14-.127*j
 box(color,x,2.68,-5.3+.086*j,w*2,2.43,.16,0,0,j===2)
 disc(color,x,3.9,-5.3+.086*j,w,.167,w,PI/2,0,j===2)
 }
 box(oak,x,2.99,-4.97,.09,3.28,.107)
 for(let y of [2.48,3.73])box(oak,x,y,-4.97,1.96,.104,.106)
 box(oak,x,1.47,-5.01,2.48,.162,.63)
 for(let s of [-1,1]){box(c,x+s*1.13,3.11,-4.94,.45,3.57,.225,0,s*.076);box(brass,x+s*1.15,2.83,-4.8,.46,.13,.106)}
 }
 for(let j=0;j<22;j++)box([0xbf7c4e,0xc98351,0xc1794b][j%3],0,-.153,-5.25+j*.5,14.6,.3,.492)
 box(walnut,0,-.41,0,14.93,.57,11.56)
 box(hall?0xb4afb0:plaster,0,2.94,-5.6,14.65,5.88,.26)
 for(let y of [.25,1.17,5.61])box(walnut,0,y,-5.382,14.6,.24,.24)
 for(let x of [-7,-4,-1.45,1.45,4,7])box(oak,x,2.91,-5.36,.23,5.82,.27)
 for(let s of [-1,1]){
  box(oak,s*7.11,.51,0,.24,1.04,11.12)
  box(grain,s*7.11,1.08,0,.38,.15,11.12)
  for(let z of [-5.4,-1.1,5.24]){
   box(walnut,s*7.06,1.51,z,.41,3.02,.41)
   box(brass,s*7.06,3.04,z,.49,.144,.49)
   ell(0xffda83,s*7.06,3.4,z,.225,.37,.225,0,0,true)
  }
  windowAt(s*2.79)
  pennant(s*5.51,-5.04,4.17)
  box(walnut,s*4.32,.152,5.46,5.72,.32,.33)
  candle(s*1.59,.33,5.46)
 }
 for(let [k,color] of [walnut,brass,c].entries())box(color,0,.027+k*.012,1.28,4.92-.225*k,.012,8.21-.215*k)
 for(let j=0;j<3;j++){
  let z=.26+j*1.93
  box(brass,0,.073,z,1.14,.022,1.14,0,0,false)
  box(c,0,.09,z,.942,.017,.94)
  for(let s of [-1,1])box(ivory,s*1.82,.071,z,.18,.022,1.42)
 }
 box(brass,0,.118,5.37,2.48,.094,.169)
 for(let s of [-1,1])box(ivory,s*.193,.116,4.92,.489,.025,.104)
 // An illuminated focal piece and a different arrangement for each trade.
 if(hall&&!upper){
  pennant(0,-4.98,4.24)
  for(let i=0;i<3;i++)box(i%2?0xc29f75:0xe0c49a,0,.155+i*.29,-3.81,4.63-i*.54,.31,3.21-i*.44)
  obstacle(0,-3.82,2.12,1.46)
  box(walnut,0,2.57,-4.14,2.15,3.42,.38)
  box(c,0,2.65,-3.87,1.81,2.87,.21)
  box(brass,0,4.21,-3.79,1.99,.12,.27)
  box(c,0,1.34,-3.37,1.81,.95,1.15)
  for(let s of [-1,1]){
   box(brass,s,1.55,-3.44,.21,1.31,1.42)
   ell(brass,s,4.37,-4.17,.159,.24,.159)
   bench(s*4.64,.38,1.54,1.24,5.17)
   for(let j=0;j<3;j++){disc(ivory,s*4.71,1.29,-1.09+1.59*j,.412,.058,.412);candle(s*4.28,1.27,-.48+1.69*j)}
   shelf(s*5.43,-4.25,2.42)
  }
 }else{
  shelf(-5.42,-4.38,2.44);shelf(5.42,-4.38,2.44)
  if(index===4||index===5){
   box(0x8c5340,0,1.93,-4.78,2.88,3.87,1.12)
   box(walnut,0,1.05,-4.128,2.08,2.11,.152)
   box(grain,0,3.98,-4.63,3.28,.23,1.48)
   for(let i=-3;i<=3;i++)ell(i%2?0xff8239:0xffc654,i*.242,.581,-3.98,.21,.527+.238*cos(5*i),.21,0,0,true)
   obstacle(0,-4.67,1.44,.72)
  }else if(index===9||upper){
   disc(0x353970,0,3.4,-5.03,1.48,.136,1.48,PI/2)
   for(let j=0;j<12;j++)ell(brass,1.26*cos(j*PI/6),3.4+1.26*sin(j*PI/6),-4.93,.073,.073,.073)
   disc(0xffec9f,0,3.4,-4.89,.714,.078,.714,PI/2,0,true)
   disc(0x353970,.27,3.57,-4.83,.624,.08,.624,PI/2)
  }else pennant(0,-4.95,3.49)
  bench(0,-2.13,5.84,1.24,1.45)
  for(let s of [-1,1])candle(2.56*s,1.28,-2.13)
  for(let s of [-1,1]){
   if(index===5){
    bench(s*5.09,.37,2.46,.61,4.97)
    box(ivory,s*5.09,.87,.37,2.39,.54,4.93)
    box(c,s*5.09,1.17,1.01,2.42,.148,3.49)
    ell(0xfff0db,s*5.09,1.26,-1.16,.883,.212,.5)
   }else if(index===3){
    bench(s*5.18,0,2,.39,2.52)
    disc(brass,s*5.18,1.72,0,.087,2.73,.087)
    ell(oak,s*5.18,3.46,0,.33,.38,.33)
    add(new T.CylinderGeometry(.38,.94,1.89,12),s>0?0xce6059:0x36749b,s*5.18,2.02,0,1,1,1)
    disc(brass,s*5.18,2,0,.714,.134,.714)
   }else{
    bench(s*5.03,.18,2.11,1.06,2.24)
    candle(s*5.7,1.1,-.42)
     disc(oak,s*5.04,.435,2.11,.467,.25,.467)
    obstacle(s*5.04,2.11,.45,.45)
    if(upper||index===9)shelf(s*5.18,3.6,2.53)
   }
  }
  for(let j=-2;j<=2;j++){
   const x=j*.956
   if(index===4||index===6){
    disc(ivory,x,1.3,-2.13,.418,.079,.418)
    ell(j%2?0xe49942:0xe9bb78,x,1.53,-2.13,.39,.24,.299)
    for(let q=-1;q<=1;q++)ell(ivory,x+q*.16,1.744,-2.13,.039,.043,.12)
   }else if(index===7||upper){
    for(let i=0;i<2+abs(j);i++){box(books[(i+j+5)%5],x,1.37+i*.17,-2.13,.71,.161,.63);box(ivory,x,1.37+i*.17,-1.815,.64,.087,.045)}
   }else if(index===9&&j===0){
    ell(0x4474a1,0,2.11,-2.13,.77,.77,.77)
    add(new T.TorusGeometry(.876,.04,6,30),brass,0,2.11,-2.13,1,1,1,1.12,.35)
   }else bottle(x,1.28,-2.13,books[j+2])
  }
 }
 for(const {g,m,items} of sets.values()){
 let batch=new T.InstancedMesh(g,g.userData.paint&&paints?tintMaterial(m.clone(),g.userData.paint,paints):m,items.length)
 items.forEach(([matrix,color],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,color)})
 scene.add(batch)
 }
 scene.userData.room=true
 return {scene,index,upper,hits(x,z,pad=0){return abs(x)>6.52-pad||abs(z)>4.86-pad||blocks.some(([u,v,a,b])=>abs(x-u)<a+pad&&abs(z-v)<b+pad)}}
}
