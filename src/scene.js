import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { makeSky } from './sky'
import { random } from './random'
import { makeTree, startY } from './tree'
import { makeGallery } from './gallery'

const TAU=Math.PI*2
const fit=(a,b,speed,dt)=>T.MathUtils.damp(a,b,speed,dt)

function ground() {
  const group=new T.Group()
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const ctx=canvas.getContext('2d')
  const gradient=ctx.createRadialGradient(128,128,10,128,128,128)
  gradient.addColorStop(0,'rgba(255,199,125,.76)')
  gradient.addColorStop(.22,'rgba(255,184,83,.59)')
  gradient.addColorStop(.49,'rgba(250,165,92,.38)')
  gradient.addColorStop(.73,'rgba(114,103,92,.1)')
  gradient.addColorStop(1,'rgba(20,20,20,0)')
  ctx.fillStyle=gradient
  ctx.fillRect(0,0,256,256)
  const rng=random(1818)
  for(let i=0;i<4300;i++){
    const a=rng()*TAU,r=Math.sqrt(rng())*124,s=.2+rng()*1.75
    ctx.fillStyle=i%5?'rgba(255,224,163,'+((1-r/124)*.29)+')':'rgba(10,25,46,'+((1-r/124)*.24)+')'
    ctx.fillRect(128+Math.cos(a)*r,128+Math.sin(a)*r,s,s*.83)
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const glow=new T.Mesh(new T.PlaneGeometry(21,19),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}))
  glow.rotation.x=-Math.PI/2
  glow.position.y=startY-.42
  glow.renderOrder=-4
  group.add(glow)
  return group
}

const snowVertex=`
  uniform float time; uniform float pixels;
  attribute float seed; attribute float size;
  varying float vAlpha;
  void main(){
    vec3 p=position;
    p.y=mod(p.y-time*(.36+seed*.77)+32.,28.)-10.;
    p.x+=sin(time*.5+seed*37.+p.y*.32)*(.38+seed*.5);
    p.z+=cos(time*.39+seed*41.)*.53;
    vec4 mv=modelViewMatrix*vec4(p,1.);
    vAlpha=smoothstep(3.,11.,-mv.z)*(.24+seed*.61)*smoothstep(-9.5,-6.,p.y);
    gl_PointSize=clamp(size*pixels*44./max(2.,-mv.z),1.,12.);
    gl_Position=projectionMatrix*mv;
  }
`
const snowFragment=`
  varying float vAlpha;
  void main(){
    float r=length(gl_PointCoord-.5);
    float a=(1.-smoothstep(.07,.48,r))*vAlpha;
    if(a<.018)discard;
    gl_FragColor=vec4(.63,.81,1.,a);
    #include <colorspace_fragment>
  }
`

function snowfall(lite) {
  const rng=random(4817), points=[], sizes=[], seeds=[]
  for(let i=0;i<(lite?640:1700);i++){
    const angle=rng()*TAU,r=Math.sqrt(rng())*30
    points.push(Math.cos(angle)*r,rng()*28,Math.sin(angle)*r)
    sizes.push(.85+Math.pow(rng(),4)*4.3)
    seeds.push(rng())
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,1))
  geo.setAttribute('size',new T.Float32BufferAttribute(sizes,1))
  const snow=new T.Points(geo,new T.ShaderMaterial({ uniforms:{time:{value:0},pixels:{value:1}},
    vertexShader:snowVertex,fragmentShader:snowFragment,transparent:true,depthWrite:false,toneMapped:false }))
  snow.frustumCulled=false
  return snow
}

