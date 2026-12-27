import {contract,lookup,stops,tours,species,tales} from './routes.js'
import {regions} from './country.js'
import {realms} from './realms.js'
import {gear,quests,talents,need} from './progress.js'
import {roster} from './company.js'

const ink={
 bag:'M4 20V9a8 8 0 0 1 16 0v11H4ZM8 20v-6h8v6M9 7h6M12 14v2',
 leaf:'M3 19Q2 3 21 3Q20 22 5 19M3 22l12-13',
 sword:'M5 20L19 6l1-4-4 1L3 18M3 12l9 9',
 staff:'M4 21L15 10M13 10l-1-5 8-3 1 7-6 2ZM16 5l2 2',
 bow:'M6 3Q19 3 21 18L6 3ZM4 20L18 6M12 6h6v6M4 16v4h4',
 armor:'M4 4l5-2q3 6 6 0l5 2 2 6-4 2v9H6v-9l-4-2ZM9 12l3 4 3-4',
 shield:'M3 5l9-3 9 3v6q-2 7-9 11-7-4-9-11ZM12 6v11M8 11h8',
 spark:'M12 2l2 7 7 3-7 2-2 8-2-8-8-2 8-3ZM19 3v4m-2-2h4',
 vial:'M8 2h8M10 2v6a7 7 0 1 0 4 0V2M6 14h12',
 gate:'M3 21V11a9 9 0 0 1 18 0v10ZM7 21V11a5 5 0 0 1 10 0v10',
 flame:'M5 10Q2 18 12 22q14-4 1-19 0 7-5 10L5 10ZM12 21q-4-2 0-7 4 5 0 7',
 tide:'M2 18q4-4 9 0t11 0M2 13Q10-5 21 9q-11-1-6 5',
 compass:'M12 2a10 10 0 1 1-.1 0ZM17 7l-3 7-7 3 3-7Z',
 quest:'M4 3h16v18H4ZM8 8h8M8 12h8M8 16h4',
 close:'M6 6l12 12M6 18L18 6'
}
const icon=id=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ink[id]}"/></svg>`
const ids=['staff','armor','sword','armor','bow','staff','shield','sword','armor','staff','shield','sword','shield']
const tabs=['Inventory','Skills','Quests','Travel']
export function journal(p,b,{stop,go,mode,visitTrail,canopyStart,findNPC,tonic,gearChanged}){
 const by=id=>document.getElementById(id)
 document.body.insertAdjacentHTML('beforeend',`
 <section id="field"><button id="pack" title="Field journal (I)">${icon('bag')}<span>Pack</span><small id="packlv"></small></button>
 <button id="peace" title="Change play mode (P)"></button></section>
 <dialog id="journal" aria-label="Field journal">
 <div class="folio"><div><small>FIELD JOURNAL</small><h2 id="who"></h2></div>
 <button id="shut" aria-label="Close journal">${icon('close')}</button></div>
 <div id="exp"></div><div id="pages">${tabs.map((n,i)=>`<button data-tab="${i}">${n}</button>`).join('')}</div>
 <div id="sheet"></div><div id="paperfoot"></div></dialog>`)
 const modal=by('journal'),sheet=by('sheet')
 let tab=0,stamp=''
 function sync(){
  const key=[p.hero,p.current.lv,p.data.peace].join('/')
  if(stamp===key)return
  stamp=key
  by('packlv').textContent='Lv '+p.current.lv
  by('peace').innerHTML=icon(p.data.peace?'leaf':'sword')+(p.data.peace?'Explore':'Adventure')
  by('peace').setAttribute('aria-label',p.data.peace?'Explore mode · switch to Adventure':'Adventure mode · switch to Explore')
  document.body.classList.toggle('peace',p.data.peace)
 }
 function render(){
  sync()
  const h=p.current,s=p.stats(),points=h.lv-1-h.skills.length
  by('who').textContent=roster[p.hero]+'  ·  Level '+h.lv
  by('exp').innerHTML=`<div><i style="width:${h.lv===20?100:100*h.xp/need(h.lv)}%"></i></div>${h.lv===20?'Max level':h.xp+' / '+need(h.lv)+' XP'}`
  by('paperfoot').textContent=!p.saved?'Storage unavailable · Progress lasts for this session':p.data.peace?'Explore mode  ·  Peaceful travel  ·  P to switch':'Adventure mode  ·  P for peaceful exploration'
  Array.from(by('pages').children).forEach((btn,i)=>btn.setAttribute('aria-pressed',i===tab))
  if(tab===0){
   sheet.innerHTML=`<div class="strip"><b>+${s.power}% damage</b><b>${b.hearts} hearts</b><b>${b.data.shards} shards</b></div>
   <div class="items">${p.data.bag.map(i=>{
    const [name,slot,v,rare]=gear[i],on=h[slot]===i
    return `<button data-slot="${i}" aria-pressed="${on}" class="tier${rare}">
    <i>${icon(ids[i])}</i><div><small>${rare} · ${slot}</small><strong>${name}</strong>${slot==='armor'?'+'+v+(v===1?' heart':' hearts'):'+'+v+'% damage'} · ${on?'Equipped':'Equip'}</div></button>`
   }).join('')}</div>
   <button id="drink" ${!p.data.potions||b.hp>=b.hearts?'disabled':''}>${icon('vial')} Dew tonic × ${p.data.potions}  ·  Restore 3 hearts</button>
   <p>Choose a weapon and armor for this hero. Your party shares items. Each traveler keeps their own equipment and training.</p>`
  }
  if(tab===1){
   sheet.innerHTML=`<div class="strip"><b>${points} skill point${points===1?'':'s'}</b><button id="respec">Reset skills</button></div>
   <div class="tree">${talents.map(([name,info,req],i)=>{
    const on=h.skills.includes(i),locked=req>=0&&!h.skills.includes(req)
    return `<button data-learn="${i}" aria-pressed="${on}" ${on||locked||!points?'disabled':''}>
    ${icon(['sword','spark','shield'][i%3])}<strong>${name}</strong>${info}<small>${on?'Learned':locked?'Needs '+talents[req][0]:'1 point'}</small></button>`
   }).join('')}</div><p>Earn one point each level. Follow each branch from top to bottom. Resetting refunds all points.</p>`
  }
  if(tab===2){
   const active=Object.keys(p.data.contracts).reverse().filter(k=>p.data.contracts[k]!==8)
   sheet.innerHTML=active.map(key=>{
    const t=lookup(key),job=contract(p,t)
    return `<article><small>${regions[t.zone]} · ${t.name}</small><strong>${tours[t.zone]}</strong>
    <p>${tales[t.zone]}</p><p>${job.goal}</p><div>+${90+10*t.zone} XP · Gear <button data-place="${key}" data-trail="${job.ready?0:1}">${job.ready?'Visit village':'Visit trail'} ›</button></div></article>`
   }).join('')+quests.map((q,i)=>{
    const r=p.data.log[i],locked=!r.done&&p.next(q.id)!==i,ready=r.total>=q.n
    return `<article><small>${q.name} · ${q.where}</small><strong>${q.title}</strong>
    <p>${r.done?'Completed':locked?'Finish '+quests[p.next(q.id)].title+' first.':!r.accepted?'Speak to '+q.name+' to start.':ready?'Return to '+q.name+' for your reward.':q.goal+' ('+r.total+'/'+q.n+')'}</p>
    <div>+${q.xp} XP · ${gear[q.reward][0]} ${locked||r.done?'':`<button data-npc="${i}">Visit ${q.name} ›</button>`}</div></article>`
   }).join('')
  }
  if(tab===3){
   sheet.innerHTML=`<p>Choose a portal to travel instantly. Leaving a fight or dungeon ends that attempt.</p>`+
   `<button data-go="run">${icon("leaf")}<div><strong>Canopy run</strong>Liberty Spring · Climb, leap and glide</div><b>›</b></button>`+
   `<button data-go="tower">${icon('gate')}<div><strong>Tower run</strong>Sunspire Castle · Wall run and grapple</div><b>›</b></button>`+
   [['Bloomway','Parkour · Lily pond · Sky garden','leaf'],['Tidal Archive','Dungeon · Nacre  /  Reef trident','tide'],['Ashen Kiln','Dungeon · Solara  /  Ember plate','flame'],['Liberty Spring','Home · Village quests','gate']].map(([name,desc,id],i)=>
   `<button data-go="${i===3?-1:i}">${icon(id)}<div><strong>${name}</strong>${desc}</div><b>›</b></button>`).join('')+
   p.data.found.filter(i=>i>=3).map(i=>`<button data-go="${i}">${icon('gate')}<div><strong>${realms[i].name}</strong>Discovered · ${i===3?'Rime':'Mora'}</div><b>›</b></button>`).join('')+
   '<p>Village trails · Speak to a villager for a quest. The shrine takes you to the trail.</p>'+
   stops.map((t,i)=>`<button data-place="${t.key}">${icon('leaf')}<div><strong>${t.name}</strong>${regions[i]} · ${species[i]}${p.data.contracts[t.key]===8?' · Completed':''}</div><b>›</b></button>`).join('')+
   `<p>${p.data.peace?'All dungeons are open for puzzles. Switch to Adventure to fight their guardians.':'Find the seals to unlock each guardian. First victories guarantee rare gear.'}</p>`
  }
 }
 function open(i=0){
  if(b.dead)return
  stop();tab=i;render();modal.showModal();modal.scrollTop=0
 }
 modal.onclick=e=>{
  const el=e.target.closest('button')
  if(!el)return
  const d=el.dataset
  if(el.id==='shut')return modal.close()
  if(d.tab!==undefined){tab=+d.tab;modal.scrollTop=0}
  if(d.slot!==undefined){p.equip(+d.slot);gearChanged()}
  if(d.learn!==undefined){p.learn(+d.learn);gearChanged()}
  if(el.id==='respec'){p.resetSkills();gearChanged()}
  if(el.id==='drink')tonic()
  if(d.place){modal.close();visitTrail(lookup(d.place),d.trail==='1');return}
  if(d.go==='tower'){modal.close();canopyStart(true);return}
  if(d.go==='run'){modal.close();canopyStart();return}
  if(d.go!==undefined){modal.close();go(+d.go);return}
  if(d.npc!==undefined){modal.close();findNPC(quests[+d.npc]);return}
  render()
 }
 modal.onkeydown=e=>{if(e.key.toLowerCase()==='i'&&!e.repeat){e.stopPropagation();modal.close()}}
 by('pack').onclick=()=>open()
 by('peace').onclick=mode
 sync()
 return {sync,open,get visible(){return modal.open}}
}
