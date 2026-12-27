import {obstacle} from './sites.js'
// World coordinates determine the same place on every return visit.
const {abs,sin,cos,floor,hypot,min,max,round}=Math
export function seed(a,b,n=0){
 let h=Math.imul(a+37,1274126177)^Math.imul(b-81,1597334677)^Math.imul(n,747796405)
 h=Math.imul(h^(h>>>16),0x45d9f3b);return ((h^(h>>>16))>>>0)/4294967296
}
const names=['Lily','Hazel','Amber','Honey','Briar','Thistle','Wren','Cherry','Clover','Juniper','Mist','Summer','Fern','Willow','Oak','Bluebell','Poppy','Maple','Rowan','Dawn']
const endings=['mere','haven','moor','wick','brook','vale','wood','glen','field','ford','spring','bury']
export const regions=['Sakura Terraces','Frostpine','Amberwood','Moonfen','Jade Reach','Coral Sands']
export const capitals=[[2,0,'Petalbridge'],[1,-2,'Snowbell'],[-2,-1,'Ciderwick'],[-2,1,'Moonglass'],[0,2,'Bamboo Hollow'],[2,2,'Shellwind']]
const cache=new Map()
export const steppe=120
export function province(i,j){
 if(!i&&!j)return null
 const key=i+','+j
 if(cache.has(key))return cache.get(key)
 const rand=n=>seed(i,j,n),ring=max(abs(i),abs(j))
 const fixed=capitals.findIndex(([a,b])=>a===i&&b===j)
 const zone=fixed>=0?fixed:floor(rand(102)*6)
 const castle=fixed>=0?false:ring===1?!!(i&&j):((i+2*j)%4===0||rand(2)>.83)
 let x=i*120+round(28*(rand(5)-.5)),z=j*120+round(27*(rand(6)-.5))
 if(i===0&&j===-1){x=13;z=-87}
 if(i===0&&j===1){x=-11;z=94}
 if(i===1&&!j){x=114;z=-13}
 if(i===-1&&j===1){x=-129;z=129}
 const y=3.15+rand(7)*3.85
 const name=fixed>=0?capitals[fixed][2]:names[floor(20*rand(3))]+endings[floor(12*rand(4))]+(castle?[' Citadel',' Castle',' Keep'][floor(rand(10)*3)]:'')
 // The other diagonal holds the older landmarks. Keep a long approach
 // between the village and the trail, and reserve a flat footprint.
 let side=(x-i*120)*21+(z-j*120)*39>0?-1:1
 if(i===1&&!j)side=-1
 if(!i&&j===1)side=1
 if(i===-1&&j===1)side=1
 const course={flip:fixed<0&&rand(111)<.5?-1:1,x:i*120+side*21,z:j*120+side*39,y:y+.8,phase:rand(101)*6.28,
   cave:fixed>=0||rand(104)<.39?(zone%2?3:4):0,curve:Math.round(rand(105)*2)-1}
 const town={x,y,z,name,key,zone,course,castle,i,j,houses:[],walls:[],style:zone%5}
 function cottage(u,v,type){
  town.houses.push({x:x+u,z:z+v,type,name:['','Tea house','','Market','Bakery','Inn','','Post','','Star tower'][type]})
  town.walls.push([u,v,2.67,2.14])
 }
 if(castle){
  town.walls.push([0,-6.5,8.25,2.85],[-7.25,1,1.05,5.5],[7.25,1,1.05,5.5],[-5.14,6,3.48,1.44],[5.14,6,3.48,1.44])
  town.houses.push({x,z:z-5.2,name,type:10+floor(rand(30)*4),keep:true})
  if(rand(22)>.35)cottage(-13,3,5)
  cottage(13,2,1)
 }else{
  const trades=[4,1,3,5,7],offset=floor(rand(17)*5)
  const plan=[[[-7,-5],[1,-8],[9,-4],[-10,4],[10,5]],
   [[-10,-6],[0,-9],[10,-6],[-9,5],[9,5]],
   [[-8,-7],[1,-8],[10,-6],[-11,3],[10,5]]][fixed<0?0:zone%3]
  plan.slice(0,4+(rand(31)>.4?1:0)).forEach(([u,v],n)=>cottage(u+round(rand(55+n)*2-1),v+round(rand(n+38)*2-1),trades[(n+offset)%5]))
 }
 if(cache.size>=196)cache.delete(cache.keys().next().value)
 cache.set(key,town)
 return town
}
export function district(x,z){return province(round(x/120),round(z/120))}
export function outerHit(x,z,pad=0){
 if(obstacle(x,z,pad))return true
 const t=district(x,z)
 if(!t||abs(x-t.x)>18||abs(z-t.z)>15)return false
 return t.walls.some(([u,v,w,d])=>abs(x-t.x-u)<w+pad&&abs(z-t.z-v)<d+pad)
}
export function nearby(x,z,reach=235){
 const out=[],n=Math.ceil(reach/120)+1
 for(let i=round(x/120)-n;i<=round(x/120)+n;i++)for(let j=round(z/120)-n;j<=round(z/120)+n;j++){
 const t=province(i,j)
 if(t&&hypot(t.x-x,t.z-z)<reach)out.push(t)
 }
 return out.sort((a,b)=>hypot(a.x-x,a.z-z)-hypot(b.x-x,b.z-z))
}
export function river(i,z){
 let x=(i+.5)*120+10*sin(.042*z+i*4)+4*sin(.079*z+2*i)+3*cos(.018*z+i)
 if((i===-1||i===0)&&abs(z)<70){
 const f=min(1,max(0,(abs(z)-23)/47))
 x=x*f+((i+.5)*150+3*sin(z*.091))*(1-f)
 }
 return x
}
export function channel(x,z){return x-river(floor(x/120),z)}
export const width=z=>3.91+.48*sin(z*.106)
export function crossing(x,z){
 const line=round((z-6)/60)*60+6
 return abs(z-line)<1.55&&abs(x-river(floor(x/120),line))<7.5
}
export function waterLevel(x,z){
 const d=abs(channel(x,z))
 return d<8.5&&crossing(x,z)?2.52:d<width(z)?1.79:0
}
export function woodland(x,z){
 return sin(.088*x+.036*z)+cos(.083*z-.031*x)+.53*cos(.15*x+.095*z)>.73
}
export function nearDoor(x,z){
 const place=district(x,z)
 if(!place)return null
 for(const h of place.houses)if(hypot(x-h.x,z-h.z-(h.keep?3.1:3.32))<2.02)return h
 return null
}

// Continuous trail coordinates. Alternating signs keep opposite cell boundaries
// the same color and prevent spurious paths where neighboring tiles meet.
export function trails(x,z){
 const i=round(x/120),j=round((z-6)/120)
 const t=province(i,j)
 const smooth=q=>{q=min(1,max(0,q));return q*q*(3-2*q)}
 const u=t?t.x:0,v=t?t.z+14:6
 const d=abs(x-u),h=z-v
 const towardsBank=Math.max(smooth((d-9)/27),1-smooth((abs(channel(x,z))-8)/16))
 const bend=(1-towardsBank)*(v-6-120*j+min(1,d*.061)*2.82*sin(x*.21+j))
 const path=z-6-120*j-bend
 const around=t?smooth((1-h)/12)*(1-smooth((-h-23)/11)):0
 const vertical=x-i*120-(1-smooth((abs(z-j*120)-31)/26))*(u-i*120-19*around+smooth((abs(h)-16)/20)*4.2*sin(z*.196+i))
 return [vertical*(i%2?-1:1),path*(j%2?-1:1),smooth((hypot(x,z)-32)/9)*smooth((abs(channel(x,z))-3.9)/2)]
}
