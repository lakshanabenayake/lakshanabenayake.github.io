import {Vector3} from './assets/three.module.min.js'
import {kits,foes,courts} from './briars.js'
import {roster} from './company.js'

const find=id=>document.getElementById(id)
const icons={
 j:'M4 21l6-6m-6-3 8 8M8 13l10-10 4-1-1 4-10 10',
 k:'M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6Z M18 4h4m-2-2v4',
 l:'M3 5l7 7-7 7M12 5l7 7-7 7',
 x:'M5 5A10 10 0 1 0 19 5M8 8A6 6 0 1 0 16 8M12 3v10'
}
const medal=i=>`<svg viewBox="0 0 100 100" aria-hidden="true">
 <circle cx="50" cy="50" r="41" stroke="#ffeaba88" stroke-dasharray="1 4" stroke-width="2.8"/>
 <circle cx="50" cy="50" r="35" stroke="#fff3be70"/>
 <path d="M50 2l4 8-4 7-4-7zM50 83l4 7-4 8-4-8z" fill="#ffe495"/>
 ${i?`<path d="M44 46Q15 38 15 18Q21 31 29 30L28 12L35 33L45 39M56 46Q85 38 85 18Q79 31 71 30L72 12L65 33L55 39" fill="#ffcd64"/>
 <path d="M50 28L73 43L66 65L50 79L34 65L27 43Z" fill="#355553"/><path d="M33 47L45 51L45 55L36 53ZM67 47L55 51L55 55L64 53ZM50 54L55 61L50 71L45 61Z" fill="#ffb855"/>`:
 `<path d="M48 49Q34 25 7 28Q11 53 31 54Q10 71 23 81L49 62M52 49Q66 25 93 28Q89 53 69 54Q90 71 77 81L51 62" fill="#85cadd"/>
 <path d="M50 45L37 24L47 31L50 21L53 31L63 24ZM50 37L57 51L50 74L43 51Z" fill="#f8ce84"/>
 <path d="M19 36L40 49L24 46ZM81 36L60 49L76 46ZM29 68L39 57L35 66ZM71 68L61 57L65 66Z" fill="#553774"/>`}
 </svg>`
