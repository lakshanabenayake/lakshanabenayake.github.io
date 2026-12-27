import * as T from './assets/three.module.min.js'

// Read the static GLB subset exported by art/workshop.py. Each pivot is a draw
// call, regardless of the number of material slots in the editable Blender file.
export function decodeWorkshop(data){
 const view=new DataView(data)
 if(view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2)throw Error('Invalid workshop model')
 const size=view.getUint32(12,true),bin=28+size
 const file=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,size)))
 const types={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}
 function read(i){
  const a=file.accessors[i],v=file.bufferViews[a.bufferView]
  if(v.byteStride||a.sparse)throw Error('Expected packed Blender attributes')
  return new types[a.componentType](data,bin+(v.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==='VEC3'?3:1))
 }
 const parts={},buffers={}
 for(const node of file.nodes){
  const key=node.name.split(':')[0]
  const b=buffers[key]??={weave:[],positions:[],normals:[],colors:[],shades:[],indices:[]}
  for(const p of file.meshes[node.mesh].primitives){
   const v=read(p.attributes.POSITION),n=read(p.attributes.NORMAL)
   const color=new T.Color(file.materials[p.material].name.slice(0,7))
   const hex=color.getHexString()
   const shingles=['b34732','d96240','cb5438','dd724b'].includes(hex)
   const timber=['694032','995f3c','c78a51','477c70','437468','b0775b'].includes(hex)
   const render=['ffd692','d3c79a','ffc681','f9bb77'].includes(hex)
   const offset=b.positions.length/3
   for(const i of read(p.indices))b.indices.push(offset+i)
   for(let i=0;i<v.length;i+=3){
    const x=v[i],y=v[i+1],z=v[i+2]
    // Painted occlusion follows the actual eyelid hollows, hairline and eaves.
    let shade=0
    if(key==='Face'&&z>0){
     const g=(a,b)=>Math.exp(-a*a-b*b)
     shade=.44*g((Math.abs(x)-1.38)/1.01,(y-.37)/.64)+.23*g(x/.68,(y+1.4)/.24)+.21*g(x/1.08,(y+2.53)/.24)
     shade+=.262*g((x-.712)/.227,(y+.355)/.99)+.135*g((x-2.14)/1.32,(y+1.92)/1.6)
     shade+=.34*g((y-2.46+.067*x*x)/.56,x/4)+.18*g((Math.abs(x)-2.72)/.57,y/2)
    }
    if(key==='Shop'||key==='Bakery'){
     shade=.26*Math.max(0,1-y*1.46)+.32*Math.max(0,1-Math.abs(y-2.51))*Math.max(0,Math.min(1,(2.82-z)*1.6))
    }
    if(key==='Shop'||key==='Bakery'||key==='Portal'){
     const h=shingles?6:timber?5:render?7:0
     if(h===6)b.weave.push(z/2.36+.5,-Math.atan2(x,y-3.292)*2.156/2.62+.51,h)
     else if(h===5)b.weave.push((x+.52*z)/2.18,(-y+.53*z)/1.482,h)
     else b.weave.push((x+z)/4.8,-y/3.22,h)
    }
    if(['Pack','Cap','Boot','Hand','Sleeve'].includes(key))b.weave.push(.5+.82*x+.39*z,.5-.887*y+.27*z,0)
    if(/_(Body|Dye|Hat|Cape|Pack|Arm[LR]|Thigh[LR])$/.test(key)){
     b.weave.push(.5+.675*x+.43*z,.45-.665*y+.23*z,0)
     shade+=.088*(1-n[i+1])
    }
    if(key==='Head')shade+=.23*Math.exp(-((y-.155)**2)/.012)
    if(key==='Pack')shade+=.153*Math.exp(-((y-.02)**2)/.014)
    const c=color.clone()
    c.r*=1-shade;c.g*=1-shade*.806;c.b*=1-shade*.493
    b.positions.push(x,y,z);b.normals.push(n[i],n[i+1],n[i+2])
    b.colors.push(c.r,c.g,c.b)
    const rgb=c.getHex()
    b.shades.push(rgb>>16,(rgb>>8)&255,rgb&255,255)
   }
  }
 }
 for(const [key,b] of Object.entries(buffers)){
  const g=parts[key]=new T.BufferGeometry()
  g.name=key
  g.setAttribute('position',new T.Float32BufferAttribute(b.positions,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(b.normals,3))
  g.setAttribute('color',new T.Float32BufferAttribute(b.colors,3))
  g.setIndex(b.indices)
  g.userData.sculpt=true
  if(b.weave.length){
   g.setAttribute('weave',new T.Float32BufferAttribute(b.weave,3))
   g.userData.paint=key==='Shop'||key==='Bakery'||key==='Portal'?11:key==='Pack'||key==='Boot'||key.endsWith('_Pack')?12:14
  }
  if(key==='Face'||key==='Locks'||key==='Turret')g.userData.paint=1
  g.userData.shades=new Uint8Array(b.shades)
  g.computeBoundingSphere()
 }
 return parts
}
