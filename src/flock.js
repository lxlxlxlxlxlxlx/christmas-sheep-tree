import * as T from 'three'
import { makeLambs } from './lamb'
import { random } from './random'

const turn = 2 * Math.PI
const floor = -5.82
const ground = [
  // The five front-row lambs have their own staging, even when the flock is small.
  [0, 5.92, 2.95, 0], [-2.87, 5.26, 2.42, 3], [2.88, 5.21, 2.48, 1],
  [-5.46, 3.21, 2.32, 2], [5.45, 3.32, 2.32, 4],
  [-5.72, -1.82, 1.44, 1], [5.69, -1.84, 1.51, 5],
  [-4.83, -3.45, 2.24, 3], [-2.4, -5.3, 2.65, 4], [.28,-6,2.48,1],
  [2.96,-5.45,2.34,0], [5.11,-3.1,2.1,2],
]
const perches = [
  // Height, angle from the front, costume
  [.79,-.47,1], [.66,.68,4], [.53,-.85,2], [.42,.18,3],
  [.32,.82,0], [.23,-.52,5], [.62,-2.26,0], [.76,2.55,3], [.47,2,1],
  [.31,-2.31,4], [.52,3.14,2], [.19,2.81,5], [.2,-1.63,3], [.31,1.87,2],
]

function shadowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 96
  const c = canvas.getContext('2d')
  const gradient = c.createRadialGradient(48,48,0,48,48,48)
  gradient.addColorStop(0, 'rgba(15,15,29,.92)')
  gradient.addColorStop(.44, 'rgba(16,18,49,.75)')
  gradient.addColorStop(1, 'rgba(18,25,49,0)')
  c.fillStyle = gradient
  c.fillRect(0,0,96,96)
  return new T.CanvasTexture(canvas)
}

