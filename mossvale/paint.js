import * as T from './assets/three.module.min.js'

export async function loadPaint(){
 const loader=new T.TextureLoader()
 const [print,field,atlas,gouache,thread,habitat,skyline]=await Promise.all(['canopy','pasture','pigments','gouache','thread','habitat','sky'].map(k=>loader.loadAsync('assets/'+k+'.webp')))
 for(const t of [print,field,atlas,gouache,thread,habitat,skyline]){t.colorSpace=T.SRGBColorSpace;t.anisotropy=4}
 return {print,field,atlas,gouache,thread,habitat,skyline,clock:{value:0}}
}
// Each layer is placed in world space. Front and back layers have different depth
// so there is parallax through the branches when orbiting.
export function plant(scene,renderer,gpu,print,clumps,habitat){
 if(!gpu){
 const previews=[]
 for(let size of [256,96,32]){
 const canvas=document.createElement('canvas');canvas.width=size*2;canvas.height=size*4
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 ctx.imageSmoothingQuality='high';ctx.drawImage(print.image,0,0,size*2,size*2)
 ctx.drawImage(habitat.image,0,size*2,size*2,size*2)
 previews.push({size,data:ctx.getImageData(0,0,size*2,size*4).data})
 }
 renderer.leaves={previews,clumps}
 const tick=(_hero,_night,clear)=>{renderer.leaves.clear=clear}
 tick.extend=extra=>{renderer.leaves.clumps=clumps.concat(extra)}
 return tick
 }
 const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 const capacity=clumps.length+12000
 const origin=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3)
 const plant=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
 geo.setAttribute('origin',origin);geo.setAttribute('plant',plant)
 function extend(extra){
  const all=clumps.concat(extra)
  geo.instanceCount=Math.min(all.length,capacity)
  for(let i=0;i<geo.instanceCount;i++){
   const a=all[i]
   origin.setXYZ(i,a[0],a[1],a[2])
   plant.setXYZW(i,a[3],a[4],a[5],a[6])
  }
  origin.needsUpdate=true;plant.needsUpdate=true
 }
 extend([])
 const u={clearance:{value:0},clock:{value:0},paper:{value:print},herbs:{value:habitat},night:{value:0},hero:{value:new T.Vector3()},haze:{value:new T.Color()}}
 const material=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,
 vertexShader:`attribute vec3 origin;
 attribute vec4 plant;
 uniform vec3 hero;
 uniform float clearance;
 uniform float clock;
 varying vec2 tex;
 varying float tone,depth,herb,coverage;
 void main(){
 vec4 center=modelViewMatrix*vec4(origin,1.);
 float type=plant.z;
 vec2 edge=(center.xy/min(-.01,center.z)-hero.xy/hero.z)*hero.z;
 float r=length(edge);
 float reach=max(1.15,abs(plant.x)*.46);
 vec3 delta=(center.xyz-hero)*mat3(viewMatrix);
 coverage=1.-smoothstep(53.,76.,length(delta.xz));
 if(origin.y>3.25)coverage*=1.-smoothstep(1.63,4.21,center.z-hero.z)*(1.-smoothstep(4.3,8.44,r));
 coverage*=1.-smoothstep(.44,1.63,center.z-hero.z)*(1.-smoothstep(.62*reach,1.36*reach,r));
 if((type<.5||type>7.5||type==3.)&&clearance>0.){
  coverage*=1.-clearance*(1.-smoothstep(3.25,5.4,r))*smoothstep(-2.,-.4,center.z-hero.z);
 }
 bool hide=coverage<.002;
 herb=type>7.5?-1.:step(3.5,type);
 vec2 tile=vec2(mod(type,2.),1.-floor(mod(type,4.)*.5));
 tex=(tile+.012+.976*uv)*.5;
 tone=plant.w;
 depth=-center.z;
 center.xy+=position.xy*plant.xy;
 float wind=sin(clock*1.86+origin.x*.57+origin.z*.45)+.32*sin(3.9*clock+origin.z);
 center.x+=wind*(type==3.?1.-uv.y:type==6.?0.:uv.y)*min(.094,abs(plant.x)*.043);

 gl_Position=hide?vec4(2.,2.,2.,1.):projectionMatrix*center;
 }`,
 fragmentShader:`uniform sampler2D paper,herbs;
 uniform float night;
 uniform vec3 hero,haze;
 varying vec2 tex;
 varying float tone,depth,herb,coverage;
 void main(){
 vec4 c=herb>.5?texture2D(herbs,tex):texture2D(paper,tex);
 if(c.a<.375 || coverage<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard;
 vec3 rgb=c.rgb*vec3(tone,tone,.17+.87*tone);
 if(herb<-.5)rgb=rgb*vec3(.48,1.1,.61)+vec3(.015,.048,.092);
 rgb*=mix(vec3(1.),herb<-.5?vec3(.27,.68,1.):vec3(.157,.231,.538),night);
 rgb=mix(rgb,haze,smoothstep(15.,91.,depth+hero.z)*.82);
 gl_FragColor=vec4(rgb,1.);
 #include <colorspace_fragment>
 }`})
 const batch=new T.Mesh(geo,material);batch.frustumCulled=false;scene.add(batch)
 const tick=(hero,dusk,clear=0)=>{u.clearance.value=clear;u.clock.value=performance.now()*.001;u.hero.value.copy(hero);u.night.value=dusk;u.haze.value.copy(scene.fog.color)}
 tick.extend=extend;return tick
}

