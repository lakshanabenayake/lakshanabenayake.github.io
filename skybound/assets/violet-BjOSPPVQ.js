import{G as M,M as S,U as z}from"./three-webgl-DIZhOfo9.js";import{c as g,a as L}from"./world-U8dulDn0.js";import{cJ as f,a8 as _,D as w,aX as F,B as j}from"./three-core-B4vvGD1C.js";import"./maps-BmjfLCH-.js";const D=""+new URL("runner-DiXUe26o.glb",import.meta.url).href,N=`// One pass for all of Violet's surfaces. The city sun supplies the shadow map.
#include <common>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
varying vec3 N, pos, pigment, portrait, localSun;
varying vec2 coords;
varying vec4 style;
uniform sampler2D albedo, relief, surface;
uniform vec2 strength;

float band(float x,float threshold,float softness) {
  float w=max(softness,.65*fwidth(x));
  return smoothstep(threshold-w,threshold+w,x);
}
float oval(vec2 p,vec2 r) { p/=r; return exp(-dot(p,p)); }

void main() {
  vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
  vec3 light=directionalLights[0].direction;
  float L=dot(n,light);
  float shade=1.-getShadowMask();
  vec3 tint=pigment;
  float rim=.48;
  int kind=int(style.x+.5);
  vec2 pt=vec2(abs(portrait.x),portrait.y);
  // Sample before branching so UV derivatives stay defined at material boundaries.
  vec3 weave=texture2D(albedo,coords).rgb;
  vec3 bump=texture2D(relief,coords).xyz*2.-1.;
  vec2 finish=texture2D(surface,coords).gb;
  vec2 dx=dFdx(coords),dy=dFdy(coords);
  vec3 x=cross(dFdy(pos),n),y=cross(n,dFdx(pos));
  vec3 h=normalize(light+vec3(0.,0.,1.));
  if(kind==2 || kind==3) {
    float lit=band(L,.06,.035);
    if(kind==2) {
      float face=smoothstep(.025,.068,portrait.z);
      vec3 plane=normalize(vec3(portrait.x*10.,(portrait.y-.082)*4.,.88));
      lit=mix(lit,band(dot(plane,localSun)+.21-pt.x*2.5,.06,.052),face);
      float blush=oval(pt-vec2(.046,.074),vec2(.024,.014))+
                  oval(pt-vec2(.037,.103),vec2(.027,.010));
      tint*=mix(vec3(1.),vec3(1.,.61,.68),.58*face*blush);
    }
    tint*=mix(vec3(.74,.51,.61),vec3(1.,.98,1.),min(lit,1.-shade*.76));
    rim=.82;
  } else if(kind>=4 && kind<=6) {
    tint*=mix(vec3(.45,.43,.60),vec3(1.),band(L,.06,.035))*(1.-.28*shade);
    if(kind!=4) {
      float u=coords.x*2.-1.;
      float mid=kind==6?-.084+.027*light.x:.173+.008*light.y-.014*portrait.x*light.x;
      float height=kind==6?portrait.y+.016*u+.022*n.y:portrait.y+.024*(1.-max(0.,n.z))+.004*u-.004*u*u;
      float span=(.0049+.0039*abs(u)+.007*pow(abs(sin(5.2*u+.6)),8.))*(kind==6?2.:1.);
      float shine=(1.-band(abs(height-mid),span,.00065))*smoothstep(.03,.46,L);
      tint+=vec3(.044,.047,.09)*shine*(1.-.52*shade)+vec3(.014,.015,.026)*band(dot(n,h),.79,.044);
      tint*=1.-.21*smoothstep(.80,.99,abs(u));
    }
    rim=.66;
  } else if(kind>=8) {
    if(kind==8) {
      tint*=mix(vec3(1.06,.99,1.08),vec3(.46,.32,.66),smoothstep(.088,.101,pt.y));
      tint+=vec3(.115,.048,.154)*oval(pt-vec2(.034,.089),vec2(.006,.004));
    }
    if(kind==9)tint*=mix(vec3(1.),vec3(.68,.56,.7),band(pt.y,.096,.001));
    if(kind==10)tint+=vec3(.21,.096,.11)*oval(pt-vec2(.005,.031),vec2(.0028,.001));
    tint*=1.-.14*shade;
    rim=0.;
  } else {
    vec2 response=style.yz/255.;
    vec3 fine=n;
    if(kind==1) {
      tint*=weave;
      response*=finish;
      bump.xy*=strength;
      vec3 t=x*dx.x+y*dy.x,b=x*dx.y+y*dy.y;
      float scale=inversesqrt(max(1.e-20,max(dot(t,t),dot(b,b))));
      fine=normalize(n*bump.z+scale*(t*bump.x+b*bump.y));
    }
    float gloss=1.-response.x;
    float spec=pow(max(0.,dot(fine,h)),mix(9.,65.,gloss));
    vec3 metal=tint*(.46+.50*band(abs(fine.y+.28*fine.x),.16,.014)+.32*L)+vec3(spec);
    tint*=mix(vec3(.49,.435,.58),vec3(1.),band(L,.115,.034)*(1.-.63*shade));
    tint=tint*(.94+.16*L+.61*dot(fine-n,light))+.074*spec*gloss*(1.-shade);
    tint=mix(tint,metal,response.y);
    if(kind==7)tint+=vec3(.076,.012,.10)*band(dot(fine,h),.83,.018)*(1.-shade);
  }
  float edge=(1.-band(abs(n.z),.225,.068))*band(dot(n.xy,normalize(vec2(-light.x,.46))),.4,.14);
  gl_FragColor=vec4(tint+vec3(.094,.123,.204)*rim*edge,1.);
  #include <colorspace_fragment>
}
`,k=`
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
`;async function C(o){const{scene:c,animations:h}=await new M().setMeshoptDecoder(S).loadAsync(D),a=c.getObjectByName("Violet");for(const t of["Head","Chest","Hips","Ribbon","Tail4","ShinL","ShinR","KneeL","KneeR"])if(!a.skeleton.getBoneByName(t))throw new Error("Missing Violet joint "+t);const e=a.material;if(!e.map||!e.normalMap||!e.roughnessMap||!a.geometry.hasAttribute("_style"))throw new Error("Incomplete Violet materials");for(const t of[e.map,e.normalMap,e.roughnessMap])t.anisotropy=4;a.frustumCulled=!1,a.receiveShadow=!0,a.material=new _({lights:!0,vertexColors:!0,side:w,uniforms:{...F.clone(z.lights),albedo:{value:e.map},relief:{value:e.normalMap},surface:{value:e.roughnessMap},strength:{value:e.normalScale},key:{value:o.clone().normalize()}},vertexShader:`
 #include <common>
 #include <skinning_pars_vertex>
 #include <shadowmap_pars_vertex>
 attribute vec4 _style;
 uniform vec3 key;
 varying vec3 N,pos,pigment,portrait,localSun;
 varying vec2 coords;
 varying vec4 style;
 void main(){
 ${k}
 #include <worldpos_vertex>
 #include <shadowmap_vertex>
 N=transformedNormal; pos=mvPosition.xyz; coords=uv; style=_style; pigment=color;
 portrait=(position*vec3(-1.,1.,-1.)-vec3(0.,1.48332,0.))/1.06;
 localSun=normalize(key*mat3(modelMatrix)*mat3(skinMatrix))*vec3(-1.,1.,-1.);
 }
 `,fragmentShader:N});const r=c.getObjectByName("VioletInk");return r.material=new _({side:j,vertexShader:`
 #include <common>
 #include <skinning_pars_vertex>
 attribute vec4 _style;
 void main(){
 ${k}
 if(_style.w<.5)gl_Position=vec4(2.,2.,2.,1.);
 else {
 gl_Position.xy-=normalize(transformedNormal).xy*vec2(projectionMatrix[0][0],projectionMatrix[1][1])*.0045;
 gl_Position.z+=.00005;
 }
 }`,fragmentShader:`void main(){
 gl_FragColor=vec4(.009,.006,.021,1.);
 #include <colorspace_fragment>
 }`}),r.material.shadowSide=w,r.castShadow=!0,r.frustumCulled=!1,c.animations=h,{root:c,mesh:a}}function T(o){const c=["L","R"].flatMap(n=>[["Arm","Shoulder"],["Forearm","Elbow"],["Shin","Knee"]].map(([d,s])=>({joint:o[d+n],helper:o[s+n],rest:o[d+n].quaternion.clone()}))),h=Array.from({length:5},(n,d)=>o["Tail"+d]);let a=0,e=0,r=0,t=0,m=0;return(n,d,s,v)=>{for(const{joint:i,helper:l,rest:u}of c)l.quaternion.copy(u).slerp(i.quaternion,.5);const p=g(Math.hypot(n.vx,n.vz)/12,0,1),y=.15+.64*p+g(n.vy*.035,-.32,.28)+.1*n.impact;r=v?y:f.damp(r,y,10,s),e=v?0:f.damp(e,g(L(n.face-a)/Math.max(s,.001),-4,4)*.08,9,s),m=v?n.wall:f.damp(m,n.wall,19,s),a=n.face,t=v?0:(t+s*(5+p*8))%(Math.PI*2);for(const[i,l]of h.entries())l.rotation.set((i?.05+.04*p:-r)+.06*Math.sin(t-i*.65),0,(i?0:e+.18*m)+.045*Math.cos(t-i*.6));o.Ribbon.rotation.set(.16*Math.sin(t),e,.1*Math.cos(t));for(const[i,l]of[[-1,"L"],[1,"R"]]){const u=n.grip||n.vault?1:Math.max(0,-i*m),x=f.lerp(.32+p*.74,.08,u);for(const b of["Index","Middle","Ring","Little"])o[b+l].rotation.z=-i*x*.83,o[b+"Tip"+l].rotation.z=-i*x*.96;o["Thumb"+l].rotation.x=-.42*x}}}export{C as loadViolet,T as violetMotion};