export function createWorld(element, options) {
  const { lite, config, hand, audio, onStatus, onSpark, onTour, onRemaining }=options
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const renderer=new T.WebGLRenderer({alpha:false,antialias:true,powerPreference:'high-performance', preserveDrawingBuffer:false})
  renderer.autoClear=false
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.12
  renderer.domElement.setAttribute('role','img')
  renderer.domElement.setAttribute('aria-label','极光与星雪中的三维圣诞树与可爱小羊，拖动旋转，滚动缩放')
  element.append(renderer.domElement)
  const scene=new T.Scene()
  scene.fog=new T.Fog('#142b3b',37,72)
  const camera=new T.PerspectiveCamera(40,1,.3,150)

  const controls=new OrbitControls(camera,renderer.domElement)
  controls.enablePan=false
  controls.enableDamping=!reduce
  controls.dampingFactor=.085
  controls.minDistance=12
  controls.maxDistance=72
  controls.minPolarAngle=1.08
  controls.maxPolarAngle=Math.PI*.50
  controls.target.set(0,1.5,0)
  const sky=makeSky(lite)
  const tree=makeTree(lite,config)
  const gallery=makeGallery(reduce,renderer)
  tree.root.add(gallery.root)
  const snow=snowfall(lite)
  const field=ground()
  scene.add(tree.root,snow,field)
  scene.add(new T.HemisphereLight('#c0ddff','#8a6978',1.04))
  const cool=new T.DirectionalLight('#90c9ff',2.15)
  cool.position.set(-8,6,-6)
  const warm=new T.DirectionalLight('#ffdaa3',1.54)
  warm.position.set(6,5,9)
  const rim=new T.DirectionalLight('#93a7ff',.60)
  rim.position.set(-6,3,7)
  const lantern=new T.PointLight('#ffae57',30,13,1.65)
  lantern.position.set(-1,-2,3.4)
  scene.add(cool,warm,rim,lantern)
  const generator=new T.PMREMGenerator(renderer)
  const studio=new RoomEnvironment()
  const environment=generator.fromScene(studio,.032)
  scene.environment=environment.texture
  scene.environmentIntensity=.39
  studio.dispose()
  generator.dispose()
  const surface=renderer.domElement
  let mode='tree', frameId, prev=0, time=0, spread=0, floating=0, level=0
  let pixels=1, burstWidth=1, status='', disposed=false, pulse=0, gathering=false
  let heart=0, touring=false, tourTime=0, homeX=0, homeY=0, remaining=0
  let distance=0, previousX=null, zoomStart=null, lastGesture='', pointer=null
  const pointers=new Set()
  const mouse={x:0,y:0,active:false,pinch:false}
  const offset=new T.Vector3()

  function tour(value) {
    touring=value
    tourTime=0
    onTour(value)
    if(value){
      pulse=0
      gathering=false
    }else{
      controls.target.set(0,1.5,0)
      camera.setViewOffset(camera.view.fullWidth,camera.view.fullHeight,homeX,homeY,camera.view.width,camera.view.height)
    }
  }
  function interruptTour(){if(touring)reset()}
  controls.addEventListener('start',interruptTour)
  function reset() {
    if(touring)tour(false)
    controls.enableDamping=false
    controls.update()
    controls.enableDamping=!reduce
    camera.position.set(0,1.5+distance*.113,distance)
    camera.lookAt(controls.target)
    tree.root.rotation.y=0
    controls.update()
    pulse=0
    gathering=false
  }
  function burst() {
    interruptTour()
    pulse=1.15
  }
  function assemble() {
    reset()
    remaining=5
    onRemaining(remaining)
    pulse=0
    gathering=true
    spread=0
  }
  function coordinates(event) {
    const rect=surface.getBoundingClientRect()
    mouse.x=(event.clientX-rect.left)/rect.width*2-1
    mouse.y=1-(event.clientY-rect.top)/rect.height*2
    mouse.active=Math.max(Math.abs(mouse.x),Math.abs(mouse.y))<=1
  }
  function down(event) {
    if(event.button!==0)return
    pointers.add(event.pointerId)
    coordinates(event)
    pointer=pointers.size===1 ? {
      id:event.pointerId, x:event.clientX, y:event.clientY, at:performance.now(),
    } : null
  }
  function move(event) {
    coordinates(event)
    if(pointer && Math.hypot(pointer.x-event.clientX,pointer.y-event.clientY)>9)pointer=null
  }
  function up(event) {
    if(!pointers.delete(event.pointerId))return
    if(pointer?.id===event.pointerId && event.type==='pointerup' && performance.now()-pointer.at<380) {
      coordinates(event)
      const photo=gallery.tap(camera,mouse.x,mouse.y)
      const lamb=!photo && tree.tap(camera,mouse.x,mouse.y)
      if(gathering && !photo){
        remaining--
        onRemaining(remaining)
        if(!remaining) gathering=false
      }
      onSpark((mouse.x+1)/2,(1-mouse.y)/2,lamb?28:16)
    }
    pointer=null
    if(event.pointerType==='touch'||event.type==='pointercancel')mouse.active=false
  }
  function leave(){mouse.active=false}
  function blur(){pointer=null;pointers.clear();leave()}
  surface.addEventListener('pointerdown',down)
  surface.addEventListener('pointermove',move)
  surface.addEventListener('pointerleave',leave)
  window.addEventListener('pointerup',up)
  window.addEventListener('pointercancel',up)
  window.addEventListener('blur',blur)

  function resize(){
    const w=element.clientWidth,h=element.clientHeight
    if(!w||!h)return
    const ratio=w/h,portrait=ratio<=1.04
    burstWidth=T.MathUtils.clamp(ratio*.8,.46,1)
    pixels=Math.min(lite?1:1.8,window.devicePixelRatio||1,Math.sqrt(3200000/(w*h)))
    renderer.setPixelRatio(pixels)
    renderer.setSize(w,h,false)
    sky.resize(w,h)
    camera.aspect=ratio
    const oldDistance=distance
    distance=portrait ? Math.max(40.5,21/ratio) : Math.max(31.7,35/ratio)
    controls.maxDistance=distance*1.8
    scene.fog.near=distance+9
    scene.fog.far=distance+45
    homeX=portrait?0:-w*.147
    homeY=portrait?-h*.038:h*.046
    camera.setViewOffset(w,h,homeX,homeY,w,h)
    camera.updateProjectionMatrix()
    if(!oldDistance)reset()
    else {
      offset.subVectors(camera.position,controls.target).multiplyScalar(distance/oldDistance)
      camera.position.copy(controls.target).add(offset)
    }
    controls.update()
  }
  const observer=new ResizeObserver(resize)
  observer.observe(element)
  resize()

  function handControls(current) {
    const gesture=current?.gesture
    if(gesture==='point' && current){
      if(previousX!==null)tree.root.rotation.y+=T.MathUtils.clamp((current.x-previousX)*5,-.28,.28)
      previousX=current.x
    } else previousX=null
    if(gesture==='zoom') {
      zoomStart??={gap:current.gap,distance:camera.position.distanceTo(controls.target)}
      const d=T.MathUtils.clamp(zoomStart.distance*zoomStart.gap/current.gap,controls.minDistance,controls.maxDistance)
      offset.subVectors(camera.position,controls.target).setLength(d)
      camera.position.copy(controls.target).add(offset)
    } else zoomStart=null
    if(gesture!==lastGesture){
      if(gesture==='fist'){pulse=0;gathering=false}
      if(['thumb','pinch','fist','victory'].includes(gesture))onSpark(current.x,current.y,22)
      lastGesture=gesture
    }
  }

  function tick(now) {
    if(disposed)return
    frameId=requestAnimationFrame(tick)
    const dt=prev===0?1/60:Math.min(.1,(now-prev)/1000)
    prev=now
    if(!reduce)time+=dt
    const current=hand.current.present && pointers.size===0 ? hand.current : null
    if(current)interruptTour()
    handControls(current)
    const control=current ? {
      x:current.x*2-1,y:1-current.y*2,active:['pinch','point','idle'].includes(current.gesture),
      pinch:current.gesture==='pinch',hand:true,
    } : mouse
    const hold=pointer && now-pointer.at>=380
    const exploding=hold || current?.gesture==='open' || pulse>0
    if(exploding) {
      gathering=false
      if(status!=='burst')onSpark(.5-camera.view.offsetX/camera.view.width,.48,42,true)
    }
    pulse=Math.max(0,pulse-dt)
    spread=fit(spread,exploding?1:gathering?remaining/5:0,exploding?5.4:4.2,dt)
    if(spread<.0008)spread=0
    heart=fit(heart,current?.gesture==='victory' || (mode==='heart' && current?.gesture!=='fist') ? 1 : 0,4.8,dt)
    floating=fit(floating,(mode==='float' && current?.gesture!=='fist') || heart>.45 ? 1 : 0,4.6,dt)
    level=fit(level,audio.current,6,dt)
    if(touring) {
      tourTime+=dt
      // An opening dolly down to the flock, then a rising orbit through the lights.
      const t=tourTime
      const focus=.5+.5*Math.cos(t*.37)
      const azimuth=.95*Math.sin(t*.22)+t*.19
      const radius=distance*(.91-.47*focus)
      const aim=1.35-focus*5.25
      controls.target.y=fit(controls.target.y,aim,2.1,dt)
      offset.set(Math.sin(azimuth)*radius,aim+radius*(.22-.17*focus),Math.cos(azimuth)*radius)
      camera.position.lerp(offset,1-Math.exp(-dt*1.55))
      camera.setViewOffset(camera.view.fullWidth,camera.view.fullHeight,homeX*Math.exp(-t*2),homeY*Math.exp(-t*2),camera.view.width,camera.view.height)
    } else {
      const centered=Math.max(spread,floating,heart)
      const view=camera.view, x=homeX*(1-centered)
      if(Math.abs(view.offsetX-x)>.01)camera.setViewOffset(view.fullWidth,view.fullHeight,x,homeY,view.width,view.height)
    }
    lantern.intensity=23+Math.sin(time*1.1)*3+level*8
    controls.update(dt)
    sky.uniforms.pan.value=Math.sin(controls.getAzimuthalAngle())*.03
    camera.updateMatrixWorld()
    const overPhoto=gallery.frame(camera,control,time,dt,tree.root.rotation.y)
    const overSheep=tree.frame({time,dt,heart,spread,burstWidth,floating,audio:level,pixels,reduce,
      camera,input:overPhoto?{active:false}:control})
    snow.material.uniforms.time.value=sky.uniforms.time.value=time
    snow.material.uniforms.pixels.value=pixels
    const next=exploding?'burst':heart>.1?'heart':gathering?'assemble':overPhoto||overSheep?'hover':'idle'
    if(next!==status) {
      status=next;onStatus(next)
      surface.style.cursor=exploding?'grabbing':overPhoto||overSheep?'pointer':'grab'
    }
    renderer.clear()
    renderer.render(sky.scene,sky.camera)
    renderer.clearDepth()
    renderer.render(scene,camera)
  }
  frameId=requestAnimationFrame(tick)
  return {
    tour(){if(touring)reset();else tour(true)},
    config:tree.update,photos:gallery.update,burst,reset,assemble,
    setMode(next){mode=next;if(mode!=='tree'){interruptTour();gathering=false}},
    dispose(){
      disposed=true
      cancelAnimationFrame(frameId)
      observer.disconnect()
      controls.removeEventListener('start',interruptTour)
      controls.dispose()
      surface.removeEventListener('pointermove',move)
      surface.removeEventListener('pointerleave',leave)
      surface.removeEventListener('pointerdown',down)
      window.removeEventListener('pointerup',up)
      window.removeEventListener('pointercancel',up)
      window.removeEventListener('blur',blur)
      gallery.dispose()
      tree.dispose()
      sky.dispose()
      environment.dispose()
      scene.traverse(object=>{
        object.geometry?.dispose()
        object.material?.map?.dispose()
        object.material?.dispose()
      })
      renderer.dispose()
      surface.remove()
    },
  }
}
