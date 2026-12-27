// All item ids and talent ids are stable across saves. A discovered design
// can be equipped independently by each of the five travelers.
export const gear=[
 ['Ash wand','weapon',5,'Starter'],['Scout vest','armor',1,'Starter'],
 ['Iris blade','weapon',13,'Quest'],['Honeyweave','armor',2,'Quest'],
 ['Wind bow','weapon',18,'Quest'],['Reef trident','weapon',32,'Rare'],
 ['Ember plate','armor',4,'Rare'],['Nightglass','weapon',22,'Uncommon'],
 ['Cloud mantle','armor',3,'Uncommon'],['Dawn scepter','weapon',40,'Relic'],
 ['Pearl mail','armor',5,'Relic'],['Glacial fang','weapon',44,'Relic'],
 ['Heartwood mail','armor',6,'Relic']
]
export const talents=[
 ['Valor','+8% damage',-1],['Focus','10% shorter spell cooldown',-1],['Shelter','+1 heart',-1],
 ['Precision','+15% damage',0],['Quickstep','25% shorter dodge cooldown',1],['Second wind','Heal 2 hearts on wild kills',2],
 ['Resonance','+18% damage',3],['Spellweave','15% shorter spell cooldown',4],['Ward','+2 hearts',5]
]
export const quests=[
 {id:'host',name:'Mira',title:'Between the petals',story:'Three loose sparks are hiding on the lily pads. Will you bring their light back to the spring?',goal:'Collect the three gold lights on the pond east of the Bloomway entrance.',where:'Liberty Spring',x:1.27,z:3.69,task:'lily',n:3,reward:2,xp:85},
 {id:'baker',name:'Fern',title:'A little sky honey',story:'My next batch needs honey from the highest flowers. Look for a chest on the stone hand.',goal:'Open the chest on the statue arm at the north end of Bloomway.',where:'Sunrise Bakery',x:11.28,z:8.38,task:'arm',n:1,reward:3,xp:95},
 {id:'post',name:'Iris',title:'Night mail',story:'The night post follows the lights of the sky whales. Could you scout the route for me?',goal:'Ride the sky whale at dusk for 10 seconds. Use the moon button and Fly.',where:'River Post',x:-5.05,z:21.07,task:'flight',n:10,reward:4,xp:110},
 {id:'host',name:'Mira',title:'Pearl of the deep',story:'The keeper of the tide has sealed our old sanctuary. Can you calm him?',goal:'Defeat Nacre inside the Tidal Archive in Adventure mode.',where:'Liberty Spring',x:1.27,z:3.69,task:'tide',n:1,reward:10,xp:180},
 {id:'baker',name:'Fern',title:'The final ember',story:'The old ovens burn with a feather from the phoenix. Will you brave the kiln?',goal:'Defeat Solara in the Ashen Kiln in Adventure mode.',where:'Sunrise Bakery',x:11.28,z:8.38,task:'fire',n:1,reward:9,xp:180}
]
const saveKey='mossvale.journal.1'
const count=(n,max)=>Number.isSafeInteger(n)?Math.max(0,Math.min(n,max)):0
const distinct=(items,max)=>Array.isArray(items)?[...new Set(items.filter(i=>Number.isInteger(i)&&i>=0&&i<max))]:[]
export const need=lv=>50+25*(lv-1)
export function progress(storage){
 let src={},saved=true
 try{storage??=globalThis.localStorage;src=JSON.parse(storage.getItem(saveKey)||'{}')||{}}catch{saved=false}
 let hero=0
 const bag=[...new Set([0,1,...distinct(src.bag,gear.length)])]
 const heroes=Array.from({length:5},(_,i)=>{
  const raw=src.heroes?.[i]||{},lv=count(raw.lv,20)||1,skills=[]
  for(const k of distinct(raw.skills,9))if(skills.length<lv-1&&(talents[k][2]===-1||skills.includes(talents[k][2])))skills.push(k)
  const slot=(s,f)=>bag.includes(raw[s])&&gear[raw[s]][1]===s?raw[s]:f
  return {lv,xp:count(raw.xp,need(lv)-1),skills,weapon:slot('weapon',0),armor:slot('armor',1)}
 })
 const log=quests.map((q,i)=>{
  const r=src.log?.[i]||{}
  return {accepted:!!r.accepted,done:!!r.done,total:count(r.total,q.n),tokens:distinct(r.tokens,q.n)}
 })
 const data={bag,heroes,log,peace:src.peace===true,opened:distinct(src.opened,5),found:distinct(src.found,5),
  contracts:Object.fromEntries(Object.entries(src.contracts||{}).filter(([k,v])=>/^-?\d{1,9},-?\d{1,9}$/.test(k)&&k!=='0,0'&&Number.isInteger(v)&&v>=0&&v<=8)),potions:src.potions===undefined?3:count(src.potions,99)}
 function save(){try{storage.setItem(saveKey,JSON.stringify(data));saved=true}catch{saved=false}}
 function grant(xp,item){
  const h=heroes[hero],before=h.lv,items=[]
  if(h.lv<20)h.xp+=xp
  while(h.lv<20&&h.xp>=need(h.lv)){h.xp-=need(h.lv);h.lv++}
  if(h.lv===20)h.xp=0
  if(before<h.lv)items.push('Level '+h.lv)
  if(gear[item]){
   if(!bag.includes(item)){bag.push(item);items.push(gear[item][0])}
   else if(data.potions<99){data.potions++;items.push('Dew tonic')}
  }
  save();return [before<20?'+'+xp+' XP':'Master',...items].join(' · ')
 }
 function mark(task,token=0){
  let text=''
  log.forEach((r,i)=>{
   const q=quests[i]
   if(q.task!==task||!r.accepted||r.done||r.total>=q.n||r.tokens.includes(token))return
   if(task!=='flight')r.tokens.push(token)
   r.total++;save()
   if(r.total===q.n)text='Complete · Return to '+q.name+' at '+q.where
   else if(task!=='flight')text=q.title+' · '+r.total+'/'+q.n
  })
  return text
 }
 function next(id){return quests.findIndex((q,i)=>q.id===id&&!log[i].done)}
 function talk(id){
  const i=next(id),q=quests[i],r=log[i]
  if(!q)return ''
  if(!r.accepted){r.accepted=true;save();return q.name+' · '+q.story}
  if(r.total<q.n)return q.name+' · '+q.goal
  r.done=true
  return q.title+' · '+grant(q.xp,q.reward)
 }
 function equip(i){
  if(!bag.includes(i))return false
  heroes[hero][gear[i][1]]=i;save();return true
 }
 function learn(i){
  const h=heroes[hero],parent=talents[i]?.[2]
  if(!talents[i]||h.skills.includes(i)||h.skills.length>=h.lv-1||(parent!==-1&&!h.skills.includes(parent)))return false
  h.skills.push(i);save();return true
 }
 function stats(){
  const h=heroes[hero],has=i=>Number(h.skills.includes(i))
  return {power:gear[h.weapon][2]+(h.lv-1)*2+8*has(0)+15*has(3)+18*has(6),hearts:gear[h.armor][2]+has(2)+2*has(8),
   recovery:1-.1*has(1)-.15*has(7),dodge:1-.25*has(4),heal:1+has(5)}
 }
 function reward(kind,rng=Math.random){
  const quest=(kind===6||kind===7)?mark(kind===6?'tide':'fire'):''
  const loot=kind===8?11:kind===9?12:kind===6?5:kind===7?6:kind===4?7:kind===5?8:rng()<.095?2+Math.floor(rng()*3):null
  if(kind<4&&rng()<.18)data.potions=Math.min(99,data.potions+1)
  return [grant([18,23,28,34,110,135,180,200,235,255][kind],loot),quest].filter(Boolean).join(' · ')
 }
 function chest(i){
  const note=i===0?mark('arm'):''
  if(data.opened.includes(i))return note||'This chest is empty'
  data.opened.push(i);data.potions=Math.min(99,data.potions+1)
  return ['Dew tonic',grant(55,[7,3,4,8,7][i]),note].filter(Boolean).join(' · ')
 }
 return {data,grant,stats,mark,talk,next,reward,learn,equip,chest,save,
  select(i){if(heroes[i])hero=i},get hero(){return hero},get current(){return heroes[hero]},get saved(){return saved},
  resetSkills(){heroes[hero].skills=[];save()},
  toggle(){data.peace=!data.peace;save();return data.peace},
  drink(){if(!data.potions)return false;data.potions--;save();return true}}
}
