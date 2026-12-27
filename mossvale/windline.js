// Project the same attachment in the WebGL and software views.
import {Vector3} from './assets/three.module.min.js'
const svg=document.getElementById('windline'),cord=document.getElementById('cord'),latch=document.getElementById('latch')
const point=new Vector3(),hand=new Vector3()
function project(v,camera){
 v.project(camera)
 v.x=(v.x+1)*innerWidth*.5;v.y=(1-v.y)*innerHeight*.5
}
export function drawLine(camera,p,m,a,time){
 if(!a){svg.style.display='none';return}
 point.set(a.x,a.y,a.z);project(point,camera)
 const attached=m.action?.kind==='swing'
 if(point.z>1||point.z< -1){svg.style.display='none';return}
 svg.style.display=''
 const x=point.x,y=point.y
 latch.setAttribute('transform','translate('+x+' '+y+') scale('+(attached?1.1:.87+.09*Math.sin(time*3))+')')
 cord.style.display=attached?'':'none'
 if(!attached)return
 hand.set(p.x,p.y+m.height+1.48,p.z);project(hand,camera)
 const t=1-Math.pow(1-Math.min(1,m.action.age*6.5),2)
 const ex=hand.x+(x-hand.x)*t,ey=hand.y+(y-hand.y)*t
 const sag=2+5*(1-m.action.tension)+Math.min(36,Math.max(0,m.action.length-Math.hypot(a.x-p.x,a.y-p.y-m.height-1.45,a.z-p.z))*6)
 const path='M'+hand.x+' '+hand.y+' Q'+(hand.x+ex)*.5+' '+((hand.y+ey)*.5+sag)+' '+ex+' '+ey
 for(const c of cord.children)c.setAttribute('d',path)
 cord.lastElementChild.setAttribute('stroke-dashoffset',-time*35-m.action.length*9)
}
