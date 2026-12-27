import {district} from './country.js'
const {abs,min,max,sin,cos,hypot}=Math
export const pads=[[6,7],[9,4],[6,1]]
export function stone(q,i,t){
 return {x:q.x+q.flip*(q.curve*(i?1.55:.54)+sin(t*1.2+q.phase+i*2.8)*1.12),
  z:q.z+2.7-i*4.05,y:q.y+3.96+i*.46+.17*cos(t*1.35+i)}
}
export const crates=[[-4.04,9.1,.86],[-5.4,9.1,1.61]]
export const covers=(o,x,z,pad=0)=>abs(x-o.x)<o.a+pad&&abs(z-o.z)<o.b+pad&&(o.rect||((x-o.x)/(o.a+pad))**2+((z-o.z)/(o.b+pad))**2<1)
// Horizontal movement tests solid sides first. For one-way platforms, test
// crossings from above with the same simulation clock as the rendered rocks.
export function groundStep(p,m,dt,ground,blocks,ledge=null){
 const clock=m.clock||0,t=district(p.x,p.z),q=t?.course
 let y=m.support||m.height||m.vy?p.y+m.height:ground
 if(m.rock!=null&&q&&!m.height){
  const u=stone(q,m.rock,clock-dt),v=stone(q,m.rock,clock)
  p.x+=v.x-u.x;y+=v.y-u.y
 }
 let floor=ground,on=null
 if(ledge&&ledge.h>floor){
  floor=ledge.h
  // Maintain contact while descending a curved roof. A step beyond the
  // supporting shape keeps its absolute altitude and starts a real fall.
  if(m.perch&&!m.height&&!m.glide&&abs(y-floor)<.48)y=floor
 }
 const top=(h,id=null)=>{if(h>floor&&y>=h-.065){floor=h;on=id}}
 if(!t){
  for(const o of blocks)if(o.top&&covers(o,p.x,p.z))top(o.top)
 }else{
  const x=p.x-t.x,z=p.z-t.z
  if(abs(abs(x)-6.32)<3.14&&abs(z-11)<.22)top(t.y+1.09)
  if(!t.castle){
   if(abs(x+5.77)<.91&&abs(z-7.31)<.59)top(t.y+.93)
   for(let j=0;j<2;j++)if(hypot(abs(x)-8.012-.84*j,z-9.96-.28*j)<.54)top(t.y+.944)
  }
  const u=p.x-q.x,v=p.z-q.z
  if(abs(u)<13&&abs(v)<16){
   for(const [a,b] of pads)if(hypot(q.flip*u-a,v-b)<1.74)top(q.y+.61)
   if(abs(u)<1.08&&v< -4.94&&v> -13.75)top(q.y+4.97)
   for(let i=0;i<2;i++){
    const r=stone(q,i,clock)
    if(hypot(p.x-r.x,p.z-r.z)<2.12)top(r.y,i)
   }
   if(hypot(u,v-8)<2.12&&y<=q.y+1.6&&m.vy<=0){
    floor=y=q.y+1.55;m.vy=13.2;m.queue=0;m.land=0;m.boost=true
   }
  }
 }
 if(m.queue>0&&m.height<.001&&m.vy===0){m.vy=m.perch?8.52:7.21;m.queue=0;m.land=0}
 m.queue=max(0,m.queue-dt)
 if(m.glide){
  const g=m.glide
  const rate=g.dive?-9:g.rising?8.6:-.91
  m.vy+=(rate-m.vy)*(1-Math.exp(-5*dt))
  y=min(75,y+m.vy*dt)
 }else{
  y+=m.vy*dt-9.86*dt*dt;m.vy-=19.72*dt
 }
 if(y<=floor+.002&&m.vy<=0){
  if(m.height>.02)m.land=1
  if(m.glide){m.vx*=.14;m.vz*=.14;m.speed*=.14}
  y=floor;m.vy=0;m.boost=false;m.glide=null
 }
 m.height=max(0,y-floor);m.support=floor>ground;m.rock=m.height===0?on:null
 m.perch=!m.height&&floor===ledge?.h?ledge.s:null
 p.y=floor
}
