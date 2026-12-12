import * as T from 'three'

// Absolute joint angles in the local plane. Zero points down, positive opens
// outwards on each side. The last two angles bring the limb towards the camera.
function poseAngles(pose,arm,side,t) {
  const right=side>0, beat=Math.sin(t*3.8), bounce=Math.cos(t*3.8)
  const stride=Math.sin(t*5.6)*side
  if(arm) {
    switch(pose) {
      case 'run': return right ? [72+stride*25,134+stride*27,12,23] : [85-stride*26,-9-stride*23,-2,8]
      case 'wave': return right ? [85+beat*8,166+bounce*26,9,15] : [47,-19,-6,21]
      case 'dance': return [80+side*beat*47,125+side*beat*69,15,22]
      case 'jump': return [106+beat*10,137+bounce*11,5,8]
      case 'skate': return [88+side*beat*22,87+side*bounce*28,-10,15]
      case 'salute': return right ? [87,207+beat*6,34,12] : [53,-25,-6,15]
      case 'sit': return [32+beat*8,6,14,35]
      default: return [19,12,0,14]
    }
  }
  switch(pose) {
    case 'run': return right ? [100+stride*23,8+stride*44,17,-12] : [20-stride*22,51-stride*27,-8,-16]
    case 'dance': return [25-side*beat*18,6+side*beat*19,10+side*beat*8,-9]
    case 'jump': return [60+side*bounce*12,92+beat*16,9,-24]
    case 'skate': return right ? [65+beat*11,97+bounce*16,-14,-24] : [-9+beat*12,9+beat*6,12,-12]
    case 'salute': return [12,11,6,-7]
    case 'sit': return [24,7,70,14+side*beat*22]
    default: return [6,7,4,-5]
  }
}

const rad=Math.PI/180
const axes=[-1,1,-1,1]
const axisX=new T.Vector3(), axisY=new T.Vector3(), tangent=new T.Vector3()
const forward=new T.Vector3(0,0,1), center=new T.Vector3(), normal=new T.Vector3()
const dir=new T.Vector3(), base=new T.Vector3(), palm=new T.Vector3()
const start=new T.Vector3(), joint=new T.Vector3(), end=new T.Vector3()
function segment(target,from,side,a,b,length) {
  const d=length*Math.cos(b)
  target.set(side*d*Math.sin(a),-d*Math.cos(a),length*Math.sin(b)).add(from)
}

// Sweep rounded clay limbs through shoulder/elbow/hoof and hip/knee/hoof.
// Each puppet owns one dynamic buffer for all four limbs, including the thumbs.
export function makeLimbs(lite,material) {
  const sides=lite?7:10, segments=lite?14:20
  const points=(segments+1)*sides
  const geometry=new T.BufferGeometry(), indices=[]
  const position=new T.BufferAttribute(new Float32Array(6*points*3),3).setUsage(T.DynamicDrawUsage)
  const normals=position.clone()
  const angles=Array.from({length:sides},(_,i)=>[Math.cos(i*2*Math.PI/sides),Math.sin(i*2*Math.PI/sides)])
  const rotations=Array.from({length:4},()=>new Float32Array(4))
  for(let i=0;i<6;i++) for(let j=0;j<segments;j++) for(let k=0;k<sides;k++){
    const index=i*points+j*sides
    const a=index+k,b=index+(k+1)%sides
    indices.push(a,b,a+sides,b,b+sides,a+sides)
  }
  geometry.setAttribute('position',position)
  geometry.setAttribute('normal',normals)
  geometry.setIndex(indices)
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false

  function slice(index,radius,slope) {
    axisX.crossVectors(tangent,forward).normalize()
    axisY.crossVectors(tangent,axisX)
    for(let i=0;i<sides;i++) {
      const [x,y]=angles[i]
      normal.copy(axisX).multiplyScalar(x).addScaledVector(axisY,y)
      position.setXYZ(index+i,center.x+normal.x*radius,center.y+normal.y*radius,center.z+normal.z*radius)
      normal.addScaledVector(tangent,slope).normalize()
      normals.setXYZ(index+i,normal.x,normal.y,normal.z)
    }
  }
  function sweep(limb,arm,side) {
    for(let i=0;i<=segments;i++) {
      const t=i/segments
      // Smooth the bend only near the joint to keep the forearm well defined.
      const u=T.MathUtils.smoothstep(t,.23,.71)
      const b=t<=.23?0:t>=.71?2*t-.94:.96*((t-.23)/.48)**3*(1-(t-.23)/.96)
      const a=1-2*t+b
      center.copy(start).multiplyScalar(a).addScaledVector(joint,1-a-b).addScaledVector(end,b)
      tangent.subVectors(joint,start).multiplyScalar(1-u).addScaledVector(end,u).addScaledVector(joint,-u).normalize()
      const flare=T.MathUtils.smoothstep(t,.72,.93)
      const width=(arm?.047:.049)+flare*(arm?.026:.041)
      const cap=i===segments
      slice(limb*points+i*sides,cap?.001:i===segments-1?width*.88:width,cap?1e3:i===segments-1?.48:-flare*.37)
    }
    if(!arm)return
    // Short separate thumb on the inward side of each cloven hoof.
    palm.copy(tangent)
    dir.copy(axisX).multiplyScalar(side).addScaledVector(axisY,-.36).normalize()
    base.copy(end).addScaledVector(tangent,-.12)
    for(let i=0;i<=segments;i++) {
      const t=i/segments
      center.copy(base).addScaledVector(dir,.101*t).addScaledVector(palm,t*.084)
      tangent.copy(palm).lerp(dir,.55).normalize()
      slice((limb+4)*points+i*sides,.039*Math.sqrt(1-t**5),t**8*6)
    }
  }
  function pose(name,t,mix=1) {
    let drop=0
    for(let i=0;i<4;i++) {
      const arm=i<2, side=axes[i], angles=poseAngles(name,arm,side,t)
      const r=rotations[i]
      for(let k=0;k<4;k++)r[k]+=(angles[k]*rad-r[k])*mix
      start.set(side*(arm?.156:.099),arm?.26:-.193,arm?.014:-.002)
      segment(joint,start,side,r[0],r[2],arm?.259:.266)
      segment(end,joint,side,r[1],r[3],arm?.268:.285)
      sweep(i,arm,side)
      if(!arm)drop=Math.max(drop,-end.y)
    }
    position.needsUpdate=normals.needsUpdate=true
    return drop
  }
  return {mesh,pose}
}
