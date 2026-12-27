// 5 timber, 6 shingles, 7 plaster, 8 stone, 9 bark, 10 water.
// 11 reads the Blender material number from the mesh. 12–14 follow a garment's UVs.
const copies=new WeakMap()
export function surface(g,id){
 let variants=copies.get(g)
 if(!variants)copies.set(g,variants=new Map())
 if(!variants.has(id)){
  const copy=g.clone()
  copy.userData={...g.userData,paint:id}
  variants.set(id,copy)
 }
 return variants.get(id)
}

export function tintMaterial(m,id,paints){
 const parent=m.onBeforeCompile
 m.defines={...m.defines,ILLUSTRATION:id}
 m.onBeforeCompile=function(shader,renderer){
  parent.call(this,shader,renderer)
  shader.uniforms.gouache={value:paints.gouache}
  shader.uniforms.thread={value:paints.thread}
  shader.uniforms.brookTime=paints.clock
  shader.vertexShader=`
  varying vec3 motifPoint;
  #if ILLUSTRATION >= 11
  attribute vec3 weave;
  #endif
  `+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  #if ILLUSTRATION >= 11
   motifPoint=weave;
  #elif defined(USE_INSTANCING)
   motifPoint=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
  #else
   motifPoint=(modelMatrix*vec4(position,1.)).xyz;
  #endif
  `)
  shader.fragmentShader=`
  varying vec3 motifPoint;
  uniform sampler2D gouache, thread;
  uniform float brookTime;
  `+shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  vec3 pnt=motifPoint;
  float kind=float(ILLUSTRATION);
  #if ILLUSTRATION == 11
   kind=floor(pnt.z+.5);
  #endif
  vec2 xy;
  #if ILLUSTRATION >= 11
   xy=pnt.xy;
  #else
   xy=vec2((pnt.x+.71*pnt.z)/2.35,(-pnt.y+.83*pnt.z)/1.58);
   if(kind==6.)xy=vec2(pnt.z/2.73,(-pnt.y+.052*pnt.x)/2.45);
   if(kind==7.)xy=vec2((pnt.x+pnt.z)/4.64,-pnt.y/3.09);
   if(kind==8.)xy=vec2((pnt.x+.83*pnt.z)/3.78,(-pnt.y+.27*pnt.z)/3.78);
   if(kind==9.)xy=vec2(pnt.y/2.91,(pnt.x+pnt.z)/1.31);
   if(kind==10.)xy=pnt.xz/8.2+vec2(.006*sin(pnt.z*2.1+brookTime),-.018*brookTime);
  #endif
  float sw=kind==9.?0.:kind>=12.?kind-11.:kind==10.?0.:kind-5.;
  vec2 at=(vec2(mod(sw,2.),floor(sw*.5))+.011+.978*fract(xy))*.5;
  at.y=1.-at.y;
  vec3 dye=kind>=10.?texture2D(thread,at).rgb:texture2D(gouache,at).rgb;
  vec3 baseInk=diffuseColor.rgb;
  if(kind==5.||kind==9.)diffuseColor.rgb=baseInk*(.38+1.18*dye.r)+.046*dye;
  if(kind==6.)diffuseColor.rgb=baseInk*(.29+1.21*dye.r);
  if(kind==7.)diffuseColor.rgb=mix(baseInk,dye,.76);
  if(kind==8.)diffuseColor.rgb=mix(baseInk,dye,.67);
  if(kind==10.)diffuseColor.rgb=mix(baseInk,dye,.61);
  if(kind==12.)diffuseColor.rgb=baseInk*(.61+1.46*dye.r);
  if(kind==13.){
   float gilt=smoothstep(.19,.38,dye.g)*smoothstep(.79,.94,xy.y);
   diffuseColor.rgb=mix(baseInk*(.27+1.12*dye.r),dye,gilt);
  }
  if(kind==14.)diffuseColor.rgb=baseInk*(.27+1.05*dye.g);
  `)
 }
 return m
}

// The software renderer reads the same four swatches per sheet, top-left origin.
export function paintedPixel(id,x,y,z,base,buf){
 let u=x,v=y
 if(id===11)id=Math.round(z)
 else if(id===5){u=(x+.71*z)/2.35;v=(-y+.83*z)/1.58}
 else if(id===6){u=z/2.73;v=(-y+.052*x)/2.45}
 else if(id===7){u=(x+z)/4.64;v=-y/3.09}
 else if(id===8){u=(x+.83*z)/3.78;v=(-y+.27*z)/3.78}
 else if(id===9){u=y/2.91;v=(x+z)/1.31}
 else if(id===10){u=x/8.2;v=z/8.2}
 if(!id)return base
 const slot=id===9||id===10?0:id>=12?id-11:id-5
 const stride=1024
 const k=4*((slot%2)*512+5+Math.floor(502*(u-Math.floor(u)))+stride*((slot>>1)*512+5+Math.floor(502*(v-Math.floor(v)))))
 const atlas=id>=10?buf.thread:buf.gouache
 const r=atlas[k],g=atlas[k+1],b=atlas[k+2]
 let a=1,mix=0
 if(id===5||id===9){a=.52+.00238*r;mix=.059}
 if(id===6)a=.43+.00294*r
 if(id===7)mix=.73
 if(id===8)mix=.67
 if(id===10)mix=.61
 if(id===12)a=.659+.00243*r
 if(id===13){a=.515+.00238*r;if(g>121&&y>.8)mix=.94}
 if(id===14)a=.285+.00328*g
 a*=1-mix
 return Math.min(255,(base>>16)*a+r*mix)<<16|Math.min(255,(base>>8&255)*a+g*mix)<<8|Math.min(255,(base&255)*a+b*mix)
}
