import {province,capitals} from './country.js'
export const species=['petal crane','snow stag','red panda','moon moths','bamboo cub','winged fennec']
export const tours=['Festival of lights','White antlers','A windfall','Moonwater','A lesson in balance','The lost compass']
export const tales=[
 'The cranes fly home by lantern light. Can you wake all three lilies before they arrive?',
 'Our stag shed an antler on the stone hand. Ask him for the scent and bring it down.',
 'The orchard keeper lost a basket to a hungry panda. Try the spring cap and see if you can spot him.',
 'The moon moths have stopped dancing. Bring light to the far lily and check on the flock.',
 'Our couriers learn to balance by crossing both drifting stones. Will you try their route?',
 'A sailor left her compass in the giant’s palm. The northern lily holds its missing needle.'
]
export const stops=capitals.map(([i,j])=>province(i,j))
export const lookup=key=>province(...key.split(',').map(Number))
export const keeper=id=>/^-?\d+,-?\d+[ab]$/.test(id)?lookup(id.slice(0,-1)):null
const jobs=[['pad0','pad1','pad2'],['wild','hand'],['boost','wild'],['pad1','wild'],['rock0','rock1'],['hand','pad2']]
const notes={pad0:'Gather the south lily light',pad1:'Gather the east lily light',pad2:'Gather the north lily light',hand:'Search the raised hand',boost:'Bounce on the red cap',rock0:'Land on the first stone',rock1:'Land on the second stone'}
export function contract(p,t){
 const a=p.data.contracts,n=a[t.key],list=jobs[t.zone],mask=(1<<list.length)-1,done=n===8,ready=n===mask
 const needed=k=>list.filter((s,i)=>!(k&1<<i))
 const detail=k=>needed(k).map(s=>s==='pad1'&&t.course.flip<0?'Gather the west lily light':notes[s]||'Greet the '+species[t.zone]).join(' · ')
 const goal=done?'Completed':ready?'Report to a villager':detail(n)
 function talk(){
  if(done)return ''
  if(ready){
   a[t.key]=8
   return tours[t.zone]+' · '+p.grant(90+10*t.zone,[2,8,3,7,4,5][t.zone])
  }
  if(n==null){a[t.key]=0;p.save();return tours[t.zone]+' · '+tales[t.zone]}
  return tours[t.zone]+' · '+goal+' · Open Quests to visit the trail.'
 }
 function mark(key){
  if(n==null||done||!needed(n).includes(key))return ''
  const k=a[t.key]=n|1<<list.indexOf(key)
  p.save()
  return k===mask?'Return to '+t.name+' for your reward':detail(k)
 }
 return {talk,goal,mark,done,ready,active:n!=null&&!done,wants:s=>n!=null&&!done&&needed(n).includes(s)}
}
