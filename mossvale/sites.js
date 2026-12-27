// One paired clearing per district. Keep the footprint away from rivers, towns
// and the four original keeps. The same coordinates drive collision and terrain.
const {abs,round,hypot,min,max,cos,PI}=Math
export const names=['Lantern Boughs','Mooncap Grove','Briarline Station','Whalewind Mill','The Last Aerodrome']
const marks=new Map()
function point(i,j,s){
 const key=i+','+j+','+s
 if(marks.has(key))return marks.get(key)
 const k=((i*2+j*3+(s===1?1:0))%5+5)%5
 let x=i*120-s*21,z=j*120+s*42
 if(i===0&&j===1&&s===-1)x=32
 if(i===1&&!j&&s===1)x=80
 if(i===-1&&!j&&s===1)x=-145
 if(!i&&!j&&s===1)x=-22
 if(i===0&&j===-1&&s===1)x=38
 const p={key,x,z,k,name:names[k],approach:k===3?8:7,level:4.18+1.05*cos(i*44+j*71+s)}
 if(marks.size>230)marks.delete(marks.keys().next().value)
 marks.set(key,p);return p
}
export function around(x,z,r=158){
 const a=round(x/120),b=round(z/120),d=Math.ceil(r/120)+1,places=[]
 for(let i=a-d;i<=a+d;i++)for(let j=b-d;j<=b+d;j++)for(const s of [-1,1]){
  const t=point(i,j,s)
  if(hypot(t.x-x,t.z-z)<r)places.push(t)
 }
 return places.sort((a,b)=>hypot(x-a.x,z-a.z)-hypot(x-b.x,z-b.z))
}
export function guideposts(x,z){
 const kinds=new Set()
 return around(x,z,308).filter(t=>!kinds.has(t.k)&&kinds.add(t.k))
}
export function clearing(x,z){
 const i=round(x/120),j=round(z/120),u=x-120*i,v=z-120*j
 if(abs(abs(v)-42)>18)return
 const t=point(i,j,v>0?1:-1)
 if(abs(t.x-x)<18)return t
}
export function siteHeight(x,z,h){
 const t=clearing(x,z)
 if(!t)return h
 const dx=abs(t.x-x),dz=abs(t.z-z)
 const f=min(1,max(0,(max(dx-12,dz-7))/6))
 return t.level+(h-t.level)*f*f*(3-2*f)
}
export function reserved(x,z){
 const t=clearing(x,z)
 if(t&&abs(x-t.x)<14&&abs(z-t.z)<15)return true
 // Keep the south approach to a landmark open for the arrival camera.
 const ahead=clearing(x,z-22)
 return !!ahead&&abs(x-ahead.x)<(ahead.k===3?11:7)&&z-ahead.z<34
}
export function obstacle(x,z,pad=0){
 const t=clearing(x,z)
 if(!t)return false
 const a=x-t.x,b=z-t.z
 const rect=(u,v,w,d)=>abs(a-u)<w+pad&&abs(b-v)<d+pad
 if(t.k===0)return [-8,0,8].some(u=>rect(u,0,1.4,1.45))
 if(t.k===1)return rect(-5,0,1,1)||rect(5,-1,1,1)||rect(0,-.7,1.65,1.4)
 if(t.k===2)return rect(0,-1,6.86,1.46)||rect(-5,3,2.18,1.15)
 if(t.k===4)return rect(0,-1,4.85,2.76)||rect(6.6,3,2.18,1.15)
 return false
}
export function walkDeck(site,x,z){
 const u=x-site.x,v=z-site.z
 if(site.k===7)return hypot(u,v)<=33.84?site.level:null
 if(site.k===8)return hypot(u,v-23)<=12.55||hypot(u,v)<=12.55&&v>=10.9||site.unlocked&&hypot(u,v)<=12.55?site.level:null
 if(site.k===6)return hypot(u,v)<=12.55?site.level:null
 if(site.k===5){
  if(hypot(u,v)>8.15||hypot(u,v+3.9)<2.25||hypot(u-4,v-2)<1.36||hypot(u+5,v+1)<.89||u>4.4&&v<.4&&v> -4.63)return null
  return site.level+.05
 }
 if(site.k===3)return hypot(u,v/.89)<3.08&&hypot(u,v)>1.68?site.level:null
 for(const a of [-8,0,8]){
  const r=hypot(u-a,(v+.514)*.94)
  if(hypot(u-a,v/1.205)<2.76&&r>1.7)return site.level+4.8
 }
 if(abs(u)>9.56||abs(v-2.11)>.82)return null
 const t=abs(u)%8
 return site.level+4.8-(t>2&&t<6?.35*cos((t-4)*PI/4):0)
}
