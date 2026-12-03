import * as T from 'three'
import { random } from './random'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const TAU = Math.PI * 2
const startY = -5.5
const height = 13.1
const radius = 5.15
const color = value => new T.Color(value)
const dummy = new T.Object3D()
const up = new T.Vector3(0, 1, 0)

function widthAt(t) { return radius * Math.pow(Math.max(0, 1-t), .82) * (.85+.15*Math.min(1,t*10)) }

function burstTarget(rng) {
  const yaw=rng()*TAU
  const vertical=rng()*2-1
  const reach=Math.pow(rng(),.36)
  const horizontal=Math.sqrt(1-vertical*vertical)*reach
  return new T.Vector3(Math.cos(yaw)*horizontal*22,1.5+vertical*reach*12.9,Math.sin(yaw)*horizontal*13)
}

function dissolveDuringBurst(material, dissolve) {
  material.onBeforeCompile=shader=>{
    shader.uniforms.treeDissolve=dissolve
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSprigPosition;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSprigPosition = position;')
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float treeDissolve;\nvarying vec3 vSprigPosition;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (treeDissolve > 0.0) {
          vec3 cell = floor(vSprigPosition * 8.0);
          float threshold = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
          if (threshold < treeDissolve) discard;
        }
      `)
  }
}
function needleGeometry(lite) {
  const rng = random(5479)
  const vertices=[], colors=[], wood=[]
  const shades=['#10382d','#204e38','#235641','#142f28','#2b614b','#19503b','#3e715c'].map(color)
  const frosts=['#5d8473','#809d8c','#bacfbf'].map(color)
  const tip = new T.Vector3(), branch = new T.Vector3()
  const stock = new T.CylinderGeometry(.61,1,1,5,1).toNonIndexed()
  const branches = lite ? 17 : 23
  for(let tier=0; tier<branches; tier++) {
    const level=.055+tier/(branches-1)*.917
    const spokes=Math.round(17-level*9)
    for(let j=0; j<spokes; j++) {
      const theta=(j/spokes)*TAU+tier*.83+(rng()-.5)*.30
      const length=widthAt(level)*(.76+.30*rng())
      const y=startY+height*level+(rng()-.5)*.34
      const x=Math.cos(theta), z=Math.sin(theta)
      const lift=(rng()-.41)*.41+.17
      const curl=.54+length*.065
      const curve = new T.CubicBezierCurve3(
        new T.Vector3(x*.12,y,z*.12),
        new T.Vector3(x*length*.40,y-.36,z*length*.40),
        new T.Vector3(x*length*.76,y+lift-curl,z*length*.76),
        new T.Vector3(x*length,y+lift,z*length)
      )
      for(let k=0; k<4; k++) {
        const a=curve.getPoint(k/4), b=curve.getPoint((k+1)/4)
        branch.subVectors(b,a)
        dummy.position.copy(a).lerp(b,.5)
        dummy.quaternion.setFromUnitVectors(up,tip.copy(branch).normalize())
        const thickness=(.027+length*.011)*(1-k*.17)
        dummy.scale.set(thickness,branch.length(),thickness)
        dummy.updateMatrix()
        wood.push(stock.clone().applyMatrix4(dummy.matrix))
      }
      const sprigs=lite?18:35
      for(let k=0;k<sprigs;k++) {
        const u=.08+k/sprigs*.91
        const node=curve.getPoint(u)
        const angle=theta+(k%2?1:-1)*(.29+rng()*1.32)
        const alongX=Math.cos(angle), alongZ=Math.sin(angle)
        const sprigLength=(.10+length*.175)*Math.pow(1-u,.45)*(.64+.61*rng())
        const sprigRise=.14+rng()*.55
        const needles=lite?8:15
        const spruce=shades[Math.floor(rng()*shades.length)]
        const under=rng()<.22
        for(let n=0;n<needles;n++) {
          const v=(n+.4)/needles, spin=n*2.399963+(rng()-.5)*.78
          const xx=node.x+alongX*sprigLength*v
          const zz=node.z+alongZ*sprigLength*v
          const yy=node.y+sprigLength*v*sprigRise
          const slender=(.095+rng()*.17+length*.016)*(1-v*.55)
          const ox=Math.cos(spin)*Math.sin(angle), oz=-Math.cos(spin)*Math.cos(angle)
          const oy=Math.sin(spin)*.78+(under?-.17:.22)
          const blade=.012+rng()*.019
          const blX=Math.sin(angle)*blade, blZ=-Math.cos(angle)*blade
          vertices.push(xx-blX,yy-.007,zz-blZ,xx+blX,yy+.009,zz+blZ,
            xx+(ox+alongX*.40)*slender,yy+oy*slender,zz+(oz+alongZ*.40)*slender)
          const frost=oy>.31 && rng()<.15 && u>.49
          const shade=frost?frosts[Math.floor(rng()*frosts.length)]:spruce
          const value=.52+rng()*.48
          colors.push(spruce.r*.48,spruce.g*.48,spruce.b*.48,
            spruce.r*value,spruce.g*value,spruce.b*value,shade.r*1.15,shade.g*1.15,shade.b*1.15)
        }
      }
    }
  }
  stock.dispose()
  const needles=new T.BufferGeometry()
  needles.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  needles.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  needles.computeVertexNormals()
  const branchesGeo=mergeGeometries(wood)
  wood.forEach(g=>g.dispose())
  return { needles, branches: branchesGeo }
}

const pointVertex=`
  uniform float time;
  uniform float spread;
  uniform float floating;
  uniform float burstWidth;
  uniform float pixels;
  uniform float audio;
  uniform float garland;
  attribute vec3 drift;
  attribute vec3 color;
  attribute float seed;
  attribute float size;
  attribute float kind;
  varying vec3 vColor;
  varying float vKind;
  varying float vBurst;
  void main(){
    float s=seed*6.283185;
    vec3 target=position+drift;
    target.xz*=burstWidth;
    float expansion=mix(floating*.76,1.,spread);
    vec3 p=mix(position,target,expansion);
    p+=expansion*vec3(sin(time*.61+s)*.61,cos(time*.48+s)*.56,sin(time*.54+s)*.62);
    float wave=.5+.5*sin(time*(1.3+seed*3.)+s*4.);
    vBurst=smoothstep(0.06,.78,spread);
    float chase=pow(.5+.5*sin(position.y*1.58-time*1.85),3.);
    float sparkle=mix(.67+.68*pow(wave,2.),.93+.21*wave+.23*chase,garland);
    vColor=color*(sparkle+audio*.35)*(1.+1.38*vBurst);
    vKind=kind;
    vec4 mv=modelViewMatrix*vec4(p,1.);
    float sparkSize=size+vBurst*(3.8+5.1*seed*seed);
    gl_PointSize=clamp(sparkSize*pixels*35./max(1.,-mv.z)*(1.+audio*.045),1.,94.);
    gl_Position=projectionMatrix*mv;
  }
`
const pointFragment=`
  varying vec3 vColor;
  varying float vKind;
  varying float vBurst;
  void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float r=length(p);
    float core=exp(-r*r*mix(44.,16.,vBurst));
    float halo=exp(-r*r*mix(9.,6.4,vBurst))*(1.-smoothstep(.57,1.,r));
    float glint=exp(-abs(p.x)*36.-abs(p.y)*6.)+exp(-abs(p.y)*41.-abs(p.x)*6.);
    float brightness=halo*(.66+.17*vBurst)+core*.82+glint*vKind*.64;
    if(brightness<.015)discard;
    gl_FragColor=vec4(vColor+core*.67,brightness);
    #include <colorspace_fragment>
  }
`
export function makePoints(rows, garland=false) {
  const geometry=new T.BufferGeometry()
  for(const [name,size] of [['position',3],['drift',3],['color',3],['seed',1],['size',1],['kind',1]]) {
    geometry.setAttribute(name,new T.Float32BufferAttribute(rows.flatMap(row=>row[name]),size))
  }
  const uniforms={ time:{value:0}, spread:{value:0}, floating:{value:0}, burstWidth:{value:1}, pixels:{value:1}, audio:{value:0}, garland:{value:garland?1:0} }
  const material=new T.ShaderMaterial({uniforms,vertexShader:pointVertex,fragmentShader:pointFragment,transparent:true,
    blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
  const points=new T.Points(geometry,material)
  points.frustumCulled=false
  return points
}

function particleRows(count, config) {
  const rng=random(4618)
  const burstRng=random(28749)
  const tints=[config.primary,config.accent,'#fff2d5','#a6defb'].map(color)
  return Array.from({length:count},()=>{
    const t=Math.pow(rng(),1.36)*.99
    const angle=rng()*TAU, r=widthAt(t)*(.55+rng()*.49)
    const y=startY+height*t+(rng()-.5)*.43
    const x=Math.cos(angle)*r,z=Math.sin(angle)*r
    const p=rng(), bright=rng()
    const tint=tints[p<.62?0:p<.80?1:p<.92?2:3].clone().multiplyScalar(.14+bright*.58)
    const target=burstTarget(burstRng)
    return {
      position:[x,y,z],drift:[target.x-x,target.y-y,target.z-z],
      color:tint.toArray(), seed:rng(), size:.72+bright*bright*(bright>.978?11.4:4.5),kind:bright>.989?.62:0,
    }
  })
}

function curveLine(curve, radius, material, segments=96, sides=5) {
  return new T.Mesh(new T.TubeGeometry(curve,segments,radius,sides,false),material)
}

function garland(lite) {
  const group=new T.Group()
  const rng=random(36093)
  function location(t, braid=0) {
    const k=.088+.876*t
    const a=t*TAU*7.15
    const twist=t*TAU*35
    const r=widthAt(k)*1.025+.095+Math.cos(a*2+.8)*.07+Math.cos(twist)*braid
    const y=startY+height*k+Math.sin(a*2+.9)*.115+Math.sin(twist)*braid
    return new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r)
  }
  const makeCurve=braid=>new T.CatmullRomCurve3(Array.from({length:420},(_,i)=>location(i/419,braid)))
  const curve=makeCurve(.034)
  const secondary=makeCurve(-.034)
  const gold=new T.MeshStandardMaterial({color:'#f3ad56',metalness:.64,roughness:.31,emissive:'#ffad48',emissiveIntensity:.79})
  const champagne=new T.MeshStandardMaterial({color:'#dbad72',metalness:.67,roughness:.34,emissive:'#ffd89e',emissiveIntensity:.40})
  const segments=lite?490:720
  group.add(curveLine(curve,.019,gold,segments,5),curveLine(secondary,.012,champagne,segments,5))
  const bulbs=[]
  const colors=['#ffc774','#ffdf9e','#fff0c6','#ff9295','#83ead7'].map(color)
  const count=lite?218:326
  for(let i=0;i<count;i++) {
    const progress=i/(count-1)
    const pos=(i%3===0?secondary:curve).getPointAt(progress)
    const accent=i%11===4 || i%11===8
    const glint=i%23===0
    const tint=colors[glint?2:accent?(i%2?3:4):i%3===0?1:0]
    bulbs.push({position:pos.toArray(),drift:[0,0,0],color:tint.clone().multiplyScalar(glint?1.78:1.39).toArray(),
      seed:rng(),size:glint?21:accent?11.6:8.1+rng()*3.8,kind:glint?.85:accent?.10:0})
  }
  const points=makePoints(bulbs,true)
  group.add(points)
  return { group, points }
}

function star() {
  const group=new T.Group()
  group.position.y=startY+height+.57
  const geom=new T.BufferGeometry()
  const vertices=[], colors=[]
  const rim=color('#ffb453').multiplyScalar(1.52), highlight=color('#fff0bf').multiplyScalar(2.8)
  const center=[0,0,.29], back=[0,0,-.29]
  const tips=Array.from({length:10},(_,i)=>{
    const a=Math.PI/2+i*TAU/10, r=i%2?.425:.985
    return [Math.cos(a)*r,Math.sin(a)*r,0]
  })
  for(let i=0;i<10;i++) {
    const a=tips[i], b=tips[(i+1)%10]
    vertices.push(...center,...a,...b,...back,...b,...a)
    const face=i%2?rim:highlight
    colors.push(...face.toArray(),...highlight.toArray(),...rim.toArray(),
      ...face.toArray(),...rim.toArray(),...highlight.toArray())
  }
  geom.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geom.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geom.computeVertexNormals()
  const material=new T.MeshStandardMaterial({color:'#ffd48c',vertexColors:true,emissive:'#ff9d47',emissiveIntensity:.87,
    metalness:.45,roughness:.24,side:T.DoubleSide})
  const mesh=new T.Mesh(geom,material)
  const glow=makePoints([{position:[0,0,.05],drift:[0,0,0],color:color('#ffc77d').multiplyScalar(.86).toArray(),seed:.4,size:104,kind:.74}])
  const lamp=new T.PointLight('#ffc179',13,12,2)
  group.add(mesh,glow,lamp)
  return { group,mesh,glow,lamp }
}

function seedInstances(geometry, material, capacity) {
  const mesh=new T.InstancedMesh(geometry,material,capacity)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  return mesh
}

function place(mesh, i, x,y,z,sx,sy,sz, ax=0,ay=0,az=0) {
  dummy.position.set(x,y,z)
  dummy.rotation.set(ax,ay,az)
  dummy.scale.set(sx,sy,sz)
  dummy.updateMatrix()
  mesh.setMatrixAt(i,dummy.matrix)
}

function ornamentMotion(home, rng, lift) {
  const target=burstTarget(rng)
  target.y=Math.max(startY+.3,target.y)
  const axis=new T.Vector3(rng()-.5,rng()-.5,rng()-.5).normalize()
  return {home,target,axis,spin:(.55+rng()*1.9)*(rng()<.5?-1:1),lift}
}

function animateOrnaments(parts, motion) {
  const matrices=parts.map(([mesh,stride=1])=>({mesh,stride,home:mesh.instanceMatrix.array.slice()}))
  const transform=new T.Matrix4(), component=new T.Matrix4()
  const position=new T.Vector3(), translatedOrigin=new T.Vector3(), rotation=new T.Quaternion()
  let lastSpread=0, lastWidth=1, lastCount=0
  return (count,spread,width)=>{
    if(spread===lastSpread && width===lastWidth && count===lastCount)return
    if(spread===0) {
      if(lastSpread!==0)for(const {mesh,home} of matrices) {
        mesh.instanceMatrix.array.set(home)
        mesh.instanceMatrix.needsUpdate=true
      }
    } else {
      const rise=Math.sin(spread*Math.PI)
      for(let i=0;i<count;i++) {
        const {home,target,axis,spin,lift}=motion[i]
        position.set(
          T.MathUtils.lerp(home.x,target.x*width,spread),
          T.MathUtils.lerp(home.y,target.y,spread)+rise*lift,
          T.MathUtils.lerp(home.z,target.z*width,spread),
        )
        rotation.setFromAxisAngle(axis,spin*spread)
        translatedOrigin.copy(home).applyQuaternion(rotation)
        transform.makeRotationFromQuaternion(rotation).setPosition(position.sub(translatedOrigin))
        for(const {mesh,stride,home:rest} of matrices) {
          for(let part=0;part<stride;part++) {
            const instance=i*stride+part
            component.fromArray(rest,instance*16).premultiply(transform)
            mesh.setMatrixAt(instance,component)
          }
        }
      }
      for(const {mesh} of matrices)mesh.instanceMatrix.needsUpdate=true
    }
    lastSpread=spread
    lastWidth=width
    lastCount=count
  }
}

function createSheepGeometry() {
  const bodyGeo = new T.SphereGeometry(1, 12, 10)
  bodyGeo.scale(1, 0.75, 0.85)
  
  const headGeo = new T.SphereGeometry(0.42, 10, 8)
  headGeo.translate(0, 0.35, 0.72)
  
  const earGeo = new T.SphereGeometry(0.14, 6, 4)
  earGeo.scale(1, 0.6, 0.4)
  
  const legGeo = new T.CylinderGeometry(0.1, 0.08, 0.5, 6)
  
  const fluffGeo = new T.SphereGeometry(0.22, 6, 5)
  
  return { bodyGeo, headGeo, earGeo, legGeo, fluffGeo }
}

const sheepWoolColors = [
  '#fffaf2', '#f3eee4', '#ffe0ea', '#d7f4ff',
  '#eadcff', '#d9ffe4', '#ffe7c4', '#f7d6e8',
  '#e7f0ff', '#fdecc8', '#e5fff6', '#f8e4ff'
]

const sheepFaceColors = [
  '#2d2d2d', '#3d3d3d', '#4a4a4a',
  '#5a4a3a', '#6b5b4b', '#8b7b6b'
]

const accessoryColors = [
  '#ff6b6b', '#4ecdc4', '#ffe66d', '#ff9ff3',
  '#54a0ff', '#5f27cd', '#00d2d3', '#ff9f43',
  '#10ac84', '#ee5a24'
]

function decorations(lite) {
  const rng=random(69917)
  const burstRng=random(86147)
  const sheepGroup=new T.Group(), baubles=new T.Group()
  
  const ballMaterial=new T.MeshPhysicalMaterial({metalness:.74,roughness:.22,clearcoat:.8,clearcoatRoughness:.13,envMapIntensity:1.25})
  const metal=new T.MeshStandardMaterial({color:'#f7bb64',metalness:.79,roughness:.29,envMapIntensity:1.22})
  
  const woolMaterial=new T.MeshStandardMaterial({roughness:.85,metalness:.05,envMapIntensity:.7})
  const faceMaterial=new T.MeshStandardMaterial({roughness:.6,metalness:.1,envMapIntensity:.5})
  const accessoryMaterial=new T.MeshStandardMaterial({roughness:.4,metalness:.3,envMapIntensity:1.0})
  
  const caps=seedInstances(new T.CylinderGeometry(.49,.55,.38,9),metal,600)
  const balls=seedInstances(new T.SphereGeometry(1,lite?9:14,lite?7:10),ballMaterial,600)
  const bands=seedInstances(new T.TorusGeometry(1.005,.026,5,14),metal,600)
  
  const sheepBodies=seedInstances(new T.SphereGeometry(1,lite?8:12,lite?6:10),woolMaterial,600)
  const sheepHeads=seedInstances(new T.SphereGeometry(0.42,lite?6:10,lite?5:8),faceMaterial,600)
  const sheepEarsL=seedInstances(new T.SphereGeometry(0.14,6,4),faceMaterial,1200)
  const sheepEarsR=seedInstances(new T.SphereGeometry(0.14,6,4),faceMaterial,1200)
  const sheepLegsFL=seedInstances(new T.CylinderGeometry(0.09,0.07,0.45,6),faceMaterial,600)
  const sheepLegsFR=seedInstances(new T.CylinderGeometry(0.09,0.07,0.45,6),faceMaterial,600)
  const sheepLegsBL=seedInstances(new T.CylinderGeometry(0.09,0.07,0.45,6),faceMaterial,600)
  const sheepLegsBR=seedInstances(new T.CylinderGeometry(0.09,0.07,0.45,6),faceMaterial,600)
  const sheepFluff=seedInstances(new T.SphereGeometry(0.18,6,5),woolMaterial,3600)
  const sheepAccessories=seedInstances(new T.TorusGeometry(0.28,0.06,8,16),accessoryMaterial,600)
  const sheepHats=seedInstances(new T.ConeGeometry(0.22,0.4,8),accessoryMaterial,600)
  const sheepBows=seedInstances(new T.SphereGeometry(0.12,6,4),accessoryMaterial,1200)
  const eyeMaterial=new T.MeshStandardMaterial({color:'#1c140f',roughness:.35,metalness:.05})
  const noseMaterial=new T.MeshStandardMaterial({color:'#e7a0a4',roughness:.45,metalness:.04,emissive:'#5a3032',emissiveIntensity:.15})
  const sheepEyes=seedInstances(new T.SphereGeometry(0.09,7,6),eyeMaterial,1200)
  const sheepNoses=seedInstances(new T.SphereGeometry(0.07,7,6),noseMaterial,600)
  
  const ballRows=[], sheepRows=[], ballMotion=[], sheepMotion=[]
  
  for(let i=0;i<600;i++) {
    const k=.112+Math.pow(rng(),1.14)*.79, a=rng()*TAU
    const r=widthAt(k)*(.86+rng()*.16), s=(i<30?.17:.08)+Math.pow(rng(),1.7)*(i<30?.20:.16)
    const [x,y,z]=[Math.cos(a)*r,startY+height*k,Math.sin(a)*r]
    place(balls,i,x,y,z,s,s*(.92+rng()*.15),s)
    place(caps,i,x,y+s*.97,z,s,s,s)
    place(bands,i,x,y,z,s,s,s,Math.PI*.5,0,rng()*.25)
    ballRows.push(rng())
    ballMotion.push(ornamentMotion(new T.Vector3(x,y,z),burstRng,.53))
    
    const onTree=i%3!==2
    let sx,sy,sz,size,rot,isSitting
    if(onTree){
      const tk=.18+Math.pow(rng(),1.05)*.68
      const ta=rng()*TAU
      const tr=widthAt(tk)*(.82+rng()*.16)
      size=.2+Math.pow(rng(),1.2)*.18
      sx=Math.cos(ta)*tr
      sz=Math.sin(ta)*tr
      sy=startY+height*tk
      rot=ta+Math.PI
      isSitting=true
    }else{
      const crowd=i%10
      const angle=crowd*TAU/10+(rng()-.5)*.38
      const dist=3.05+Math.pow(rng(),.65)*(2.7+(crowd%3)*.45)
      sx=Math.cos(angle)*dist
      sz=Math.sin(angle)*dist
      size=.42+rng()*.38
      rot=angle+Math.PI+(rng()-.5)*.8
      isSitting=rng()<.4
      sy=0
    }
    const bodySquash=.78+rng()*.14
    const headTilt=(rng()-.5)*.28
    const bodyY=onTree?sy:(startY-.32)+size*(isSitting?.62:1.05)
    if(!onTree) sy=bodyY
    
    place(sheepBodies,i,sx,bodyY,sz,size,size*bodySquash,size*0.85,0,rot,0)
    
    const headX = sx + Math.sin(rot)*size*1.05
    const headZ = sz + Math.cos(rot)*size*1.05
    const headY = bodyY + size*0.42
    place(sheepHeads,i,headX,headY,headZ,size*1.45,size*1.25,size*1.35,headTilt,rot,0)
    
    const earSpread = 0.62 * size
    const earHeight = 0.22 * size
    place(sheepEarsL,i,headX-Math.cos(rot)*earSpread,headY+earHeight,headZ+Math.sin(rot)*earSpread,size*2.5,size*1.15,size*.7,0,rot,.55)
    place(sheepEarsR,i,headX+Math.cos(rot)*earSpread,headY+earHeight,headZ-Math.sin(rot)*earSpread,size*2.5,size*1.15,size*.7,0,rot,-.55)
    
    const legScaleY=size*(isSitting?.55:1.25)
    const legWorld=0.45*legScaleY
    const legY=bodyY-size*bodySquash*.42-legWorld*(isSitting?.2:.42)
    const legSpreadX=size*.38
    const legSpreadZ=size*.32
    const fx=Math.sin(rot), fz=Math.cos(rot)
    const rx=Math.cos(rot), rz=-Math.sin(rot)
    place(sheepEyes,i*2,headX+fx*size*.5+rx*size*.24,headY+size*.1,headZ+fz*size*.5+rz*size*.24,size*2.1,size*2.4,size*1.5)
    place(sheepEyes,i*2+1,headX+fx*size*.5-rx*size*.24,headY+size*.1,headZ+fz*size*.5-rz*size*.24,size*2.1,size*2.4,size*1.5)
    place(sheepNoses,i,headX+fx*size*.62,headY-size*.02,headZ+fz*size*.62,size*1.35,size*1.05,size*1.15)
    
    if (!isSitting) {
      place(sheepLegsFL,i,sx+Math.sin(rot+0.35)*legSpreadX,legY,sz+Math.cos(rot+0.35)*legSpreadZ,size*.22,legScaleY,size*.22,0,rot,0)
      place(sheepLegsFR,i,sx+Math.sin(rot-0.35)*legSpreadX,legY,sz+Math.cos(rot-0.35)*legSpreadZ,size*.22,legScaleY,size*.22,0,rot,0)
      place(sheepLegsBL,i,sx-Math.sin(rot+0.4)*legSpreadX,legY,sz-Math.cos(rot+0.4)*legSpreadZ,size*.22,legScaleY,size*.22,0,rot,0)
      place(sheepLegsBR,i,sx-Math.sin(rot-0.4)*legSpreadX,legY,sz-Math.cos(rot-0.4)*legSpreadZ,size*.22,legScaleY,size*.22,0,rot,0)
    } else {
      place(sheepLegsFL,i,sx+fx*size*.2+rx*size*.22,legY+size*.05,sz+fz*size*.2+rz*size*.22,size*.2,legScaleY,size*.34,.9,rot,0)
      place(sheepLegsFR,i,sx+fx*size*.2-rx*size*.22,legY+size*.05,sz+fz*size*.2-rz*size*.22,size*.2,legScaleY,size*.34,.9,rot,0)
      place(sheepLegsBL,i,sx-fx*size*.28+rx*size*.16,legY,sz-fz*size*.28+rz*size*.16,size*.2,legScaleY*.8,size*.3,1.15,rot,0)
      place(sheepLegsBR,i,sx-fx*size*.28-rx*size*.16,legY,sz-fz*size*.28-rz*size*.16,size*.2,legScaleY*.8,size*.3,1.15,rot,0)
    }
    
    for(let f=0;f<6;f++) {
      const fluffAngle = f*TAU/6 + rng()*0.5
      const fluffR = size * (0.85 + rng()*0.2)
      const fluffY = bodyY + (rng()-0.4)*size*bodySquash*0.6
      place(sheepFluff,i*6+f,
        sx + Math.cos(fluffAngle)*fluffR*0.7,
        fluffY,
        sz + Math.sin(fluffAngle)*fluffR*0.7,
        size*0.8,size*0.7,size*0.7,
        rng()*0.3,rng()*TAU,rng()*0.3)
    }
    
    const hasScarf = rng() > 0.5
    const hasHat = rng() > 0.6
    const hasBow = rng() > 0.7
    
    if (hasScarf) {
      place(sheepAccessories,i,
        sx + Math.sin(rot)*size*0.5,
        bodyY + size*0.25,
        sz + Math.cos(rot)*size*0.5,
        size,size*0.5,size,Math.PI*0.5,rot,0)
    } else {
      place(sheepAccessories,i,0,-1000,0,0.001,0.001,0.001)
    }
    
    if (hasHat) {
      place(sheepHats,i,headX,headY+size*0.45,headZ,size,size,size,0,rot,0)
    } else {
      place(sheepHats,i,0,-1000,0,0.001,0.001,0.001)
    }
    
    if (hasBow) {
      place(sheepBows,i*2,headX-Math.cos(rot)*size*0.3,headY+size*0.15,headZ+Math.sin(rot)*size*0.3,size*1.2,size*0.6,size*0.8)
      place(sheepBows,i*2+1,headX-Math.cos(rot)*size*0.3,headY+size*0.15,headZ+Math.sin(rot)*size*0.3,size*0.5,size*0.5,size*0.5)
    } else {
      place(sheepBows,i*2,0,-1000,0,0.001,0.001,0.001)
      place(sheepBows,i*2+1,0,-1000,0,0.001,0.001,0.001)
    }
    
    sheepRows.push({rng:rng(),woolColor:sheepWoolColors[Math.floor(rng()*sheepWoolColors.length)],
      faceColor:sheepFaceColors[Math.floor(rng()*sheepFaceColors.length)],
      accessoryColor:accessoryColors[Math.floor(rng()*accessoryColors.length)]})
    sheepMotion.push(ornamentMotion(new T.Vector3(sx,sy,sz),burstRng,1.8))
  }
  
  sheepGroup.add(sheepBodies,sheepHeads,sheepEarsL,sheepEarsR,
    sheepLegsFL,sheepLegsFR,sheepLegsBL,sheepLegsBR,
    sheepFluff,sheepAccessories,sheepHats,sheepBows,sheepEyes,sheepNoses)
  baubles.add(balls,caps,bands)
  
  const animateBalls=animateOrnaments([[balls],[caps],[bands]],ballMotion)
  const animateSheep=animateOrnaments([
    [sheepBodies],[sheepHeads],[sheepEarsL],[sheepEarsR],
    [sheepLegsFL],[sheepLegsFR],[sheepLegsBL],[sheepLegsBR],
    [sheepFluff,6],[sheepAccessories],[sheepHats],[sheepBows,2],[sheepEyes,2],[sheepNoses]
  ],sheepMotion)
  
  function update(config) {
    const gold=color(config.bellColor), cranberry=color('#a22642'), ivory=color('#edf0d7'), glass=color('#387e84')
    for(let i=0;i<config.bells;i++){
      const k=ballRows[i]
      balls.setColorAt(i,k<.42?gold:k<.68?cranberry:k<.84?ivory:glass)
    }
    
    for(let i=0;i<config.sheep;i++){
      const sr = sheepRows[i]
      const woolC = color(sr.woolColor)
      const faceC = color(sr.faceColor)
      const accC = color(sr.accessoryColor)
      
      sheepBodies.setColorAt(i,woolC)
      sheepHeads.setColorAt(i,faceC)
      sheepEarsL.setColorAt(i,faceC)
      sheepEarsR.setColorAt(i,faceC)
      sheepLegsFL.setColorAt(i,faceC)
      sheepLegsFR.setColorAt(i,faceC)
      sheepLegsBL.setColorAt(i,faceC)
      sheepLegsBR.setColorAt(i,faceC)
      
      for(let f=0;f<6;f++) {
        sheepFluff.setColorAt(i*6+f,woolC)
      }
      
      sheepAccessories.setColorAt(i,accC)
      sheepHats.setColorAt(i,accC)
      sheepBows.setColorAt(i*2,accC)
      sheepBows.setColorAt(i*2+1,accC)
    }
    
    balls.count=caps.count=config.bells
    bands.count=config.bells
    sheepBodies.count=sheepHeads.count=config.sheep
    sheepEarsL.count=sheepEarsR.count=config.sheep
    sheepLegsFL.count=sheepLegsFR.count=sheepLegsBL.count=sheepLegsBR.count=config.sheep
    sheepFluff.count=config.sheep*6
    sheepAccessories.count=sheepHats.count=config.sheep
    sheepBows.count=config.sheep*2
    sheepEyes.count=config.sheep*2
    sheepNoses.count=config.sheep
    
    for(const mesh of [balls,sheepBodies,sheepHeads,sheepEarsL,sheepEarsR,
      sheepLegsFL,sheepLegsFR,sheepLegsBL,sheepLegsBR,
      sheepFluff,sheepAccessories,sheepHats,sheepBows]) {
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    }
  }
  
  return { 
    sheep: sheepGroup, 
    baubles, 
    update, 
    frame(spread,width) {
      animateBalls(balls.count,spread,width)
      animateSheep(sheepBodies.count,spread,width)
    } 
  }
}

export function makeTree(lite, config) {
  const tree=new T.Group(), body=new T.Group()
  const branch=needleGeometry(lite)
  const needleMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,side:T.DoubleSide,envMapIntensity:.72})
  const wood=new T.MeshStandardMaterial({color:'#433327',roughness:.93})
  const branchWood=wood.clone()
  const dissolve={value:0}
  dissolveDuringBurst(needleMaterial,dissolve)
  dissolveDuringBurst(branchWood,dissolve)
  const foliage=new T.Group()
  foliage.add(new T.Mesh(branch.branches,branchWood),new T.Mesh(branch.needles,needleMaterial))
  const trunk=new T.Mesh(new T.CylinderGeometry(.13,.28,2.55,9),wood)
  trunk.position.y=startY+.68
  body.add(trunk,foliage)
  const bulbs=garland(lite), topper=star(), jewelry=decorations(lite)
  body.add(bulbs.group,topper.group,jewelry.baubles,jewelry.sheep)
  tree.add(body)
  let particles, previous
  function update(settings) {
    if(!previous || ['particles','primary','accent'].some(key=>previous[key]!==settings[key])) {
      if(particles) {tree.remove(particles);particles.geometry.dispose();particles.material.dispose()}
      particles=makePoints(particleRows(settings.particles,settings))
      tree.add(particles)
    }
    if(!previous || ['sheep','bells','bellColor'].some(key=>previous[key]!==settings[key])) jewelry.update(settings)
    previous={...settings}
  }
  update(config)
  return {
    root:tree, update,
    frame({time,dt,spread,burstWidth,floating,audio,pixels,reduce}) {
      if(!reduce && floating<.05) tree.rotation.y+=dt*.12
      body.visible=floating<.98
      const size=Math.max(.001,1-floating)
      body.scale.setScalar(size)
      body.position.y=(1-size)*-.45
      dissolve.value=T.MathUtils.smoothstep(spread,.04,.61)
      foliage.visible=dissolve.value<1
      const crownWidth=1+.21*dissolve.value
      foliage.scale.set(crownWidth,1,crownWidth)
      if(body.visible)jewelry.frame(spread,burstWidth)
      topper.mesh.rotation.y=reduce?.07:Math.sin(time*.54)*.7
      topper.mesh.rotation.z=reduce?.04:Math.sin(time*.61)*.085
      topper.group.scale.setScalar(1+audio*.19)
      topper.lamp.intensity=3+audio*12
      for(const points of [particles,bulbs.points,topper.glow]) {
        const u=points.material.uniforms
        u.time.value=time;u.pixels.value=pixels;u.audio.value=audio
      }
      const u=particles.material.uniforms
      u.spread.value=spread;u.floating.value=floating;u.burstWidth.value=burstWidth
    },
  }
}

export { startY }