// A screen-space stamp that uses the same camera, depth buffer and atlas as the GPU.
export function paintCPU(collection,m,w,h,f,pix,d,night,hero){
 const {clumps,previews}=collection
 for(let i=0;i<clumps.length;i++){
 let [x,y,z,width,height,type,tone]=clumps[i]
 const D=-(m[2]*x+m[6]*y+m[10]*z+m[14])
 if(D<=.7||D>141)continue
 const u=(m[0]*x+m[4]*y+m[8]*z+m[12])/D,v=(m[1]*x+m[5]*y+m[9]*z+m[13])/D
 const cx=w*.5+u*f,cy=h*.5-v*f,ww=Math.abs(width)*f/D,hh=height*f/D
 if(cx+ww*.5<0||cx-ww*.5>w||cy+hh*.5<0||cy-hh*.5>h||ww<3)continue
 const smooth=T.MathUtils.smoothstep,dz=-D-hero.z
 const dx=u*D-hero.x,dy=v*D-hero.y
 let fade=1-smooth(Math.hypot(m[0]*dx+m[1]*dy+m[2]*dz,m[8]*dx+m[9]*dy+m[10]*dz),53,76)
 if(dz>.44){
 const r=Math.hypot(u*hero.z+hero.x,v*hero.z+hero.y),reach=Math.max(1.15,Math.abs(width)*.46)
 if(y>3.25)fade*=1-smooth(dz,1.63,4.21)*(1-smooth(r,4.3,8.44))
 fade*=1-smooth(dz,.44,1.63)*(1-smooth(r,.62*reach,1.36*reach))
 }
 if(collection.clear&&(type===0||type===3||type>7)){
  const r=Math.hypot(u*hero.z+hero.x,v*hero.z+hero.y)
  fade*=1-collection.clear*(1-smooth(r,3.25,5.4))*smooth(dz,-2,-.4)
 }
 if(fade<.002)continue
 const {size,data}=previews[ww>125?0:ww>42?1:2],stride=size*2
 const left=cx-ww*.5,top=cy-hh*.5,inv=1/D
 let A=Math.max(0,Math.ceil(left)),B=Math.min(w,Math.ceil(left+ww)),start=Math.max(0,Math.ceil(top)),end=Math.min(h,Math.ceil(top+hh))
 let fog=Math.min(.79,Math.max(0,D+hero.z-9)**2*.000187),br=Math.sqrt(tone)*(1-fog)
 let red=br*(1-.61*night),gr=br*(1-.54*night),bl=(.088+br*.926)*(1-.264*night)
 let ar=fog*(255-134*night),ag=fog*(249-128*night),ab=fog*(217-64*night)
 if(type===8){type=0;red*=.71;gr*=1.09+night*.77;bl*=1.18;ag+=16;ab+=49}
 for(let j=start;j<end;j++){
 let row=((type>>1)*size+((.012+(j-top)*.976/hh)*size|0))*stride+(type%2)*size
 for(let k=A,t=j*w+A;k<B;k++,t++){
 if(d[t]>=inv)continue
 const offset=(k-left)*.976/ww
 let a=(row+(((width>0?.012+offset:.988-offset)*size)|0))*4
 if(data[a+3]<96)continue
 const bg=pix[t];d[t]=inv
 pix[t]=(255<<24)|(Math.min(255,data[a]*red+ar)|0)|(Math.min(255,data[a+1]*gr+ag)<<8)|(Math.min(255,data[a+2]*bl+ab)<<16)
 if(fade<.999){
  const c=pix[t],b=1-fade
  pix[t]=0xff000000|(((bg&255)*b+(c&255)*fade)|0)|(((bg>>8&255)*b+(c>>8&255)*fade)<<8)|(((bg>>16&255)*b+(c>>16&255)*fade)<<16)
 }
 }
 }
 }
}