export function battleUI(b,{start,home,stop,cast}){
 const modal=find('hunts'),panel=find('combat'),meter=find('boss'),layer=find('floaters')
 const buttons={},gauges=new Map(),numbers=[]
 let holding=false,win=null,sceneTime=0
 function release(){holding=false}
 function display(){
  const [j,k,desc]=kits[b.hero],d=b.data
  find('huntTitle').textContent=win?win.name+' defeated':'Guardian hunts'
  find('spoils').hidden=!win
  if(win)find('spoils').textContent='+'+win.reward+' shards  ·  '+(win.gift||'Guardian rematch complete')
  find('stat').textContent=d.shards+' shards   ·   '+d.wins+' defeated   ·   +'+5*b.rank+'% damage'
  find('tactic').innerHTML='<b>'+roster[b.hero]+' • '+j+' / '+k+'</b><br>'+desc
  find('memory').textContent=(b.saved?'Progress saves in this browser.':'Storage unavailable. Rewards last this session.')+' Every 20 shards adds 5% damage, up to 50%.'
  find('retire').hidden=!b.boss
  find('retire').textContent=win?'Return to Liberty Spring':'Leave hunt for Liberty Spring'
  find('continue').textContent=b.boss&&!win?'Resume fight':'Close'
  find('cards').innerHTML=courts.slice(0,2).map((q,i)=>{
   const n=i?d.sun:d.moon
   return `<button data-boss="${i}">${medal(i)}<span><small>${q.title.toUpperCase()} · +${i?45:30} SHARDS</small>
   <b>${foes[i+4]} <i>›</i></b>${n?'✓ ':''}${q.gift}</span></button>`
  }).join('')
  if(!modal.open){stop();modal.showModal();modal.scrollTop=0}
 }
 find('cards').onclick=e=>{
  const el=e.target.closest('[data-boss]')
  if(!el)return
  modal.close();win=null;start(+el.dataset.boss)
 }
 find('retire').onclick=()=>{modal.close();win=null;home()}
 find('continue').onclick=()=>modal.close()
 find('hunt').onclick=()=>{if(!b.dead)display()}
 modal.onkeydown=e=>{if(e.key.toLowerCase()==='h'&&!e.repeat){e.preventDefault();e.stopPropagation();modal.close()}}
 for(const key of ['j','k','l','x']){
  const btn=buttons[key]=document.createElement('button')
  btn.innerHTML='<svg viewBox="0 0 24 24"><path d="'+icons[key]+'"/></svg><kbd>'+key.toUpperCase()+'</kbd><span></span>'
  btn.onpointerdown=e=>{
   if(e.button!==0)return
   btn.setPointerCapture(e.pointerId)
   if(key==='j')holding=true
   cast(key)
  }
  if(key==='j')btn.onlostpointercapture=btn.onpointercancel=btn.onpointerup=release
  btn.onclick=e=>{if(!e.detail)cast(key)}
  panel.append(btn)
 }
 function select(i){
  b.select(i)
  const [j,k]=kits[i]
  for(const [key,name] of Object.entries({j,k,l:'Dodge',x:'Repel'})){
   const btn=buttons[key]
   btn.lastChild.textContent=name;btn.title=name+' ('+key.toUpperCase()+')'
   btn.setAttribute('aria-label',btn.title)
  }
  panel.style.setProperty('--spell',['#178366','#c74224','#266eb0','#b2611c','#674fa7'][i])
 }
 function update(state,time){
  sceneTime=time
  if(!b.won)win=null
  if(!b.active)for(const row of numbers.splice(0))row.el.remove()
  const danger=state==='danger',a=b.boss
  document.body.classList.toggle('duel',!!a)
  document.body.classList.toggle('fighting',danger)
  panel.hidden=!danger
  if(!danger)release()
  if(find('count').textContent!==String(b.data.shards))find('count').textContent=String(b.data.shards)
  meter.hidden=!a||b.won
  if(!meter.hidden){
   find('bossName').textContent=foes[a.kind]+'  ·  '+(a.phase===1?'I':'II')
   find('bossHp').textContent=a.hp+' / '+a.maxHP
   find('health').style.width=100*a.hp/a.maxHP+'%'
   find('intent').textContent=a.move?'⚠  '+a.move.name+'  ·  '+(a.move.remaining<.43?'Dodge!':a.move.remaining.toFixed(1)+'s'):a.phase===2?'Enraged':''
  }
  if(danger)for(const key in buttons)buttons[key].style.setProperty('--cool',Math.round(360*b.cooldown(key))+'deg')
  for(const event of b.events.splice(0)){
   if(event.victory){win=event;display();continue}
   const el=document.createElement('div')
   if(event.damage){
    el.className='hit';el.textContent=event.damage;el.style.color='#'+event.c.toString(16).padStart(6,'0')
   }else{
    el.className='gain';el.textContent=event.name+'  ·  +'+event.reward+' shards'+(event.gift?' · '+event.gift:'')
   }
   layer.append(el);numbers.push({el,event,at:time})
  }
 }
 const vec=new Vector3()
 function place(el,camera,x,y,z){
  vec.set(x,y,z).project(camera)
  el.hidden=vec.z>1||vec.z< -1
  el.style.left=50*(1+vec.x)+'%';el.style.top=50*(1-vec.y)+'%'
 }
 function project(camera){
  for(const [a,el] of gauges)if(!a.hp||!b.enemies.includes(a)){el.remove();gauges.delete(a)}
  for(const a of b.enemies)if(a.hp&&a!==b.boss){
   let el=gauges.get(a)
   if(!el){
    el=document.createElement('div');el.className='enemy';el.innerHTML=foes[a.kind]+'<div></div>';layer.append(el);gauges.set(a,el)
   }
   el.firstElementChild.style.width=100*a.hp/a.maxHP+'%'
   el.style.opacity=a.fade
   place(el,camera,a.x,a.y+3.06*a.size,a.z)
  }
  for(let i=numbers.length-1;i>=0;i--){
   const {el,event:q,at}=numbers[i],u=(sceneTime-at)/(q.damage?.74:2.16)
   if(u>=1){el.remove();numbers.splice(i,1);continue}
   if(q.damage)place(el,camera,q.x+.35,q.y+u*2.82,q.z)
   el.style.opacity=Math.min(1,3-3*u)
  }
 }
 return {select,display,project,update,release,get holding(){return holding},get open(){return modal.open}}
}
