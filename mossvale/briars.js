import * as T from './assets/three.module.min.js'
import {elevation,keeps} from './range.js'
import {district,waterLevel} from './country.js'
import {around} from './sites.js'

const {cos,sin,hypot,min,max}=Math
export function sanctuary(p){
 if(hypot(p.x,p.z)<32)return true
 const town=district(p.x,p.z)
 if(town&&(hypot(town.x-p.x,town.z-p.z)<17||hypot(town.course.x-p.x,town.course.z-p.z)<17))return true
 return keeps.some(([x,z])=>hypot(x-p.x,z-p.z)<10)||around(p.x,p.z,11).length>0
}
import {battleArt} from './spells.js'
export const kits=[
 ['Seed shot','Briar bloom','Grow a healing grove that binds enemies and restores two hearts.',0x67ffae,.49,8],
 ['Fire flask','Wildfire','Shatter a flask on impact and leave a burning field.',0xff842e,.64,6],
 ['Ice lance','Starfall','Call down three waves of frost and freeze nearby monsters.',0x79eaff,.58,7],
 ['Blade rush','Sun aegis','Lunge into reach, spin your sword and block hits for three seconds.',0xffd34b,.52,7],
 ['Storm spark','Thunder road','Chain lightning through the pack and strike the nearest foe four times.',0xc8a4ff,.43,6]
]
export const foes=['Briar wisp','Luna moth','Cinder drake','Crag sentinel','Vespera','Orrun','Nacre','Solara','Rime','Mora']
export const courts=[
 {k:6,x:50,z:0,level:33,name:'Moonrise Court',title:'Queen of Moths',gift:'Moon charm · 15% faster spell recovery'},
 {k:6,x:-50,z:0,level:37,name:'Sunforge Court',title:'The Antler King',gift:'Sun crest · One extra heart'},
 {k:6,x:145,z:200,level:56,name:'Tidal Archive',gift:'Reef trident'},
 {k:6,x:-145,z:200,level:56,name:'Ashen Kiln',gift:'Ember plate'},
 {k:6,x:290,z:200,level:56,name:'Frostfang Crypt',gift:'Glacial fang'},
 {k:6,x:-290,z:200,level:56,name:'Heartroot Hollow',gift:'Heartwood mail'}
]
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const bearing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
const full=2*Math.PI
const saveKey='mossvale.hunts.1'
export function briars(scene,art,rng=Math.random,storage,progress){
 const fx=battleArt(scene,art),enemies=[],traces=[],delayed=[],shots=[],zones=[],events=[]
 const data={shards:0,wins:0,moon:0,sun:0}
 let saved=true
 try{
  storage??=globalThis.localStorage
  const src=JSON.parse(storage.getItem(saveKey)||'{}')
  for(const k in data)if(Number.isSafeInteger(src[k])&&src[k]>0)data[k]=src[k]
 }catch{saved=false}
 const stats=()=>progress?.stats()??{power:0,hearts:0,heal:1,recovery:1,dodge:1}
 const hearts=()=>5+Number(data.sun>0)+stats().hearts
 const rank=()=>min(10,Math.floor(data.shards/20))
 const available={j:0,k:0,l:0,x:0},duration={j:1,k:1,l:1,x:1}
 let hp=hearts(),guard=0,t=0,next=0,active=false,hero=0,attack=null,arena=null,boss=null,won=false,combo=0,last=-5,leap=null
 const ground=q=>arena?arena.level:elevation(q.x,q.z)
 const point=(q,h=0)=>({x:q.x,y:ground(q)+h,z:q.z})
 const living=a=>a.hp>0&&a.fade>.39
 const target=p=>enemies.filter(living).sort((a,b)=>distance(a,p)-distance(b,p))[0]
 const burst=(q,c,r=1,type='burst',life=.42,from,dir=0)=>traces.push({...q,c,r,type,life,from,dir,start:t})
 const after=(s,fn)=>delayed.push({at:t+s,fn})
 const heal=n=>{hp=min(hearts(),hp+n)}
 function clear(){
  for(const a of enemies)a.model.dispose()
  for(const group of [enemies,traces,delayed,shots,zones,events])group.length=0
  active=won=fx.floor.visible=false;arena=boss=attack=leap=null;fx.begin()
  guard=combo=0;last=-5
 }
 function reset(){
  clear();hp=hearts();next=0
  for(const k in available)available[k]=0
 }
 function spawn(kind,x,z){
  const size=[1,.68,1.16,.93,1.81,1.83,1,1,.81,.82][kind],maxHP=[31,35,42,66,390,530,660,750,790,840][kind]
  const a={x,z,kind,hp:maxHP,maxHP,start:t,size,fade:0,hit:0,frozen:0,move:null,next:t+1.45,seq:0,phase:1,model:fx.creature(kind,size)}
  enemies.push(a);return a
 }
 function patrol(site,i,stage){
  if(progress?.data.peace)return
  clear();arena=site;active=true
  spawn([0,1,2,3,0][i],site.x,site.z+21)
  if(stage===2)spawn([0,3,0,1,2][i],site.x+(i===1?3:-3),site.z+17)
 }
 function start(id){
  if(progress?.data.peace)return null
  reset();arena=courts[id];active=true
  fx.selectFloor(id);fx.floor.visible=true;fx.floor.position.set(arena.x,arena.level-.037,arena.z)
  boss=spawn(4+id,arena.x,arena.z-4.6)
  return arena
 }
 function harm(a,n,c,freeze=0){
  if(!a||a.hp<=0||won)return
  const damage=Math.round(n*(1+.05*rank()+stats().power*.01))
  a.hp=max(0,a.hp-damage);a.hit=t+.118
  if(freeze)a.frozen=max(a.frozen,t+freeze*(a===boss?.29:1))
  events.push({...point(a,1.91*a.size),damage,c})
  burst(point(a,.74*a.size),c)
  if(a.hp)return
  a.fall=t;a.move=null
  let reward=[2,3,4,5,30,45,55,65,75,85][a.kind],gift=''
  if(a===boss){
   const key=a.kind===4?'moon':a.kind===5?'sun':null
   if(key){if(!data[key])gift=arena.gift;data[key]++}
   won=true;shots.length=zones.length=delayed.length=0
   for(const other of enemies){other.hp=0;other.fall=t;other.move=null}
   heal(hearts())
  }else if(!arena||arena.k===8)heal(stats().heal)
  if(progress)gift=[gift,progress.reward(a.kind,rng)].filter(Boolean).join(' · ')
  data.shards+=reward;data.wins++
  try{storage.setItem(saveKey,JSON.stringify(data))}catch{saved=false}
  events.push({reward,gift,name:foes[a.kind],victory:won})
  burst(point(a,.4),0x8affef,2.72,'burst',.77)
 }
 function step(p,angle,length,blocked){
  const n=Math.ceil(length/.16)
  for(let i=0;i<n;i++){
   const x=p.x+sin(angle)*length/n,z=p.z+cos(angle)*length/n
   if(blocked(x,z,.31)||(!arena&&absHeight(x,z,p)>.7))break
   p.x=x;p.z=z;p.y=ground(p)
  }
 }
 function absHeight(x,z,p){return Math.abs(elevation(x,z)-ground(p))}
 function cast(key,p,dir,blocked=()=>false){
  if(!hp||!active||won||t<available[key]||!(key in available))return false
  const a=target(p),id=hero,[,,,c,base,skill]=kits[id],special=key==='k'
  if(key==='l'){
   leap={dir,end:t+.217};guard=max(guard,t+.48)
   burst(point(p),0xfff3bc,1.49,'ring');attack=null
  }else{
   if(attack&&(t<attack.release||attack.key==='k'&&key==='j'))return false
   if(key!=='x'&&(!a||distance(a,p)>19))return false
   const aim=a?bearing(p,a):dir
   const length=key==='x'?.54:special?.829:base*.95
   attack={id,key,aim,start:t,release:t+length*.33,length,released:false,a,blocked}
   burst(point(p,.12),key==='x'?0xf7ffe1:c,special?2.23:1.17,'ring',.39)
  }
  const cd=key==='x'?4:key==='l'?1.45*stats().dodge:special?skill*stats().recovery*(data.moon?.85:1):base
  available[key]=t+cd;duration[key]=cd
  return true
 }
 function release(p,q){
  const {id,key,aim,blocked}=q,c=kits[id][3],a=q.a?.hp?q.a:target(p)
  const from=point(p,1.31+(p.jump||0))
  function area(origin,r,n,color,freeze=0){
   for(const b of enemies)if(living(b)&&distance(origin,b)<=r+.32*b.size)harm(b,n,color,freeze)
  }
  if(key==='x'){
   burst(point(p),0x98ffe9,8,'ring',.47)
   for(const b of enemies)if(living(b)&&distance(p,b)<8){
    harm(b,8,0xabffe5,.95)
    if(b!==boss){b.move=null;step(b,bearing(p,b),2.52,blocked)}
   }
   shots.length=0;return
  }
  if(!a)return
  const end=point(a,a.size)
  if(key==='j'){
   combo=t-last<1.18?(combo+1)%3:0;last=t
   const bonus=combo===2?1.52:1
   if(id<2){
    burst(end,c,1,id?'flask':'seed',.24,from)
    after(.24,()=>id?area(a,2.5,15*bonus,c):harm(a,11*bonus,c))
   }else if(id===2){
    burst(end,c,1,'lance',.27,from);harm(a,14*bonus,c,.23)
   }else if(id===3){
    const d=distance(p,a)
    if(d>2)step(p,aim,min(4.36,d-1.51),blocked)
    burst(point(p,.93),c,3.19,'slash',.36,null,aim)
    area(p,3.22,17*bonus,c)
   }else{
    burst(end,c,1,'bolt',.26,from);harm(a,10*bonus,c)
    const other=enemies.find(b=>b!==a&&living(b)&&distance(b,a)<6)
    if(other){burst(point(other,1),c,1,'bolt',.29,end);harm(other,7,c)}
   }
  }else if(id<2){
   const center=point(a,.09)
   zones.push({...center,c,r:id?4.83:5.49,until:t+3.45})
   if(!id)heal(2)
   area(center,5.49,id?24:27,c,id?0:3.37)
   for(let i=1;i<=6;i++)after(i*.55,()=>{area(center,id?4.83:5.49,id?9:4,c);burst(center,c,3.08)})
  }else if(id===2){
   for(let i=0;i<3;i++)after(i*.39,()=>{
    const hit=point(a,.4)
    burst(hit,c,1,'bolt',.36,{...hit,y:hit.y+9,x:hit.x-2+i})
    burst(hit,c,5,'ring');area(hit,5,21,c,1.64)
   })
  }else if(id===3){
   guard=max(t+3,guard)
   step(p,aim,max(0,min(8,distance(p,a)-1.64)),blocked)
   for(let i=0;i<4;i++)after(i*.26,()=>{
    burst(point(p,.92),c,4.42,'spin',.38,null,aim);area(p,4.44,15,c)
   })
  }else{
   for(let i=0;i<4;i++)after(i*.226,()=>{
    let src=point(p,1.12)
    for(const b of enemies)if(living(b)&&distance(p,b)<22){
     const dest=point(b,b.size);burst(dest,c,1,'bolt',.216,src);harm(b,16,c);src=dest
    }
   })
  }
 }
 function hurt(p,n=1){
  if(guard>t||!hp||won||(p.jump||0)>.82)return
  hp=max(0,hp-n);guard=t+1.38;burst(point(p,.52),0xff594c,1.93)
 }
 function pattern(a,p,dt,blocked){
  const d=distance(p,a),k=a.kind,hard=a.phase===2,dir=bearing(a,p)
  // Keep the player's silhouette clear of charging creatures and summons.
  if(d<.67+a.size*.76&&d>.001)step(a,dir+Math.PI,min(.67+a.size*.76-d,dt*4.2),blocked)
  if(a.frozen>t){
   if(a.move)a.move.at+=dt
   a.next+=dt;return
  }
  if(a===boss&&!hard&&a.hp<=a.maxHP*.5){
   a.phase=2;a.move=null;a.next=t+.77
   burst(point(a),0xffce7f,9,'ring',.73)
   for(const s of [-1,1])spawn(k===4?0:k===6?1:2,arena.x+s*7,arena.z-2)
   return
  }
  if(a.move){
   const m=a.move
   if(m.at>t)return
   if(m.volley){
    const n=m.count
    for(let i=0;i<n;i++){
     const theta=m.dir+i*full/n
     shots.push({x:a.x,z:a.z,vx:sin(theta)*(hard?8.1:6.76),vz:cos(theta)*(hard?8.1:6.76),until:t+3.7})
    }
   }else{
    if(m.rush)step(a,m.dir,max(0,distance(m,a)-a.size*.73),blocked)
    burst(point(m),0xff5238,m.r,'ring',.48)
    burst(point(m,.1),0xffbc5f,m.r)
    if(distance(p,m)<m.r&&distance(p,m)>=(m.inner||0))hurt(p,k===5||k===7?2:1)
    if(k===7||k===9)zones.push({...m,y:ground(m)+.17,hostile:true,until:t+3.64,c:k===9?0x9ee35a:0xff541e,r:m.r*.84})
   }
   a.move=null;a.next=t+(k>=4?(hard?.61:1.03):k===1?2.29:1.31)
   return
  }
  const ranged=k===1||k===4,reach=[1.56,8.69,5.68,2.89,10,4.36,5.49,7.8,4.5,7.2][k]
  if(t>=a.next&&(d<reach||k>=4)){
   const seq=a.seq++,volley=ranged&&(k===1||seq%2===0)||k===6&&seq%3===1||k===7&&seq%3===2||k===9&&seq%2===1,rush=k===8&&seq%3!==2||k===2||k===5&&seq%3===1||k===7&&seq%3===1
   const self=k===8&&seq%3===2||k===3||k===5&&seq%3===2||k===6&&seq%3===2
   const delay=[.79,1.03,.84,1.18,1.37,1.42,1.6,1.33,1.23,1.56][k]*(hard?.78:1)
   a.move={...point(self?a:p),dir,at:t+delay,delay,volley,rush,count:k===9?(hard?18:12):k===6?(hard?20:13):k===7?11:k===1?1:hard?14:9,
    inner:k===8&&self?2.9:k===6&&self?3.42:0,r:k===8?(self?10:2.95):k===9?3.88:k===6?(self?12:4.68):k===7?(hard?4.26:3.47):self?(k===5?7.59:3.85):[1.93,1,2.47,3.5,hard?5.24:4.24,hard?4.79:3.89][k],
    name:k===8?(rush?'Icebound pounce':'Frost ring · Move inside'):k===9?(volley?'Thorn spiral':'Tangle roots'):k===6?(self?'Eye of the tide · Move inside':volley?'Riptide':'Geyser'):k===7?(volley?'Feather storm':rush?'Blazing dive':'Cinder pool'):volley?'Moon volley':rush?'Horn rush':self?'Earthbreaker':k===4?'Lunar eclipse':k===5?'Sun hammer':'Thorn bite'}
  }else if(d>reach*.78||k===4){
   const turn=k===4&&d<10?dir+1.58:dir,speed=[2.41,2.15,3.2,1.76,2.26,2.34,2.52,3.25,3.8,2.32][k]
   const x=a.x+sin(turn)*speed*dt,z=a.z+cos(turn)*speed*dt
   if(!blocked(x,z,.28)&&(arena||!waterLevel(x,z))){a.x=x;a.z=z}
  }
 }
 function tick(p,dt,blocked){
  t+=dt
  if(leap){
   step(p,leap.dir,18*max(0,min(dt,leap.end-t+dt)),blocked)
   if(t>=leap.end)leap=null
  }
  if(attack){
   if(!attack.released&&t>=attack.release){attack.released=true;release(p,attack)}
   if(t>=attack.start+attack.length)attack=null
  }
  for(let i=delayed.length-1;i>=0;i--)if(delayed[i]?.at<=t)delayed.splice(i,1)[0].fn()
  for(const a of enemies){
   a.fade=a.hp?min(1,(t-a.start)*1.85):max(0,1-(t-a.fall)*2.2)
   if(!a.hp||a.fade<.84)continue
   pattern(a,p,dt,blocked)
  }
  for(const q of zones)if(q.hostile&&q.until>t&&distance(p,q)<q.r)hurt(p)
  for(let i=shots.length-1;i>=0;i--){
   const b=shots[i];b.x+=b.vx*dt;b.z+=b.vz*dt
   const hit=distance(p,b)<.91
   if(hit)hurt(p)
   if(hit||t>b.until||blocked(b.x,b.z,.12))shots.splice(i,1)
  }
 }
 function draw(p){
  fx.begin()
  for(let i=enemies.length-1;i>=0;i--){
   const a=enemies[i],m=a.move
   if((!a.hp&&a.fade<=0)||(!arena&&distance(a,p)>36)){
    a.model.dispose();enemies.splice(i,1);continue
   }
   const f=m?1-(m.at-t)/m.delay:0
   if(m)m.remaining=m.at-t
   if(!arena)a.fade*=1-T.MathUtils.smoothstep(distance(a,p),27,36)
   a.y=ground(a);a.model.pose(a,t,a.y,m?.dir??bearing(a,p),f)
   if(!m)continue
   const y=m.y+.136,c=0xff4238
   if(m.volley){
    const n=m.count
    for(let j=0;j<n;j++){
     const d=m.dir+j*full/n,h=ground(a)+.75
     fx.line({...a,y:h},{x:a.x+sin(d)*10,z:a.z+cos(d)*10,y:h},0xff7799,.047,.64)
    }
   }else{
    fx.use('disc',m.x,y,m.z,c,m.r,.23)
    if(m.inner){
     fx.use('disc',m.x,y+.05,m.z,0x33ffa1,m.inner,.72)
     fx.use('rim',m.x,y+.1,m.z,0x84ffce,m.inner)
    }
    fx.use('rim',m.x,y+.025,m.z,c,m.r)
    fx.use('rim',m.x,y+.05,m.z,0xffdc92,max(.01,f*m.r))
    if(m.rush)fx.line(point(a,.52),{...m,y},c,.107)
   }
  }
  for(const b of shots){
   fx.use('orb',b.x,ground(b)+.91,b.z,0xfc4885,.42)
   fx.use('rim',b.x,ground(b)+.11,b.z,0xffab6c,.64)
  }
  for(let i=zones.length-1;i>=0;i--){
   const q=zones[i]
   if(t>q.until){zones.splice(i,1);continue}
   fx.use('disc',q.x,q.y,q.z,q.c,q.r,.17)
   fx.use('rim',q.x,q.y+.02,q.z,q.c,q.r)
   for(let j=0;j<10;j++){
    const d=t+j*full/10
    fx.use('star',q.x+sin(d)*q.r,q.y+.74+.44*sin(t*6+j),q.z+cos(d)*q.r,q.c,.165)
   }
  }
  if(guard>t&&hp)fx.use('rim',p.x,p.y+.44+.26*sin(6*t),p.z,0xfff3ac,1.13)
  for(let i=traces.length-1;i>=0;i--){
   const q=traces[i],u=(t-q.start)/q.life
   if(u>=1)traces.splice(i,1);else fx.flash(q,u)
  }
 }
 function update(p,time,dt,safe,blocked){
  if(!hp)return 'death'
  if(progress?.data.peace||!arena&&(safe||sanctuary(p))){
   if(active)clear()
   t+=dt
   if(!safe&&hypot(p.x,p.z)<16)hp=hearts()
   return 'safe'
  }
  if(!active){active=true;next=t+2.4+rng()*2}
  if(!arena&&enemies.length<4&&t>=next){
   next=t+.76
   for(let j=0;j<12;j++){
    const dir=rng()*full,r=9+5*rng(),x=p.x+r*sin(dir),z=p.z+r*cos(dir)
    if(blocked(x,z,.33)||sanctuary({x,z})||waterLevel(x,z))continue
    spawn(Math.floor(rng()*4),x,z);next=t+5.8+5*rng();break
   }
  }
  for(let s=dt;s>1e-6&&hp;s-=.04)tick(p,min(s,.04),blocked)
  draw(p)
  if(!hp){clear();return 'death'}
  return won?'victory':enemies.some(a=>a.hp)?'danger':'wild'
 }
 return {get hp(){return hp},get hearts(){return hearts()},get active(){return active},get dead(){return !hp},
  get boss(){return boss},get rank(){return rank()},get won(){return won},get saved(){return saved},
  get hero(){return hero},get pose(){return leap?{key:'l',u:1-(leap.end-t)/.217,aim:leap.dir}:attack&&attack.id===hero?{...attack,u:(t-attack.start)/attack.length,combo}:null},
  patrol,heal,refresh(){hp=min(hp,hearts())},
  select(i){hero=i;progress?.select(i);hp=min(hp,hearts())},cooldown(key){return max(0,available[key]-t)/duration[key]},
  data,events,enemies,update,cast,start,reset,clear}
}
