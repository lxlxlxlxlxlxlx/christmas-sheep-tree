import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from './random'

// Each costume shares a small number of batched meshes across the flock.
// Head and body have separate pivots so the lamb can turn, nod and jump.
export function makeLambs(lite) {
  const fur=new T.MeshStandardMaterial({vertexColors:true,roughness:.91,envMapIntensity:.38})
  // Knit grain follows the object rather than the screen as the camera orbits.
  fur.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 yarnPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nyarnPosition=position;')
    shader.fragmentShader='varying vec3 yarnPosition;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 yarn = floor(yarnPosition*255.);
      float fleck = fract(sin(dot(yarn,vec3(51.14,23.83,18.59)))*467.19);
      float edge = pow(1. - max(0., dot(normal, normalize(vViewPosition))),3.);
      float pale = smoothstep(.28,.83,diffuseColor.g);
      float knit = .5+.5*sin(yarnPosition.y*185.+sin(yarnPosition.x*215.)*1.55);
      outgoingLight *= mix(.84+.16*knit,.84+.23*fleck,pale);
      outgoingLight += edge*(vec3(.085,.064,.036)+pale*vec3(.28,.23,.15));
      #include <opaque_fragment>
    `)
  }
  const glass=new T.MeshStandardMaterial({vertexColors:true,roughness:.23,envMapIntensity:1.35})
  const glint=new T.MeshBasicMaterial({color:'#fff5dd',toneMapped:false})
  const sphere=new T.SphereGeometry(1,lite?10:16,lite?8:12)
  const tuft=new T.SphereGeometry(1,lite?6:9,lite?5:7)
  const cache=new Map()
  const cream='#fff2d7', wool='#fffbeb', coal='#302637', pink='#e88d86'
  const rand=random(906)
  let parts=[]
  function add(geo,tint,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0) {
    const g=geo.clone()
    g.scale(sx,sy,sz)
    g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz)
    g.translate(x,y,z)
    const colors=new Float32Array(g.attributes.position.count*3)
    const c=new T.Color(tint)
    for(let i=0;i<colors.length;i+=3){
      // Soft contact shading on the underside of each lock of wool.
      const shade=.84+.16*g.attributes.normal.getY(i/3)
      colors[i]=c.r*shade;colors[i+1]=c.g*shade;colors[i+2]=c.b*shade
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    parts.push(g)
  }
  const ball=(...args)=>add(sphere,...args)
  const puff=(...args)=>add(tuft,...args)
  function cord(tint,points,radius,segments=12) {
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    const tube=new T.TubeGeometry(curve,segments,radius,7,false)
    add(tube,tint,0,0,0,1,1,1)
    tube.dispose()
  }
  function ring(tint,radius,tube,y,z=0,lean=0) {
    const hoop=new T.TorusGeometry(radius,tube,8,28)
    add(hoop,tint,0,y,z,1,1,.8,Math.PI/2,0,lean)
    hoop.dispose()
  }
  function finish(material=fur) {
    const geo=mergeGeometries(parts)
    parts.forEach(g=>g.dispose())
    parts=[]
    return new T.Mesh(geo,material)
  }
  function body(style) {
    const scarf=['#ea2633','#d0162d','#107257','#b7122a','#d52539','#bd2641'][style]
    const sitting=style===2||style===5
    ball(cream,0,-.10,-.08,.385,.34,.365)
    for(let k=0;k<58;k++){
      const v=(k+.5)/58, a=k*2.39996
      const y=1-2*v,r=Math.sqrt(1-y*y),s=.089+rand()*.039
      puff(k%4?cream:wool,Math.cos(a)*r*.326,y*.28-.094,Math.sin(a)*r*.31-.08,s,s*.96,s)
    }
    for(const side of [-1,1]) {
      for(const front of [-1,1]){
        const legZ=front*.18-.04
        const lifted=style===4 && front>0
        ball(coal,side*(lifted?.407:.182),lifted?-.053:-.367,lifted?.177:legZ,.079,.15,.081,0,0,lifted?-side*.94:side*.09)
        ball('#201a28',side*(lifted?.506:.187),lifted?.004:-.47,sitting&&front>0?.29:legZ+.014,.089,.074,.103)
      }
    }
    puff(wool,0,-.02,-.47,.13,.12,.126)
    ring(scarf,.322,.068,.016,.029,.062)
    ring(scarf,.315,.056,-.049,.032,-.035)
    ring('#ffcd7b',.357,.009,-.056,.032,-.035)
    if(style===4){
      for(const side of [-1,1])ball(scarf,.095*side,-.01,.434,.11,.079,.048,0,0,side*.19)
    }else{
      ball(scarf,.161,-.162,.359,.078,.188,.052,.08,.12,.26)
      for(let k=0;k<4;k++) puff(scarf,.15+k*.032,-.327,.354,.017,.041,.022,.01,0,.26)
      for(let k=0;k<2;k++)ball(cream,.19+k*.009,-.245-k*.035,.401,.069,.009,.007,0,0,.26)
    }
    const solid=finish()
    ball('#ffc444',0,-.053,.416,.053,.053,.048)
    return [solid,finish(glass)]
  }
  function head(style) {
    const hat=style===1||style===3
    ball(wool,0,.014,-.02,.392,.344,.32)
    for(let i=0;i<29;i++){
      const a=i*2.39996, y=1-(i+.5)/14.5, r=Math.sqrt(1-y*y),s=.093+rand()*.025
      puff(cream,Math.sin(a)*r*.34,y*.285+.024,Math.cos(a)*r*.26-.028,s,s,s)
    }
    for(const side of [-1,1]){
      ball(coal,side*.421,.005,.024,.188,.088,.074,0,-side*.11,-side*.34)
      ball('#c27275',side*.45,.005,.084,.115,.049,.022,0,-side*.11,-side*.34)
      const path=[]
      for(let k=0;k<25;k++){
        const a=k/24*5.4-2.33,r=.135-k*.0042
        path.push([side*(.324+Math.cos(a)*r),.204-Math.sin(a)*r,.127+k*.003])
      }
      cord('#c18143',path,.043,26)
      for(let k=2;k<20;k+=3)puff('#e4a760',...path[k],.043,.043,.045)
    }
    ball('#382c35',0,-.002,.165,.316,.285,.235)
    ball('#42323a',0,-.092,.227,.268,.197,.187)
    for(let i=0;i<9;i++){
      const a=(i-4)*.30, s=.085+.025*Math.cos(i*2)
      puff(wool,Math.sin(a)*.304,.055+Math.cos(a)*.204,.25,s,s*.91,s)
    }
    for(const side of [-1,1]) {
      ball(pink,side*.066*.27,-.083,.418,.027,.019,.014,0,0,side*.38)
      ball('#ef8381',side*.218,-.102,.341,.043,.023,.016,0,side*.55,side*.12)
      cord('#150f1a',[[0,-.1,.418],[0,-.134,.412],[side*.038,-.151,.403],[side*.07,-.129,.405]],.008,8)
      if(style===5 || style===4) {
        const arc=style===4?1:-1
        cord('#100e1a',[[side*.09,.021,.391],[side*.14,.021+arc*.029,.386],[side*.192,.026,.361]],.013)
      }
    }
    if(hat){
      const red=style===1?'#e92033':'#ae2032'
      ball(red,0,.295,-.014,.36,.235,.31)
      const band=style===1?wool:'#f6dbb9'
      for(let j=0;j<24;j++){
        const a=j*turn/24
        puff(band,.338*Math.cos(a),.263+.033*Math.cos(a),.285*Math.sin(a),.076,.068,.074)
        if(style===3)puff(cream,.293*Math.cos(a),.393+.027*Math.sin(a*9),.254*Math.sin(a),.026,.027,.024)
      }
      if(style===1){
        cord(red,[[0,.413,0],[.122,.537,0],[.288,.502,.024],[.407,.364,.026]],.103)
        ball(cream,.435,.312,.034,.121,.123,.122)
      }else ball(wool,.066,.552,0,.102,.102,.102)
    }else if(style===2){
      for(const side of [-1,1])ball('#28713f',.174+.059*side,.345,.175,.048,.103,.032,0,0,-side*.78)
      for(const side of [-1,0,1])ball('#ee1825',.177+side*.046,.318-.044*Math.abs(side),.212,.036,.036,.035)
    }else if(style===5){
      for(const side of [-1,1])ball('#d02c31',side*.382,.065,.146,.1,.16,.124)
      cord('#ac1737',[[-.4,.13,.13],[-.28,.346,.084],[0,.407,.04],[.3,.34,.08],[.4,.13,.13]],.04,22)
    }
    const solid=finish()
    if(style===5 || style===4)return [solid]
    for(const side of [-1,1])ball('#120e18',side*.135,.033,.379,.065,.075,.046,0,side*.24)
    const eyes=finish(glass)
    for(const side of [-1,1]){
      puff('#fff',side*.136-.015,.061,.423,.017,.018,.009)
      puff('#fff',side*.136+.017,.018,.424,.007,.007,.004)
    }
    return [solid,eyes,finish(glint)]
  }
  const turn=2*Math.PI
  return {
    make(style) {
      if (!cache.has(style)) cache.set(style,{body:body(style),head:head(style)})
      const parts=cache.get(style)
      const actor=new T.Group(), headPivot=new T.Group()
      actor.add(...parts.body.map(m=>m.clone()),headPivot)
      headPivot.position.set(0,.294,.13)
      headPivot.add(parts.head[0].clone())
      const eyes=new T.Group()
      eyes.position.y=.033
      for (const layer of parts.head.slice(1)) {
        const mesh=layer.clone()
        mesh.position.y=-.033
        eyes.add(mesh)
      }
      headPivot.add(eyes)
      return {actor,head:headPivot,eyes}
    },
    dispose() {
      for(const {body,head} of cache.values())for(const m of [...body,...head])m.geometry.dispose()
      for(const item of [sphere,tuft,fur,glass,glint])item.dispose()
    },
  }
}
