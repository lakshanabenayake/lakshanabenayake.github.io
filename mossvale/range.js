import {siteHeight} from './sites.js'
import {regions,trails,district,channel,waterLevel,woodland} from './country.js'
import * as T from './assets/three.module.min.js'
const {sin,cos,hypot,abs,min,max,floor}=Math
export const keeps=[[-19.6,-50,'Starfall Keep',0x42568b],[51,-18,'Sunspire Castle',0xad4d33],[20,54,'Rosewater Hall',0x905477],[-54,14,'Westwind Keep',0x266669]]
export const peaks=[[-27,-112,'Cloudbreak Peak'],[107,34,'Amber Summit'],[-85,85,'Moonrise Ridge']]
const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b)
const rand=(a,b)=>{let h=Math.imul(a,663608941)^Math.imul(b,329219047);h=Math.imul(h^(h>>>16),12582917);return ((h^h>>>13)>>>0)/4294967296}
function noise(x,z){
 let a=floor(x),b=floor(z),u=smooth(0,1,x-a),v=smooth(0,1,z-b)
 return (1-v)*((1-u)*rand(a,b)+u*rand(a+1,b))+v*((1-u)*rand(a,b+1)+u*rand(a+1,b+1))
}
function height(x,z){
 const r=hypot(x,z)
 if(r<32)return 0
 const low=.48+2.38*noise(x/16,z/16)+1.23*sin(x*.13+z*.067)+.68*cos(z*.19)
 const ridge=smooth(70,117,r)*(1-smooth(125,161,r))
 const far=smooth(134,180,r)*smooth(.47,.91,noise(x/80,z/80))
 let y=(low+.047*(min(r,77)-32))*smooth(32,59,r)+(ridge+far)*(3+9*noise(x/32+1,z/32)+3*noise(x/14,z/14))
 for(const [a,b] of peaks)y+=max(0,1-hypot(x-a,z-b)/21)*19
 for(const [a,b] of keeps)y=T.MathUtils.lerp(3.85,y,smooth(12.5,22,hypot(x-a,z-b)))
 const t=district(x,z)
 if(t)y=T.MathUtils.lerp(t.y,y,smooth(21,38,hypot(x-t.x,z-t.z)))
 const d=abs(channel(x,z))
 if(d<25){
 const bed=1.61+.49*smooth(4.6,6.6,d)
 y=T.MathUtils.lerp(bed,y,smooth(9,25,d))
 }
 if(t){
  const q=t.course
  y=T.MathUtils.lerp(q.y,y,smooth(0,6,max(abs(x-q.x)-12,abs(z-q.z)-15)))
 }
 return max(0,siteHeight(x,z,y))
}
// Equal grid diagonals for rendering and character foot contact.
export function elevation(x,z){return max(terrainHeight(x,z),waterLevel(x,z))}
export function terrainHeight(x,z){
 const a=3*floor(x/3),b=3*floor(z/3),u=(x-a)/3,v=(z-b)/3
 const side=height(a+3,b)*u+height(a,b+3)*v
 if(u+v<=1)return (1-u-v)*height(a,b)+side
 return (u+v-1)*height(a+3,b+3)+(1-u)*height(a,b+3)+(1-v)*height(a+3,b)
}
export function biome(x,z){
 const h=elevation(x,z)
 const t=district(x,z)
 if(t&&hypot(t.x-x,t.z-z)<20)return t.name
 if(abs(channel(x,z))<6)return 'Sapphire River'
 if(h>24)return 'Snowcrest Heights'
 if(t)return regions[t.zone]
 if(woodland(x,z))return 'Sunleaf Forest'
 if(h>12)return 'Blueglass Mountains'
 if(h>6)return 'The Foothills'
 return noise(x/39,z/39)>.58?'Golden Downs':'Wandering Fields'
}
const palette=[0xbae359,0xc4de54,0xd8de61,0x9ccd53,0xaed955,0x99cb4a,0xc3dd68,0xd0de67]
const wash=new T.Color()
const shade=new T.Color()
function tile(a,b){
 const X=a*30,Z=b*30,verts=[],indices=[],colors=[],routes=[]
 const vert=(x,y,z,c)=>{
 verts.push(x,y,z);colors.push(...shade.setHex(c).toArray());return verts.length/3-1
 }
 for(let j=0;j<=10;j++)for(let i=0;i<=10;i++){
 const x=X+i*3,z=Z+j*3,y=height(x,z)
 const band=noise(x/39,z/39),field=rand(floor((x+sin(z*.12)*3)/15),floor((z+sin(x*.09)*3)/12))
 let c=palette[floor(8*field)]
 if(band>.61&&y<8)c=field>.5?0xe5cf63:0xd3e053
 if(y>14)c=0x95cc58
 if(y>19)c=0x6fa779
 if(y>24+sin(x*.42)*1.5)c=0xf0f7ff
 if(woodland(x,z)&&y<19)c=field>.52?0x8dbe42:0x89b950
 if(abs(channel(x,z))<5.5)c=0xe7d585
 const t=district(x,z)
 if(t&&hypot(x-t.x,z-t.z)<19)c=field>.32?0xc4df64:0xbad859
 if(t&&y<23&&abs(channel(x,z))>5.5){
  const tone=[[0xffb5b3,0xc1df78],[0xc0e7fa,0xedfbff],[0xef9640,0xfcd762],[0x977bd4,0x5bafaa],[0x66c68a,0x95d961],[0xffc27a,0xffe1ac]][t.zone][field>.46?1:0]
  const blend=smooth(0,12,60-max(abs(x-t.i*120),abs(z-t.j*120)))
  c=shade.setHex(c).lerp(wash.setHex(tone),blend*(t.zone===1?.96:.84)).getHex()
 }
 if(hypot(x,z)<34)c=0xbacf64
 for(const [u,v] of keeps)if(abs(x-u)<2.12&&z-v>2&&z-v<15)c=0xd8b779
 routes.push(...trails(x,z))
 const k=vert(i*3,y-.024,j*3,c)
 if(i<10&&j<10)indices.push(k,k+11,k+1,k+1,k+11,k+12)
 }
 const g=new T.BufferGeometry()
 g.setIndex(indices);g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setAttribute('routes',new T.Float32BufferAttribute(routes,3))
 g.computeVertexNormals()
 return g
}
export function streamingLand(scene,material){
 const live=new Map()
 let last=''
 return (x,z)=>{
 const a=floor(x/30),b=floor(z/30),tag=a+'/'+b
 if(last===tag)return live.size
 last=tag
 for(const [key,m] of live){
 if(abs(a-m.userData.a)>6||abs(b-m.userData.b)>6){
 scene.remove(m);m.geometry.dispose();live.delete(key)
 }
 }
 for(let i=a-6;i<=a+6;i++)for(let j=b-6;j<=b+6;j++){
 let key=i+'/'+j
 if(live.has(key))continue
 const m=new T.Mesh(tile(i,j),material)
 m.receiveShadow=true;m.position.set(i*30,0,j*30);m.userData={a:i,b:j,terrain:true}
 scene.add(m);live.set(key,m)
 }
 return live.size
 }
}
