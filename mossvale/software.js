import {paintedPixel} from './surfaces.js'
import {paintCPU} from './paint.js'
// CPU fallback for devices that cannot create WebGL contexts.
// Draw the same geometry with a depth buffer. Cache static scenery between camera changes.
import * as T from './assets/three.module.min.js'
const {min,max,floor,ceil,sqrt}=Math
const light=new T.Vector3(-12,21,9).normalize()
const side=new T.Vector3(0,1,0).cross(light).normalize(), up=light.clone().cross(side)
const sw=1536, k=sw/64
const rgb=new T.Color(), temp=new T.Matrix4()
const clamp=x=>min(255,max(0,x))|0
const absUnit=a=>Math.abs((a-floor(a))*2-1)
function pack(r,g,b){return (255<<24)|(clamp(b)<<16)|(clamp(g)<<8)|clamp(r)}
function shape(g,transform,c,unlit){
 const a=g.attributes.position,n=g.attributes.normal,normal=new T.Matrix3().getNormalMatrix(transform)
 const v=new T.Vector3(),pos=new Float32Array(a.count*4)
 let maxR=0
 for(let i=0;i<a.count;i++){
  v.fromBufferAttribute(a,i).applyMatrix4(transform)
  let o=i*4
  pos[o]=v.x;pos[o+1]=v.y;pos[o+2]=v.z
  maxR=max(maxR,(v.x-transform.elements[12])**2+(v.y-transform.elements[13])**2+(v.z-transform.elements[14])**2)
  pos[o+3]=max(0,v.fromBufferAttribute(n,i).applyNormalMatrix(normal).dot(light))
 }
 const s=transform.elements
 let routes
 if(g.attributes.routes){
 routes=new Float32Array(4*a.count)
 for(let i=0;i<a.count;i++)for(let j=0;j<3;j++)routes[i*4+j]=g.attributes.routes.array[i*3+j]
 }
 return {pos,routes,weave:g.attributes.weave?.array,warm:g.name?.endsWith('_Head')||g.name==='Head'||g.name==='Hand',paint:g.userData.paint,path:g.userData.path,shades:g.userData.shades,tints:g.userData.tints,idx:g.index?.array,x:s[12],y:s[13],z:s[14],rad:sqrt(maxR),color:c,unlit}
}
const small=new T.IcosahedronGeometry(1,0),tube=new T.CylinderGeometry(1,1,1,5)
const scratch=new Float32Array(262144)
function draw(o,buffer,depth,w,h,m,f,night,shadow=false,opacity=1){
 const {x,y,z,rad,pos,idx,unlit}=o
 let cover=1
 if(!shadow){
 const d=-(m[2]*x+m[6]*y+m[10]*z+m[14])
 if(!o.path&&buffer.hole&&y>3.25&&d>0&&1/d>buffer.hole.near){
 let dx=(m[0]*x+m[4]*y+m[8]*z+m[12])*f/d+w*.5-buffer.hole.x,dy=h*.5-(m[1]*x+m[5]*y+m[9]*z+m[13])*f/d-buffer.hole.y
 cover=T.MathUtils.smoothstep((dx*dx+dy*dy)/buffer.hole.canopy,.36,1.78)
 if(cover<.001)return
 }
 if(d-rad>218||d+rad<=.25||Math.abs(m[0]*x+m[4]*y+m[8]*z+m[12])*f>w*.5*d+rad*(w*.5+f)||Math.abs(m[1]*x+m[5]*y+m[9]*z+m[13])*f>h*.5*d+rad*(h*.5+f))return
 }
 for(let i=0;i<pos.length;i+=4){
 let X=pos[i],Y=pos[i+1],Z=pos[i+2]
 if(shadow){
 scratch[i]=w*.5+k*(side.x*X+side.z*Z)
 scratch[i+1]=h*.5-k*(up.x*X+up.y*Y+up.z*Z)
 scratch[i+2]=light.x*X+light.y*Y+light.z*Z
 }else{
 let inv=-1/(m[2]*X+m[6]*Y+m[10]*Z+m[14])
 scratch[i]=w*.5+f*inv*(m[0]*X+m[4]*Y+m[8]*Z+m[12])
 scratch[i+1]=h*.5-f*inv*(m[1]*X+m[5]*Y+m[9]*Z+m[13])
 scratch[i+2]=inv
 }
 }
 let count=idx?idx.length:pos.length/4
 if(o.tints&&1/scratch[2]>buffer.distance+75)count=600
 let cr=o.color>>16,cg=(o.color>>8)&255,cb=o.color&255
 const hole=buffer?.hole
 for(let j=0;j<count;j+=3){
 let a=(idx?idx[j]:j)*4,b=idx?idx[j+1]*4:a+4,c=idx?idx[j+2]*4:a+8
 let ax=scratch[a],ay=scratch[a+1],az=scratch[a+2],bx=scratch[b],by=scratch[b+1],bz=scratch[b+2],cx=scratch[c],cy=scratch[c+1],cz=scratch[c+2]
 let ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay,area=vx*uy-vy*ux
 if(area<=.003||(!shadow&&min(az,bz,cz)<=0))continue
 let left=max(0,ceil(min(ax,bx,cx))),right=min(w-1,floor(max(ax,bx,cx))),top=max(0,ceil(min(ay,by,cy))),bottom=min(h-1,floor(max(ay,by,cy)))
 if(left>right||top>bottom)continue
 let col=0,fade=0
 if(o.shades&&!o.tints){cr=o.shades[a];cg=o.shades[a+1];cb=o.shades[a+2]}
 if(o.tints){let rgb=o.tints[j/3];cr=rgb>>16;cg=(rgb>>8)&255;cb=rgb&255}
 if(!shadow){
 const l=(pos[a+3]+pos[b+3]+pos[c+3])/3
 const fall=max(0,1/az-buffer.distance-3)*.007
 const fog=min(.93,fall*(.59+.45*fall))
 fade=fog;const value=(.682+.339*l+.138*Math.min(1,Math.max(0,(l-.32)*9)))*(1-fog),n=unlit?0:night
 const luminous=o.relic&&(cr===105&&cg===255||cr===255&&(cg===218||cg===239||cg===221))
 col=unlit||luminous?pack(cr,cg,cb):pack((cr*value+205*fog)*(1-.61*n),(cg*value*.991+232*fog)*(1-.57*n),(cb*value*.936+249*fog)*(1-.2*n)+n*15)
 }
 for(let y=top;y<=bottom;y++){
 let p=(y-ay)*vx-(left-ax)*vy,q=(left-ax)*uy-(y-ay)*ux
 let t=y*w+left
 for(let x=left;x<=right;x++,t++,p-=vy,q+=uy){
 if(p<-.0001||q<-.0001||p+q>area+.0001)continue
 let iz=az+(p*(bz-az)+q*(cz-az))/area
 if(iz<=depth[t])continue
 let amount=cover*opacity
 if(!o.path&&hole&&iz>hole.inv){
 const rr=((x-hole.x)**2+(y-hole.y)**2)/hole.r2
 if(rr<1.95)amount*=T.MathUtils.smoothstep(rr,.42,1.95)
 }
 if(amount<.005)continue
 const bg=shadow||amount>=.999?0:buffer[t]
 depth[t]=iz
 if(shadow)continue
 if(!unlit && !(o.relic&&(cr===105&&cg===255||cr===255&&(cg===218||cg===239||cg===221))) && (area>17||o.paint) && (!hole||hole.wash||o.paint)){
 const P=p/area,Q=q/area
 const l=pos[a+3]+P*(pos[b+3]-pos[a+3])+Q*(pos[c+3]-pos[a+3])
 let v=o.warm?.83+.16*l+.063*min(1,max(0,(l-.113)*9)):.681+.227*l+.219*min(1,max(0,(l-.209)*12))
 if((hole||o.tints)&&rad>.4){
 const axz=pos[a+2]+P*(pos[b+2]-pos[a+2])+Q*(pos[c+2]-pos[a+2])
 const U=pos[a]+P*(pos[b]-pos[a])+Q*(pos[c]-pos[a])+.47*axz
 const V=pos[a+1]+P*(pos[b+1]-pos[a+1])+Q*(pos[c+1]-pos[a+1])-.73*axz
 const grain=(hole?.wash??buffer.grain)[((V*97.28)&511)*512+((U*97.28)&511)]-128
 v*=1+grain*(o.relic?.00174:rad>30?.00037:.00071)
 }
 if(o.shades){
 const colors=o.shades
 cr=colors[a]+P*(colors[b]-colors[a])+Q*(colors[c]-colors[a])
 cg=colors[a+1]+P*(colors[b+1]-colors[a+1])+Q*(colors[c+1]-colors[a+1])
 cb=colors[a+2]+P*(colors[b+2]-colors[a+2])+Q*(colors[c+2]-colors[a+2])
 }
 if(o.paint>=5){
 const arr=o.weave||pos,A=arr===pos?a:a*.75,B=arr===pos?b:b*.75,C=arr===pos?c:c*.75
 const x=arr[A]+P*(arr[B]-arr[A])+Q*(arr[C]-arr[A])
 const y=arr[A+1]+P*(arr[B+1]-arr[A+1])+Q*(arr[C+1]-arr[A+1])
 const z=arr[A+2]+P*(arr[B+2]-arr[A+2])+Q*(arr[C+2]-arr[A+2])
 const color=paintedPixel(o.paint,x,y,z,o.shades?((cr<<16)|(cg<<8)|cb):o.color,buffer)
 cr=color>>16;cg=color>>8&255;cb=color&255
 }else if(o.paint){
 const id=o.paint,L=buffer.paints
 const X=pos[a]+P*(pos[b]-pos[a])+Q*(pos[c]-pos[a])
 const Y=pos[a+1]+P*(pos[b+1]-pos[a+1])+Q*(pos[c+1]-pos[a+1])
 const Z=pos[a+2]+P*(pos[b+2]-pos[a+2])+Q*(pos[c+2]-pos[a+2])
 const U=id===1?(X+.514*Z)/7.29:id===2?(X+.34*Y)/2.12:id===3?X/7.14:(X+Z)/4.9
 const V=id===1?(-Y-.291*Z)/7.29:id===2?(Z-Y)/2.12:id===3?Z/7.14:-Y/4.9
 const offset=4*((id%2?0:256)+5+floor(246*(U-floor(U)))+512*((id>2?256:0)+5+floor(246*(V-floor(V)))))
 const base=o.shades?((cr<<16)|(cg<<8)|cb):o.color
 if(id===1){
 cr=(base>>16)*(.724+.276*L[offset]/148)
 cg=(base>>8&255)*(.724+.276*L[offset+1]/204)
 cb=(base&255)*(.724+.276*L[offset+2]/168)
 }else{
 cr=.28*(base>>16)+.72*L[offset]
 cg=.28*(base>>8&255)+.72*L[offset+1]
 cb=.28*(base&255)+.72*L[offset+2]
 }
 }
 if(o.tints&&cb<180){
 const x0=pos[a]+P*(pos[b]-pos[a])+Q*(pos[c]-pos[a])
 const z0=pos[a+2]+P*(pos[b+2]-pos[a+2])+Q*(pos[c+2]-pos[a+2])
 const tex=buffer.meadow,off=(((z0*32)&511)*512+((x0*32)&511))*4
 v*=.39+.61*tex[off+1]/204
 const height=pos[a+1]+P*(pos[b+1]-pos[a+1])+Q*(pos[c+1]-pos[a+1])
 if(height>10){
  const amount=min(1,max(0,(height-10)/7+(tex[off+1]-194)/120))*min(1,max(0,(26-height)/3))
  const rock=paintedPixel(8,x0*.75-z0*.455,height*.36-z0*.545,z0*.75,(cr<<16)|(cg<<8)|cb,buffer)
  cr+=amount*((rock>>16)-cr);cg+=amount*((rock>>8&255)-cg);cb+=amount*((rock&255)-cb)
 }
 const track=o.routes
 if(track&&max(track[a+2],track[b+2],track[c+2])>.001){
 const rx=track[a]+P*(track[b]-track[a])+Q*(track[c]-track[a])
 const rz=track[a+1]+P*(track[b+1]-track[a+1])+Q*(track[c+1]-track[a+1])
 const verge=min(Math.abs(rx),Math.abs(rz))+(tex[off+1]-198)*.008
 if(verge<1.56){
 const k=min(1,(1.56-verge)*1.63)*(track[a+2]+P*(track[b+2]-track[a+2])+Q*(track[c+2]-track[a+2]))
 const slot=4*(5+floor((floor(x0*34)&255)*.956)+512*(261+floor((floor(z0*34)&255)*.956)))
 const tile=buffer.paints
 cr+=(tile[slot]-cr)*k;cg+=(tile[slot+1]-cg)*k;cb+=(tile[slot+2]-cb)*k
 }
 }
 }
 if(o.tints||rad>30||o.paint===4){
 const fall=max(0,1/iz-buffer.distance-3)*.007
 fade=min(.93,fall*(.59+.45*fall))
 }
 const shadowTint=o.warm?0:1-min(1,max(0,(l-.209)*12))
 if(o.paint===4)fade=Math.min(.91,fade+.404*min(1,max(0,(1/iz-buffer.distance-5)/14)))
 v*=1-fade
 buffer[t]=pack((cr*v*(1-.215*shadowTint)+205*fade)*(1-.61*night),(cg*v*(.988-.021*shadowTint)+232*fade)*(1-.57*night),(cb*v*(.954+.211*shadowTint)+249*fade)*(1-.2*night)+night*15)
 }else buffer[t]=col
 if(amount<.999){const c=buffer[t],v=1-amount;buffer[t]=pack((bg&255)*v+(c&255)*amount,((bg>>8)&255)*v+((c>>8)&255)*amount,((bg>>16)&255)*v+((c>>16)&255)*amount)}
 }
 }
 }
}
export class SoftwareRenderer {
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});this.shadowMap={};this.worlds=new WeakMap();this.terrain=new WeakMap();this.regions=new WeakMap();this.fixed=[];this.last=''}
 setPixelRatio(){}
 setSize(w,h){this.w=w;this.h=h;this.last=''}
 load(scene){
 const sm=this.sm=scene.userData.room?null:new Float32Array(sw*sw).fill(-1000)
 scene.traverse(o=>{
 if(o.userData.outside)return
 if(o.isInstancedMesh){
 for(let j=0;j<o.count;j++){
 o.getMatrixAt(j,temp);o.getColorAt(j,rgb)
 let g=o.geometry
 if(g.type==='CylinderGeometry'&&Math.abs(temp.elements[0])<.014&&Math.abs(temp.elements[1])<.014)continue
 const obj=shape(g,temp,rgb.getHex(),o.material.isMeshBasicMaterial)
 this.fixed.push(obj)
 if(!g.userData.paint&&g.type==='SphereGeometry'&&obj.rad<1.45)obj.simple=shape(small,temp,rgb.getHex(),false)
 if(!g.userData.paint&&g.type==='CylinderGeometry'&&g.parameters.radiusTop===1&&g.parameters.radiusBottom===1&&g.parameters.height===1&&g.parameters.thetaLength===Math.PI*2)obj.simple=shape(tube,temp,rgb.getHex(),false)
 if(g.type==='DodecahedronGeometry')obj.simple=shape(small,temp,rgb.getHex(),false)
 if(sm&&!g.userData.horizon)draw(obj,null,sm,sw,sw,null,null,0,true)
 }
 }else if(o.isMesh&&o.material.map){
 this.ground=new Uint32Array(o.material.map.image.getContext('2d').getImageData(0,0,2048,2048).data.buffer)
 }
 })
 }
 render(scene,camera){
 camera.updateMatrixWorld();scene.updateMatrixWorld()
 const room=!!scene.userData.room
 if(this.previous!==scene){
 this.previous=scene;this.last=''
 if(!this.worlds.has(scene)){
 this.fixed=[];this.ground=null;this.load(scene)
 this.worlds.set(scene,{fixed:this.fixed,ground:this.ground,sm:this.sm})
 }
 Object.assign(this,this.worlds.get(scene))
 }
 const m=camera.matrixWorldInverse.elements,night=room?0:this.night||0
 let key=camera.fov.toFixed(3)+m.map(n=>n.toFixed(4)).join(',')+night.toFixed(2)
 let moving=key!==this.last
 if(moving)this.still=0
 else this.still++
 const ratio=this.duel?min(.88,1080/max(this.w,this.h)):min(this.still>=3?1.24:.62,(this.still>=3?1700:765)/max(this.w,this.h))
 const w=Math.round(this.w*ratio),h=Math.round(this.h*ratio),f=h*.5*camera.projectionMatrix.elements[5]
 const refresh=moving||w!==this.canvas.width||!this.frame
 this.last=key
 if(refresh){
 if(this.canvas.width!==w||this.canvas.height!==h){
 this.canvas.width=w;this.canvas.height=h
 this.frame=this.ctx.createImageData(w,h);this.pixels=new Uint32Array(this.frame.data.buffer);this.depth=new Float32Array(w*h)
 }
 this.pixels.gouache=this.gouache;this.pixels.thread=this.thread;this.pixels.paints=this.atlas;this.pixels.full=this.still>=3;this.pixels.distance=this.distance;this.pixels.meadow=this.meadow;this.pixels.grain=this.pigment
 const pix=this.pixels,d=this.depth,cam=camera.matrixWorld.elements,sm=this.sm,origin=camera.position
 if(room){
 pix.fill(scene.background.r<.03?pack(36,48,60):pack(52,38,36));d.fill(0)
 }else for(let y=0;y<h;y++){
 let v=(h*.5-y)/f,dy=cam[5]*v-cam[9],len=dy<0?-origin.y/dy:1000,fog=min(1,(max(0,len-this.distance-3)*.011)**2)
 let X=origin.x+len*(v*cam[4]-cam[8]-.5*w*cam[0]/f),Z=origin.z+len*(v*cam[6]-cam[10]-.5*w*cam[2]/f)
 for(let x=0;x<w;x++,X+=len*cam[0]/f,Z+=len*cam[2]/f){
 const i=y*w+x
 if(Math.abs(X)>32||Math.abs(Z)>32||len>228){
 const u=(x-w*.5)/f
 const a=.25+Math.atan2(cam[0]*u+cam[4]*v-cam[8],cam[10]-cam[2]*u-cam[6]*v)/Math.PI
 const el=dy/sqrt(1+u*u+v*v),cloud=this.skyline
 const offset=4*(min(1023,Math.floor(absUnit(a)*1024))+1024*min(1023,max(0,floor((.953-el*1.63)*1024))))
 const veil=min(.94,max(0,(.07-el)*11)),gold=min(1,max(0,1-el*4))
 pix[i]=pack((cloud[offset]*(1-.42*night)+night*97*gold)*(1-veil)+(195-62*night)*veil,(cloud[offset+1]*(1-.57*night)+night*34*gold)*(1-veil)+(231-113*night)*veil,(cloud[offset+2]*(1-.339*night)+night*17*gold)*(1-veil)+(247-91*night)*veil)
 d[i]=0;continue
 }
 let c=this.ground[((1024+32*Z)&2047)*2048+((1024+32*X)&2047)]
 let u=(sw/2+k*(side.x*X+side.z*Z))|0,b=(sw/2-k*(up.x*X+up.z*Z))|0
 let l=light.x*X+light.z*Z+.025,t=u+b*sw
 let mix=u>1&&u<sw-1&&b>1&&b<sw-1?((sm[t]>l)+(sm[t+1]>l)+(sm[t-sw]>l)+(sm[t+1-sw]>l))*.25:0
 pix[i]=pack(((c&255)*(1.083-.431*mix)*(1-fog)+205*fog)*(1-.63*night),(((c>>8)&255)*(1.024-.276*mix)*(1-fog)+250*fog)*(1-.56*night),(((c>>16)&255)*(.986-.084*mix)*(1-fog)+213*fog)*(1-.21*night)+night*23)
 d[i]=1/len
 }
 }
 if(!room)for(const tile of scene.children){
 if(!tile.userData.terrain)continue
 if(!this.terrain.has(tile)){
 const g=tile.geometry,ids=g.index.array,cols=g.attributes.color
 const shades=g.userData.shades=new Uint8Array(cols.count*4)
 const vertex=new T.Color()
 for(let i=0;i<cols.count;i++){
 const c=vertex.fromBufferAttribute(cols,i).getHex()
 shades[i*4]=c>>16;shades[i*4+1]=(c>>8)&255;shades[i*4+2]=c&255
 }
 const rgb=g.userData.tints=new Uint32Array(ids.length/3)
 for(let i=0;i<ids.length;i+=3){
 let a=ids[i],b=ids[i+1],c=ids[i+2]
 const channel=j=>(cols.array[a*3+j]+cols.array[b*3+j]+cols.array[c*3+j])/3
 rgb[i/3]=new T.Color(channel(0),channel(1),channel(2)).getHex()
 }
 this.terrain.set(tile,shape(g,tile.matrixWorld,0,false))
 }
 draw(this.terrain.get(tile),pix,d,w,h,m,f,night)
 }
 const hero=this.hero,scale=-f/hero.z;pix.hole=room?null:{wash:this.still>=3?this.pigment:null,x:w*.5+scale*hero.x,y:h*.5-scale*hero.y,near:-1/(hero.z+3.5),canopy:scale*scale*17,inv:-1/(hero.z+.77),r2:scale*scale*5.12}
 for(let obj of this.fixed){
 const active=!room&&this.still<3
 if(active&&obj.rad<1.8&&((obj.x-origin.x)**2+(obj.z-origin.z)**2)>10000)continue
 if(active&&obj.rad<.16&&obj.idx?.length!==36)continue
 if(active&&obj.rad<.75&&obj.idx?.length!==36&&((obj.x-origin.x)**2+(obj.z-origin.z)**2)>1390)continue
 draw(active&&obj.simple?obj.simple:obj,pix,d,w,h,m,f,night)
 }
 if(!room)for(const batch of scene.children){
 if(!batch.userData.outside)continue
 if(!this.regions.has(batch)){
 const elements=[]
 for(let k=0;k<batch.count;k++){
 batch.getMatrixAt(k,temp);batch.getColorAt(k,rgb)
 const hex=rgb.getHex();elements.push(shape(batch.geometry,temp,hex,hex===0xffcd66))
 }
 this.regions.set(batch,elements)
 }
 for(const part of this.regions.get(batch)){
 const distance=(part.x-this.playerX)**2+(part.z-this.playerZ)**2
 const reach=part.rad<.72?58:73
 if(distance>reach*reach)continue
 const opacity=1-T.MathUtils.smoothstep(sqrt(distance),reach-21,reach)
 draw(part,pix,d,w,h,m,f,night,false,opacity)
 }
 }
 if(!room&&this.leaves)paintCPU(this.leaves,m,w,h,f,pix,d,night,hero)
 pix.hole=null
 if(this.still>=3){
 let seed=874
 // Precompute the shaft pattern along a diagonal in camera space.
 const strips=new Float32Array(w+h+1)
 const pan=cam[8]*.81+cam[10]*.68
 for(let j=0;j<strips.length;j++){
  let x=(j-.5*w)/f+pan
  strips[j]=max(0,.5*Math.sin(x*24)+.33*Math.sin(x*55+.25)+.17*Math.sin(x*113))
 }
 for(let i=w+1;i<d.length-w-1;i++){
 let z=d[i],c=pix[i]
 seed=Math.imul(1664525,seed)+1013904223|0
 const s=seed/4294967296*9
 const y=(i/w)|0,x=i-y*w,v=y/h,r=c&255,g=c>>8&255,b=c>>16&255
 const fade=!room&&z>0?min(.17,max(0,(1/z-this.distance-3)*.0034)):0
 const vig=max(0,((x/w-.5)**2+(v-.5)**2)-.083)
 const val=1-.32*vig,ray=room?0:((1-v)*13+fade*63)*strips[x+((h-y)*.48|0)]*(1-.67*night)
 const warm=min(1,(r+g)*.0025)
 pix[i]=pack((r*(.931+.114*warm)*(1-fade)+(174-66*night)*fade+ray+4+s)*val,(g*(.969+.039*warm)*(1-fade)+(220-119*night)*fade+ray*.81+4+s)*val,(b*(1.037-.104*warm)*(1-fade)+(245-91*night)*fade+ray*.46+8+s)*val)
 if(z-min(d[i+1],d[i-1],d[i+w],d[i-w])>z*.0065){
 let c=pix[i]
 pix[i]=pack((c&255)*.48,((c>>8)&255)*.61,((c>>16)&255)*.66)
 }
 }
 }
 // Limit the CPU light pass to projected bounds and reject surfaces in front of each flame.
 for(let j=0;j<this.wickCount;j++){
  const p=this.wickList[j],z=-p.z,k=f/z,cx=w*.5+p.x*k,cy=h*.5-p.y*k
  const reach=room?1.74:3.76,r=min(440,k*reach)
  for(let y=max(0,floor(cy-r));y<min(h,cy+r);y++)for(let x=max(0,floor(cx-r));x<min(w,cx+r);x++){
   const i=y*w+x
   if(!d[i])continue
   const dz=1/d[i]-z,offset=((x-cx)**2+(y-cy)**2)/(k*k)
   const pool=max(0,1-(offset+dz*dz)/(reach*reach)),halo=max(0,1-offset*(room?1.59:.52))*min(1,max(0,(dz+.66)*2))
   const gain=(room?.49:night)*(halo*halo*133+pool*pool*64)
   if(gain>.5){
    const c=pix[i];pix[i]=pack((c&255)+gain,(c>>8&255)+gain*.6,(c>>16&255)+gain*.18)
   }
  }
 }
 if(!room&&this.still>=3&&this.distance<15){
  // The dynamic cast is drawn after the cached scenery, keeping faces sharp.
  const lens=min(1,(15-this.distance)/6)
  const input=pix.slice()
  for(let y=5;y<h-5;y++)for(let x=5,i=y*w+x;x<w-5;x++,i++){
   const blur=lens*min(1,max(0,(1/d[i]-this.distance-2.1)/7))
   if(blur<.09)continue
   const n=ceil(blur*min(4,h*.003)),v=n*w
   let a=input[i],b=input[i+n],c=input[i-n],e=input[i+v],g=input[i-v]
   let rb=(((a&0xff00ff)*4+(b&0xff00ff)+(c&0xff00ff)+(e&0xff00ff)+(g&0xff00ff))>>>3)&0xff00ff
   let green=(((a&65280)*4+(b&65280)+(c&65280)+(e&65280)+(g&65280))>>>3)&65280
   pix[i]=0xff000000|green|rb
  }
 }
 this.base=pix.slice();this.z=d.slice()
 }else{this.pixels.set(this.base);this.depth.set(this.z)}
 scene.traverseVisible(o=>{
 if(o.userData.terrain||!o.isMesh||o.isInstancedMesh||o.material.map||o.material.opacity<=.01)return
 const p=o.matrixWorld.elements
 if((p[12]*m[2]+p[13]*m[6]+p[14]*m[10]+m[14])< -132)return
 const relic=o.userData.relic
 if(relic){
  const z=-(p[12]*m[2]+p[13]*m[6]+p[14]*m[10]+m[14])
  if(z< -14||Math.abs(p[12]*m[0]+p[13]*m[4]+p[14]*m[8]+m[12])>z*w*.5/f+15)return
 }
 const cache=relic&&(this.relics??=new WeakMap())
 let part=cache&&cache.get(o)
 if(!part||!part.matrix.equals(o.matrixWorld)){
  part=shape(o.geometry,o.matrixWorld,o.material.color.getHex(),o.material.isMeshBasicMaterial)
  if(cache){part.matrix=o.matrixWorld.clone();cache.set(o,part)}
 }
 part.relic=relic
 if(relic&&!room)this.pixels.hole={wash:this.pigment,x:w*.5-f*this.hero.x/this.hero.z,y:h*.5+f*this.hero.y/this.hero.z,near:Infinity,inv:-1/(this.hero.z+1.65),r2:(f/this.hero.z)**2*6.52}
 draw(part,this.pixels,this.depth,w,h,m,f,night,false,o.material.opacity)
 this.pixels.hole=null
 })
 this.ctx.putImageData(this.frame,0,0)
 }
}