export function makeFlock(lite) {
  const root = new T.Group()
  const rand = random(4173)
  const members = []
  const models=makeLambs(lite)
  const shadowMap = shadowTexture()
  const base = new T.PlaneGeometry()
  const local = new T.Vector3(), anchor = new T.Vector3(), projection = new T.Vector3()
  const direction = new T.Vector3(), anchorHeart = new T.Vector3()
  let focus = null, caught = null, count = 0

  let action='auto'
  const airborne=['jump','skate','run','dance','wave']
  const moves=['run','skate','wave','jump','dance','salute','wave','dance','run','skate','wave','jump']

  function add(i) {
    const home = new T.Vector3()
    const resting = ground[i]
    let size, style
    if (resting) {
      const [x,z,s,id] = resting
      size=s; style=id
      home.set(x, floor+s*.68, z)
    } else {
      const j=i-ground.length
      const [t,a,id] = perches[j] ?? [.13+rand()*.71,j*2.39996,i%6]
      const r=5.15*(1-t)**.82 + .63
      size=(perches[j]?1.45:.85)*(.92+rand()*.14)
      style=id
      home.set(Math.sin(a)*r, -5.5+13.1*t, Math.cos(a)*r)
    }
    const model=models.make(style)
    const {actor}=model
    const yaw=Math.atan2(home.x,home.z)
    const facing=resting && i<5 ? [.59,.27,-.38,.31,-.26][i] : yaw*.78
    actor.position.copy(home)
    const shadow = resting && new T.Mesh(base,new T.MeshBasicMaterial({
      map:shadowMap,transparent:true,depthWrite:false,toneMapped:false,
    }))
    if (shadow) {
      shadow.rotation.x=-Math.PI/2
      shadow.position.set(home.x, floor+.044, home.z)
      shadow.scale.set(size*1.6, size*1.20, 1)
      shadow.renderOrder=-2
      root.add(shadow)
    }
    root.add(actor)
    members.push({...model,facing,shadow,home,size,style,phase:rand()*turn,hop:1,hover:0,grab:0})
  }

  function update({sheep:n,outfit,action:motion}) {
    action=motion
    count=n
    while(members.length<n) add(members.length)
    members.forEach(({actor,shadow,dress,style},i) => {
      dress(outfit<0?style:outfit)
      actor.visible=i<n
      if(shadow) shadow.visible=i<n
    })
    focus=caught=null
  }

  function pick(camera, x, y, reach=1) {
    let best=null, distance=Infinity
    root.updateWorldMatrix(true,false)
    for (let i=0;i<count;i++) {
      const m=members[i]
      if(!m.actor.visible) continue
      local.copy(m.actor.position).applyMatrix4(root.matrixWorld)
      local.y+=m.actor.scale.y*.13
      projection.copy(local).project(camera)
      const depth = -local.applyMatrix4(camera.matrixWorldInverse).z
      if(depth<=0 || projection.z>1) continue
      const r = m.actor.scale.y*camera.projectionMatrix.elements[5]*.64/depth
      const d = Math.hypot((projection.x-x)*camera.aspect, projection.y-y)
      if(d<r*reach && depth<distance) {
        best=m; distance=depth
      }
    }
    return best
  }

  function tap(camera,x,y) {
    const m=pick(camera,x,y)
    if(m) m.hop=0
    return !!m
  }

  function frame({time,dt,camera,input,heart,spread,burstWidth,reduce,audio}) {
    const pinch=input.hand && input.pinch
    focus=input.active ? pick(camera,input.x,input.y,pinch?1.65:1) : null
    if(pinch && !caught) caught=focus
    if(!pinch && caught) { caught.hop=0; caught=null }
    if(caught) {
      // Unproject through the actual view offset, so a pinched lamb stays under the fingers.
      direction.set(input.x,input.y,.5).unproject(camera).sub(camera.position).normalize()
      anchor.copy(camera.position).addScaledVector(direction,camera.position.length()*.53)
      root.worldToLocal(anchor)
    }
    const eye=root.worldToLocal(local.copy(camera.position))
    for(let i=0;i<count;i++) {
      const m=members[i], {home,actor,size,shadow,phase}=m
      m.hop=Math.min(1,m.hop+dt*1.3)
      m.hover=T.MathUtils.damp(m.hover,m===focus?1:0,10,dt)
      m.grab=T.MathUtils.damp(m.grab,caught===m?1:0,17,dt)
      if(caught===m) (m.anchor??=new T.Vector3()).copy(anchor)
      const jump=Math.sin(m.hop*Math.PI)*(reduce?.12:1)
      const ring=Math.min(2,Math.floor(i/12))
      const seats=ring===2?Math.max(8,count-24):12
      const angle=(i-ring*12)*turn/seats+ring*.29+time*(ring===1?-.17:.22)
      const radius=(ring===0?8.35:ring===1?5.06:2.53)*burstWidth
      const drift=reduce ? 0 : Math.sin(time*1.6+phase)
      const scale=size*(1+.12*m.hover+.06*jump+.032*audio)*(1-.14*spread-.23*heart)*(i<8?1:Math.max(.001,1-heart*1.11))
      const auto=shadow?moves[i]:i%3===0?'sit':moves[i%moves.length]
      const airbornePose=spread>.68 && action==='auto'?airborne[i%airborne.length]:null
      const rest=action==='auto'?auto:action
      const pose=m.grab>.32 || jump>.45?'jump':m.hover>.54?'wave':airbornePose??rest
      const beat=time+(action==='auto' && i!==0?phase:0)
      if(!m.ready || !reduce || m.poseName!==pose){
        m.drop=m.pose(pose,beat,!m.ready || reduce?1:1-Math.exp(-dt*12))
        m.poseName=pose
        m.ready=true
      }
      const rhythm=Math.sin(beat*3.8)
      const lift=pose==='jump'?.31+.17*rhythm:pose==='run'?.12+.066*Math.cos(beat*5.6):0
      const standing=shadow?floor+scale*(m.drop+lift+.025):home.y
      actor.position.set(
        T.MathUtils.lerp(home.x,Math.cos(angle)*radius*1.48,spread),
        T.MathUtils.lerp(standing,1.25+Math.sin(angle)*(ring===0?6.38:ring===1?4.06:2.03),spread)
          + jump*size*.69 + drift*(shadow?.014:.064)+m.hover*.12,
        T.MathUtils.lerp(home.z,Math.cos(phase)*3+2,spread),
      )
      actor.visible=heart<.9 || i<8
      if(heart>.001 && i<8) {
        actor.position.lerp(anchorHeart.set(
          (i-3.5)*2.14*burstWidth,
          -5.27+Math.abs(i-3.5)*.34+drift*.14,
          Math.cos(i*2.39996)*.78+1
        ),heart)
      }
      const blink=(time+phase*2)%5.45
      m.eyes.scale.y=reduce?1:Math.max(.09,Math.min(1,Math.abs(blink-.1)*12))
      if(m.grab>.001) actor.position.lerp(m.anchor,m.grab)
      actor.scale.set(scale,scale*(1+.014*drift+.045*jump),scale)
      const look=Math.atan2(eye.x-actor.position.x,eye.z-actor.position.z)
      const delta=Math.atan2(Math.sin(look-m.facing),Math.cos(look-m.facing))
      const follow=Math.max(spread,m.grab,m.hover*.76)
      actor.rotation.y=m.facing+delta*follow
      const lean=pose==='run'?.16:pose==='skate'?-.13:pose==='dance'?.19*rhythm:pose==='wave'?-.08:0
      actor.rotation.z=lean+drift*(.024+.095*m.hover+.25*spread)+.18*Math.sin(m.hop*turn)
      m.head.rotation.y=delta*(1-follow)*.64+.085*drift
      m.head.rotation.x=-.13+.055*Math.sin(time*1.7+phase)-jump*.15
      m.head.rotation.z=.085*Math.cos(time+phase)+m.hover*.13
      if(shadow) shadow.material.opacity=(1-spread)*(1-m.grab)*(1-.56*jump)*(1-lift*.92)
    }
    return !!(caught || focus)
  }
  return {
    root,frame,tap,update,
    dispose() {
      models.dispose()
      shadowMap.dispose()
      for(const {shadow} of members)shadow?.material.dispose()
      base.dispose()
      root.clear()
    },
  }
}
