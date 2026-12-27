import * as T from './assets/three.module.min.js'
const {min,max,sin,cos,PI,abs,hypot}=Math
export function unfurl(m,yaw){
 const g=m.glide
 if(g){m.glide=null;m.air=.4;return}
 const angle=hypot(m.vx,m.vz)>1?Math.atan2(m.vx,m.vz):yaw+PI
 m.speed=hypot(m.vx,m.vz);m.air=0
 m.glide={angle,roll:0,age:0}
 m.rock=null;m.boost=false;m.queue=0
 m.vy=max(m.vy,-8)
}
export function catchWind(m){
 if(!m.glide||m.windReady>m.clock)return false
 m.windReady=m.clock+5;m.glide.lift=m.clock+1.48
 return true
}
export function steer(m,yaw,x,z,dt,sprint,dive){
 const g=m.glide
 g.age+=dt
 const dir=x||z?Math.atan2(x,z):yaw+PI
 const delta=Math.atan2(sin(dir-g.angle),cos(dir-g.angle))
 g.angle+=delta*(1-Math.exp(-5.6*dt*T.MathUtils.smoothstep(g.age,0,.33)))
 g.roll+=(max(-.48,min(.48,delta*.72))-g.roll)*(1-Math.exp(-6*dt))
 const speed=dive?18:sprint?17:12.4
 m.speed+=(speed-m.speed)*(1-Math.exp(-4*dt))
 m.vx=sin(g.angle)*m.speed;m.vz=cos(g.angle)*m.speed
 g.rising=m.clock<g.lift&&!dive
 g.dive=dive
}
export function lotus(player,art){
 const frame=new T.Group()
 frame.visible=false;player.add(frame)
 const cloth=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x19150d})
 const pieces=['SAIL_L','SAIL_R','GLIDER'].map(name=>{
  const o=new T.Mesh(art[name],cloth);frame.add(o);return o
 })
 const crystal=new T.OctahedronGeometry(1),glow=new T.MeshBasicMaterial({color:0xffe895})
 const sparks=Array.from({length:18},()=>{
  const o=new T.Mesh(crystal,glow);frame.add(o);return o
 })
 let previous=null,closed=0,lastHero=-1
 return (m,t,hero)=>{
  if(m.glide){previous=m.glide;closed=t;lastHero=hero}
  const g=m.glide||previous
  const retract=m.glide?0:T.MathUtils.smoothstep(t-closed,0,.18)
  frame.visible=!!g&&retract<1&&lastHero===hero
  if(!frame.visible){previous=null;return}
  frame.position.set(0,m.height+[2.94,3.65,3.72,2.73,3.21][hero],-.17)
  frame.rotation.z=g.roll*.59
  frame.rotation.x=(g.rising?-.16:g.dive?.2:0)+.035*sin(t*2.54)
  const fold=max(retract,1-T.MathUtils.smoothstep(g.age,0,.26))
  frame.scale.setScalar((1-.59*fold)*(1-retract))
  for(let i=0;i<2;i++)pieces[i].rotation.z=(i?1:-1)*(.039*sin(4*t)+fold*.58)
  cloth.emissive.setHex(g.rising?0x705228:0x17130d)
  for(let i=0;i<sparks.length;i++){
   const f=(t*1.33+i/18)%1,k=sin(f*PI)
   const o=sparks[i],r=g.rising?.071:.038
   o.position.set((i%2?1:-1)*(2.64+.22*sin(t+i)),.21-f*(g.rising?2.4:.48),-.69-f*4.4)
   o.scale.set(r*k,r*k,.19*k)
  }
 }
}
