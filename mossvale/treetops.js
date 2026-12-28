// All stations, ropes, interaction points and landing surfaces use world coordinates.
import {elevation} from './range.js'
import {outerHit} from './country.js'
import {grove,trunkHit} from './giants.js?v=21'
const {hypot,abs,cos,sin,PI,min,max,round,atan2}=Math
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const clamp=t=>max(0,min(1,t))
const smooth=t=>t*t*(3-2*t)
const unit=(a,b)=>({x:(b.x-a.x)/dist(a,b),z:(b.z-a.z)/dist(a,b)})
export const offset=(a,d,r,y=a.y)=>({x:a.x+d.x*r,y,z:a.z+d.z*r})
export const across=d=>({x:-d.z,z:d.x})
export const radius=3.25
const plans=new WeakMap()
const names=['Emberwatch','Birchbell','Dewdrop Hollow','Ivyrest']
const shops=['Honeycomb Bakery','Bough Inn','Cloud Tea House']
const colors=[[0xb9482b,0x25847a,0x407394],[0x477a97,0x427664,0xbd5b30],[0x668e36,0xdd7636,0x499e8a],[0x24685b,0x587aaa,0x9e4333]]
function gap(p,a,b){
 const x=b.x-a.x,z=b.z-a.z,t=clamp(((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z))
 return hypot(p.x-a.x-x*t,p.z-a.z-z*t)
}
// Face each porch into its triangle, keeping the cable and spans out of the trunks.
function station(t,b,c,angle){
 const u=unit(t,b),v=unit(t,c)
 const a=atan2(u.z+v.z,u.x+v.x)+angle
 const dir={x:cos(a),z:sin(a)}
 return {...offset(t,dir,t.r+2.94),dir,tree:t}
}
const twists=[[0,0,0]]
for(const a of [.65,-.65])twists.push([a,0,0],[0,a,0],[0,0,a],[a,a,a],[a,-a,a],[a,a,-a],[-a,a,a])
function choose(g){
 const ts=g.trees
 let best,score=-Infinity
 for(let i=0;i<ts.length;i++)for(let j=i+1;j<ts.length;j++)for(let k=j+1;k<ts.length;k++){
  const a=ts[i],b=ts[j],c=ts[k]
  if(min(dist(a,b),dist(b,c),dist(a,c))<9.3)continue
  for(const [A,B,C] of twists){
  const ps=[station(a,b,c,A),station(b,c,a,B),station(c,a,b,C)]
  const sides=ps.map((p,i)=>dist(p,ps[(i+1)%3]))
  const short=min(...sides),long=max(...sides)
  if(short<7.6||long>47||!Number.isFinite(short))continue
  const area=abs((ps[1].x-ps[0].x)*(ps[2].z-ps[0].z)-(ps[2].x-ps[0].x)*(ps[1].z-ps[0].z))
  if(area/long<5.2)continue
  const rank=short*.55-2*(abs(A)+abs(B)+abs(C))-abs(long-23)*.32+area/long*.75-.23*min(...ps.map(p=>dist(p,g)))
  if(rank<=score)continue
  if(ps.some(p=>ps.some(q=>q!==p&&gap(offset(p,p.dir,-2.26),p,q)<1.93)))continue
  if(ts.some(t=>ps.some((p,l)=>t!==p.tree&&dist(t,p)<t.r+2.9||
    gap(t,p,ps[(l+1)%3])<t.r+1.38)))continue
  score=rank
  // Longest side is the express line. Start at its end nearest the trail.
  const l=sides.indexOf(long)
  best=[ps[l],ps[(l+2)%3],ps[(l+1)%3]]
  if(dist(best[0],g)>dist(best[2],g))best.reverse()
  }
 }
 return best
}
export function span(a,b,cable=false){
 const dir=unit(a,b),end=unit(b,a),margin=cable?1.98:2.99
 const start=offset(a,dir,margin),finish=offset(b,end,margin)
 const length=dist(start,finish),sag=min(length*(cable?.047:.073),cable?1.12:1.36)
 const height=t=>start.y+(finish.y-start.y)*t-4*sag*t*(1-t)
 const point=t=>offset(start,dir,length*t,height(t))
 const along=p=>((p.x-start.x)*dir.x+(p.z-start.z)*dir.z)/length
 const side=p=>(p.z-start.z)*dir.x-(p.x-start.x)*dir.z
 return {a,b,start,finish,dir,length,sag,height,point,along,side,cable}
}
export function village(g){
 if(!g)return null
 if(plans.has(g))return plans.get(g)
 const ps=choose(g)
 if(!ps){plans.set(g,null);return null}
 const name=names[g.kind]
 const low=max(...ps.map(p=>p.tree.y))
 const high=min(...ps.map(p=>p.tree.y+p.tree.h))
 // Above the lower parasols, below the crown of the shortest host tree.
 const level=g.kind===2?max(...ps.map(p=>p.tree.y+.51*p.tree.h))+1.85:
   min(high-3,low+[21,17,15,17][g.kind])
 ps.forEach((p,i)=>{
  p.y=level;p.town=name;p.name=shops[i]
  p.color=colors[g.kind][i];p.shop=shops[i];p.room=[4,5,1][i]
  p.house=offset(p,p.dir,-2.26)
  p.door=offset(p,p.dir,-.45)
  const right=across(p.dir)
  // Search the clear side of each porch for an unobstructed descent.
  let best=-Infinity
  for(const sign of [-1,1])for(const angle of [1.44,1.74,1.15,2.02]){
   const d={x:p.dir.x*cos(angle)+sign*right.x*sin(angle),z:p.dir.z*cos(angle)+sign*right.z*sin(angle)}
   const vine=offset(p,d,3.32),base={...vine,y:elevation(vine.x,vine.z)}
   if(outerHit(base.x,base.z,.4)||trunkHit(base.x,base.z,.54))continue
   const space=min(...ps.filter(q=>q!==p).map(q=>gap(base,p,q)),dist(base,p.house)-.78,
    ...g.trees.map(t=>dist(base,t)-t.r))
   if(space>best){best=space;p.vine={dir:d,base,top:offset(p,d,2.48),lip:vine}}
  }
 })
 if(ps.some(p=>!p.vine)){plans.set(g,null);return null}
 const bridges=[span(ps[0],ps[1]),span(ps[1],ps[2])],line=span(ps[0],ps[2],true)
 line.middle=ps[1]
 for(const b of bridges){b.town=name;b.name='Rope bridge'}
 const result={name,ps,bridges,line,level,grove:g}
 plans.set(g,result)
 return result
}

// Follow the same parabola when drawing planks, walking across them and riding.
export function clearing(v,t){
 if(!v)return false
 return [...v.bridges,v.line].some(b=>gap(t,b.a,b.b)<10)
}
export function landing(v,p){
 for(const station of v.ps){
  if(dist(p,station)<=radius)return {s:station,h:v.level}
 }
 for(const bridge of v.bridges){
  const t=bridge.along(p)
  if(t>=0&&t<=1&&abs(bridge.side(p))<=1.07)return {s:bridge,h:bridge.height(t)}
 }
 return null
}
export function offer(v,pos){
 let best=null
 const near=(q,label,kind,data,r=1.38)=>{
  const d=dist(pos,q)
  if(abs(pos.y-q.y)<.84&&d<r&&(!best||d<best.d))best={kind,label,d,...data}
 }
 for(const p of v.ps){
  near(p.vine.base,'Climb vine · '+v.name,'vine',{p,up:true},2.1)
  near(p.vine.top,'Descend vine','vine',{p,up:false})
  near(p.door,'Enter '+p.shop,'door',{p},1.15)
 }
 near(v.line.start,'Zip to tea house','zip',{line:v.line,forward:true})
 near(v.line.finish,'Zip to bakery','zip',{line:v.line,forward:false})
 for(const b of v.bridges){
  near(b.start,'Cross to '+b.b.shop,'cross',{b,forward:true})
  near(b.finish,'Cross to '+b.a.shop,'cross',{b,forward:false})
 }
 return best
}
export function board(pos,m,o){
 const zip=o.kind==='zip',vine=o.p?.vine
 const length=zip?o.line.length:vine.top.y-vine.base.y
 const dir=zip?offset({x:0,z:0},o.line.dir,o.forward?1:-1,0):vine.dir
 m.transit={...o,from:{x:pos.x,y:pos.y,z:pos.z},duration:zip?1.33+length/13:1.2+length/6,
  yaw:atan2(dir.x,dir.z),t:0}
 m.perch=m.rock=m.aboard=null;m.support=false
 m.boost=false;m.height=m.vx=m.vz=m.speed=m.vy=m.air=m.queue=0
}
export function ride(pos,m,dt){
 const a=m.transit
 a.t=min(1,a.t+dt/a.duration)
 const t=a.t
 let point,end
 if(a.kind==='zip'){
  const k=smooth(clamp((t-.14)/.86))
  a.u=a.forward?k:1-k
  point=a.line.point(a.u)
  point.y+=.14*sin(PI*k)
  end=a.forward?a.line.b:a.line.a
 }else{
  const {base,lip,top,dir}=a.p.vine
  const k=a.up?t:1-t
  const hold=offset(lip,dir,.34)
  const pull=smooth(clamp((k-.83)/.17))
  const reach=smooth(clamp(k/.18))
  point={x:base.x+(hold.x-base.x)*reach+(top.x-hold.x)*pull,
         z:base.z+(hold.z-base.z)*reach+(top.z-hold.z)*pull,
         y:base.y+(top.y-base.y)*smooth(clamp((k-.08)/.86))+.18*sin(PI*pull)}
  end=a.up?a.p:null
 }
 const blend=smooth(clamp(t/.14))
 for(const key of ['x','y','z'])pos[key]=a.from[key]+(point[key]-a.from[key])*blend
 if(t>=1){
  m.transit=null;m.perch=end;m.support=!!end;m.land=.53
 }
 return a.kind==='vine'?a.yaw+PI:a.yaw
}
export function treetops(scene,canopy,build){
 const live=new Map()
 function update(pos,m){
  const i=round(pos.x/120),j=round((pos.z-60)/120),keep=new Set(),lights=[]
  for(let x=i-1;x<=i+1;x++)for(let z=j-1;z<=j+1;z++){
   const d=hypot(pos.x-x*120,pos.z-z*120-60)
   if(d>116)continue
   const key=x+','+z
   let entry=live.get(key)
   if(!entry){
    const v=village(grove(x,z))
    if(!v)continue
    const roofs=v.ps.map(p=>canopy.house(p.house.x,p.y,p.house.z,p.shop))
    entry={v,roofs,art:build(v)}
    live.set(key,entry)
   }
   keep.add(key)
   entry.art.update(m.transit)
   if(d<65)lights.push(...entry.art.lights)
  }
  for(const [key,e] of live)if(!keep.has(key)){
   e.roofs.forEach(drop=>drop());e.art.dispose();live.delete(key)
  }
  scene.userData.treeLights=lights
 }
 const at=(x,z)=>live.get(round(x/120)+','+round((z-60)/120))?.v
 function floor(x,z,feet,allow){
  const v=at(x,z)
  if(!v||feet+allow<v.level-1.4)return null
  const h=landing(v,{x,z})
  return h&&h.h<=feet+allow?h:null
 }
 function blocked(x,z,y){
  const v=at(x,z)
  return v&&y>v.level-.5&&y<v.level+2.55&&v.ps.some(p=>dist({x,z},p.house)<1.64)
 }
 function prompt(p,m){
  const v=at(p.x,p.z)
  if(v&&!m.transit&&!m.climbing&&!m.action&&!m.height&&!m.glide)return offer(v,p)
 }
 return canopy.towns={update,at,floor,blocked,prompt,get count(){return live.size}}
}
