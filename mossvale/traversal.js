// Windline. All attachment coordinates are world-space, including streamed sites.
const {abs,cos,sin,hypot,max,min,atan2,exp}=Math
const clamp=(x,a,b)=>max(a,min(b,x))
export function makeTraversal(nearby,height){
 function aim(p,m,yaw,zone=0){
  const y=p.y+m.height,fx=-sin(yaw),fz=-cos(yaw)
  let best=null
  for(const s of nearby(p.x,p.z,32,zone)){
   if(s===m.perch||s.shape==='steps'||s===m.lastHook&&m.clock<m.rehook)continue
   const u=s.x-p.x,v=s.z-p.z,d=hypot(u,v)
   if(d<2.85||d>32)continue
   const facing=(u*fx+v*fz)/d
   if(facing<.53)continue
   let x=s.x,z=s.z
   if(!s.tree&&s.shape!=='turret'){
    // Aim near the visible eave rather than pulling through the roof.
    const k=min((s.w-.32)/(abs(u)||.001),(s.d-.32)/(abs(v)||.001),.82)
    x-=k*u;z-=k*v
   }
   const h=height(s,x,z)
   if(!Number.isFinite(h)||h<y-3.5||h>y+25)continue
   const score=(1-facing)*36+abs(d-12)*.36+max(0,y+2-h)*1.4
   if(!best||score<best.score)best={s,x,z,y:h+.46,score,d:hypot(x-p.x,z-p.z)}
  }
  return best
 }
 function face(p,m,zone=0){
  let best=null
  for(const s of nearby(p.x,p.z,3,zone)){
   if(s.base!=null&&p.y+m.height<s.base||s.tree||s.shape==='steps'||s===m.perch)continue
   const u=p.x-s.x,v=p.z-s.z,round=s.shape==='turret'
   let nx=0,nz=0,x,z,gap
   if(round){
    const d=hypot(u,v)||1
    nx=u/d;nz=v/d;gap=d-s.w
    x=s.x+nx*s.w;z=s.z+nz*s.w
   }else{
    if(abs(u)>s.w+.36&&abs(v)>s.d+.36)continue
    if(abs(u)-s.w>abs(v)-s.d)nx=Math.sign(u)||1
    else nz=Math.sign(v)||1
    x=s.x+clamp(u,-s.w,s.w);z=s.z+clamp(v,-s.d,s.d)
    gap=nx?abs(u)-s.w:abs(v)-s.d
    if(nx)x=s.x+nx*s.w
    else z=s.z+nz*s.d
   }
   if(gap>1.26||gap< -1.18)continue
   const h=height(s,x-nx*.045,z-nz*.045)
   if(!Number.isFinite(h)||h<p.y+m.height+.02)continue
   const score=abs(gap-.3)
   if(!best||score<best.score)best={s,x,z,nx,nz,h,round,score}
  }
  return best
 }
 function take(m,action){
  m.glide=m.perch=m.rock=m.aboard=null;m.support=m.boost=false
  m.queue=m.land=m.air=0;m.action=action
 }
 function hook(p,m,a){
  if(!a)return false
  const y=p.y+m.height,dx=a.x-p.x,dz=a.z-p.z,d=hypot(dx,dz)||1
  const length=hypot(dx,dz,a.y-y-1.45)
  const rising=a.y-y
  const grounded=!m.glide&&!m.action&&m.height<.05
  const start=hypot(m.vx,m.vz)
  // Preserve the incoming tangent on a transfer. A launch from rest
  // gets a short assisted takeoff so the line can clear the lip.
  const impulse=max(0,7-start)
  const span=clamp(rising-2.4,2.45,min(10,length*.76))
  take(m,{kind:'swing',a,length,age:0,origin:m.perch,span:min(length,span),
   reel:0,roll:0,tension:0,launch:grounded})
  m.height=max(.02,m.height)
  m.vx+=dx/d*impulse;m.vz+=dz/d*impulse
  if(grounded)m.vy=max(m.vy,clamp(5.65+rising*.43,5,11))
  m.speed=hypot(m.vx,m.vz)
  return true
 }
 function release(m,boost=true){
  const b=m.action
  if(!b)return
  if(b.a){m.lastHook=b.a.s;m.rehook=m.clock+.47}
  else{
   const kick=boost?6.5:2
   m.vx+=b.nx*kick;m.vz+=b.nz*kick
  }
  m.air=boost?.8:.29;m.action=null
  if(!b.a)m.vy=boost?max(6.2,m.vy):min(0,m.vy)
  else if(!boost)m.vy=min(0,m.vy)
  m.speed=hypot(m.vx,m.vz)
  m.height=max(.025,m.height);m.lock=m.clock+.31
 }
 function hang(p,m,f){
  take(m,{...f,kind:'hang',age:0,fromX:p.x,fromZ:p.z,fromH:m.height})
  m.height=max(.03,m.height)
  m.vx=m.vz=m.vy=m.speed=0
 }
 function wall(p,m,f,dx,dz){
  if(!f)return false
  const dh=f.h-p.y-m.height
  if(dh<=1.68){hang(p,m,f);return true}
  const sign=(-f.nz*dx+f.nx*dz)<0?-1:1
  const speed=clamp(abs(-f.nz*m.vx+f.nx*m.vz),7,14)
  take(m,{...f,sign,kind:'wall',age:0,speed,fromX:p.x,fromZ:p.z})
  m.height=max(.08,m.height);m.vy=clamp(m.vy,4.5,7.2)
  return true
 }
 function pull(p,m){
  const b=m.action
  if(b?.kind!=='hang')return
  const x=b.x-b.nx*.47,z=b.z-b.nz*.47,h=height(b.s,x,z)
  if(!Number.isFinite(h)){release(m);return}
  m.action=null
  m.climbing={x:p.x,z:p.z,y:p.y+m.height,t:0,duration:.52,
   route:{s:b.s,x,z,h,lipX:p.x,lipZ:p.z,dx:-b.nx,dz:-b.nz}}
  m.height=0;p.y=m.climbing.y
 }
 function step(p,m,dt,dx,dz,floor,zone,tight=false){
  const b=m.action
  b.age+=dt
  if(b.kind==='hang'){
   const u=min(1,b.age/.125),k=u*u*(3-2*u)
   p.x=b.fromX+(b.x+b.nx*.35-b.fromX)*k;p.z=b.fromZ+(b.z+b.nz*.35-b.fromZ)*k
   m.height=b.fromH+(max(.03,b.h-p.y-1.42)-b.fromH)*k
   return atan2(-b.nx,-b.nz)
  }
  if(b.kind==='wall'){
   const {s,sign}=b
   b.speed=7+(b.speed-7)*exp(-1.65*dt)
   if(b.round){
    const a=atan2(b.nz,b.nx)+sign*dt*b.speed/(s.w+.32)
    b.nx=cos(a);b.nz=sin(a)
    b.x=s.x+s.w*b.nx;b.z=s.z+s.w*b.nz
   }else{
    b.x-=b.nz*sign*dt*b.speed;b.z+=b.nx*sign*dt*b.speed
    if(abs(b.x-s.x)>s.w+.001||abs(b.z-s.z)>s.d+.001){
     release(m);return atan2(m.vx,m.vz)
    }
   }
   const settle=min(1,b.age/.115)
   p.x=b.fromX+(b.x+b.nx*.32-b.fromX)*settle
   p.z=b.fromZ+(b.z+b.nz*.32-b.fromZ)*settle
   b.h=height(s,b.x-b.nx*.045,b.z-b.nz*.045)
   m.vx=-b.nz*sign*b.speed;m.vz=b.nx*sign*b.speed;m.vy-=4.25*dt
   const y=p.y+m.height+m.vy*dt
   p.y=floor(p.x,p.z);m.height=max(.02,y-p.y)
   if(b.h-y<=1.52)hang(p,m,b)
   else if(b.age>1.58)release(m,false)
  }else{
   const {a}=b
   // Reel in on the approach. Project the harness onto a sphere and
   // remove only outward radial velocity, leaving tangential motion intact.
   let y=p.y+m.height
   const distance=hypot(dx,dz)||1
   // Steer along the tangent plane. Gravity supplies the downward arc.
   const ax=p.x-a.x,ay=y+1.45-a.y,az=p.z-a.z
   const dot=(dx*ax+dz*az)/max(.01,ax*ax+ay*ay+az*az)
   const effort=15/distance
   m.vx+=(dx-ax*dot)*effort*dt;m.vz+=(dz-az*dot)*effort*dt
   m.vy-=dt*(17.4+ay*dot*effort)
   const drag=exp(-.086*dt)*min(1,23/max(1,hypot(m.vx,m.vy,m.vz)))
   m.vx*=drag;m.vz*=drag;m.vy*=drag
   p.x+=m.vx*dt;p.z+=m.vz*dt;y+=m.vy*dt
   const u=p.x-a.x,v=y+1.45-a.y,w=p.z-a.z,r=hypot(u,v,w)||1
   // A damped winch eases into tension. Holding Shift takes in more line.
   const goal=tight?1.95:b.span
   const wanted=clamp((b.length-goal)*3.5,0,tight?14:10.8)
   b.reel+=(wanted-b.reel)*(1-exp(-12*dt))
   b.length=max(min(goal,b.length),b.length-dt*b.reel)
   b.tension+=(clamp((r-b.length)*14,0,1)-b.tension)*(1-exp(-14*dt))
   const bank=clamp((u*m.vz-w*m.vx)/max(1,r)*.048,-.57,.57)
   b.roll+=(bank-b.roll)*(1-exp(-7*dt))
   if(r>b.length){
    const k=(r-b.length)/r,out=max(0,((m.vx*u+m.vy*v+m.vz*w)/r+b.reel)/r)
    p.x-=u*k;y-=v*k;p.z-=w*k
    m.vx-=u*out;m.vy-=v*out;m.vz-=w*out
   }
   // Slide around solid drums and under eaves. Keep the tangential speed.
   for(const s of nearby(p.x,p.z,2,zone)){
    if(s.base!=null&&y<s.base||s.shape==='steps'||s===b.origin&&b.age<.35)continue
    const x=p.x-s.x,z=p.z-s.z
    const top=height(s,p.x,p.z)
    if(!s.tree&&y>=s.h-.03&&top>y&&b.age>.15){
     // The hero has met the rising roof. Settle on it without passing through.
     p.y=top;m.height=m.vy=m.vx=m.vz=m.speed=0
     m.support=true;m.perch=s;m.action=null;m.land=.74
     return atan2(-x,-z)
    }
    if(y>=s.h-.02)continue
    let nx=0,nz=0,depth
    if(s.tree||s.shape==='turret'){
     const d=hypot(x,z)||.001
     depth=(s.radius?s.radius+.28:s.tree?.54:s.w*.78+.31)-d
     if(depth<=0)continue
     nx=x/d;nz=z/d
    }else{
     const u=s.w+.12-abs(x),v=s.d+.12-abs(z)
     if(u<=0||v<=0)continue
     depth=min(u,v)
     if(u<v)nx=Math.sign(x)||1
     else nz=Math.sign(z)||1
    }
    p.x+=nx*depth;p.z+=nz*depth
    const inward=min(0,nx*m.vx+nz*m.vz)
    m.vx-=nx*inward;m.vz-=nz*inward
    if(s===a.s&&y<s.h-1.43){
     if(!s.tree)m.vy=max(m.vy,5.5)
     if(hypot(m.vx,m.vz)<2){
      const sign=dx*nz-dz*nx<0?-1:1
      m.vx+=nz*sign*3.7;m.vz-=nx*sign*3.7
     }
    }
   }
   p.y=floor(p.x,p.z)
   if(y<p.y+.28){y=p.y+.28;m.vy=max(0,m.vy)}
   m.height=y-p.y
   const f=face(p,m,zone)
   if(f&&f.h-y>0&&f.h-y<1.66&&b.age>.2&&f.s===a.s)hang(p,m,f)
   else if(b.age>8)release(m)
  }
  m.speed=hypot(m.vx,m.vz)
  return atan2(m.vx,m.vz)
 }
 return {aim,face,hook,release,hang,wall,pull,step}
}
