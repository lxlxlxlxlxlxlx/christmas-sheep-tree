import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from './random'
import { makeLimbs } from './poses'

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
      float knit = .5+.5*sin(yarnPosition.y*260.+sin(yarnPosition.x*310.)*1.55);
      float lock = sin(yarnPosition.z*155. + 3.1*sin(yarnPosition.x*103.)+2.*sin(yarnPosition.y*122.));
      outgoingLight *= mix(.84+.16*knit,.8+.32*fleck+.068*lock,pale);
      outgoingLight += edge*(vec3(.085,.064,.036)+pale*vec3(.28,.23,.15));
      #include <opaque_fragment>
    `)
  }
  const clay=new T.MeshStandardMaterial({color:'#343439',roughness:.75,envMapIntensity:.45})
  const face=new T.MeshStandardMaterial({vertexColors:true,roughness:.74,envMapIntensity:.5})
  const gaze=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  const limbs=[]
  const turn=2*Math.PI
  const sphere=new T.SphereGeometry(1,lite?12:22,lite?10:16)
  const tuft=new T.SphereGeometry(1,lite?6:9,lite?5:7)
  const cache=new Map()
  const cream='#fff0d4', wool='#fffaea', coal='#404046', ink='#0c0913', gold='#ffbd36'
  let rand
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
  function fleece(x,y,z,rx,ry,rz,n,fluff) {
    const surface=new T.SphereGeometry(1,lite?22:42,lite?17:30)
    const pos=surface.attributes.position
    for(let i=0;i<pos.count;i++){
      const u=pos.getX(i),v=pos.getY(i),w=pos.getZ(i)
      const yarn=1+.022*Math.sin(19*u+6*v)*Math.cos(19*v-16*w)+.012*Math.sin(23*w+14*u)
      pos.setXYZ(i,u*yarn,v*yarn,w*yarn)
    }
    surface.computeVertexNormals()
    add(surface,cream,x,y,z,rx*1.064,ry*1.052,rz*1.074)
    surface.dispose()
    for(let i=0;i<n;i++){
      const a=i*2.39996+rand()*.14,h=1-2*(i+.5)/n,r=Math.sqrt(1-h*h)
      const s=fluff*(.65+rand()*.46)
      puff(i%4?cream:wool,x+Math.cos(a)*r*(rx-fluff*.56),y+h*(ry-fluff*.52),
        z+Math.sin(a)*r*(rz-fluff*.55),s,s,s)
    }
  }
  function rosette(x,y,z,size) {
    for(let i=0;i<3;i++)ball(wool,x,y,z,size*.16,size,.006,0,0,i*Math.PI/3)
  }
  const fabric=[cream,'#e60b30','#00966b','#1762e0','#a73bf1','#182843']
  function body(style) {
    rand=random(59)
    const cloth=fabric[style]
    // The woolly tail extends out behind the hips when viewed in profile.
    fleece(0,-.204,-.392,.129,.127,.295,56,.061)
    if(style===0) {
      fleece(0,.069,0,.208,.343,.178,lite?58:137,.051)
    } else {
      fleece(0,-.168,0,.176,.114,.156,30,.053)
      ball(cloth,0,.072,0,.225,.338,.196)
      ring(style===5?'#14152b':wool,.173,.029,-.144)
      if(style===1) {
        // Soft white placket with a black belt and brass buckle.
        ball(wool,0,.104,.185,.035,.218,.019)
        ring('#261326',.206,.034,-.056)
        ball(gold,0,-.056,.233,.069,.048,.012)
        ball(ink,0,-.056,.246,.037,.021,.007)
        for(const y of [.055,.142,.221])puff(gold,0,y,.208,.018,.018,.014)
        ring(wool,.164,.042,.26)
      } else if(style===2) {
        ring('#ed2945',.218,.027,.06)
        ring(gold,.201,.018,-.059)
        for(let i=0;i<10;i++) {
          const a=i*turn/10
          puff('#ffdb68',.205*Math.sin(a),.169,.18*Math.cos(a),.033,.032,.016,0,a)
        }
        ring('#d6152e',.181,.048,.255,0,.04)
        ball('#d6152e',-.124,.107,.157,.05,.172,.031,0,-.25,-.21)
      } else if(style===3) {
        for(const y of [.17,-.04])ring('#73e8ff',.213,.016,y)
        rosette(0,.067,.199,.076)
        for(const side of [-1,1]) rosette(side*.129,.064,.163,.037)
        ring('#fee5bf',.169,.039,.259)
      } else if(style===4) {
        for(let i=0;i<4;i++)ring(i===3?'#f23885':cloth,.168+.034*Math.sin(i*.98),.049,-.103+i*.106)
        ball('#ffd86a',0,.068,.199,.012,.179,.019)
        puff(gold,0,.186,.226,.022,.03,.014)
      } else {
        ball(wool,0,.143,.156,.092,.184,.043)
        for(const side of [-1,1]){
          ball('#274577',side*.099,.141,.164,.044,.164,.021,0,0,-side*.46)
          ball('#ffad19',side*.064,.207,.218,.081,.051,.022,0,0,side*.13)
        }
        ball('#e2450e',0,.205,.244,.036,.034,.028)
        for(const y of [.068,.015])puff(gold,0,y,.2,.014,.014,.01)
      }
    }
    return finish()
  }

  function headwear(style) {
    rand=random(342)
    const cloth=fabric[style]
    fleece(0,.245,-.026,.193,.113,.162,76,.041)
    if(style===1 || style===2) {
      ball(cloth,0,.303,-.025,.191,.16,.164)
      if(style===1) {
        cord(cloth,[[0,.368,0],[.113,.431,0],[.219,.409,.018],[.288,.264,.054]],.069)
        fleece(.289,.238,.06,.069,.073,.067,13,.032)
      } else {
        const cone=new T.ConeGeometry(.176,.29,22)
        add(cone,cloth,-.042,.472,-.033,1,1,.93,0,0,.299)
        cone.dispose()
        ball(gold,-.09,.623,-.032,.046,.046,.046)
      }
      for(let j=0;j<22;j++) {
        const a=j*turn/22
        puff(style===1?wool:'#f32640',.182*Math.cos(a),.264+.019*Math.cos(a),.157*Math.sin(a)-.024,.047,.046,.044)
      }
    } else if(style===3) {
      ball(cloth,0,.319,-.026,.201,.149,.167)
      ring('#5fcaff',.188,.028,.268,-.018)
      for(let j=0;j<17;j++) {
        const a=j*turn/17
        puff(wool,.182*Math.cos(a),.343+Math.sin(8*a)*.013,.158*Math.sin(a)-.017,.019,.019,.02)
      }
      fleece(.006,.477,-.025,.068,.064,.068,18,.028)
    } else if(style===4) {
      cord('#ff4d9c',[[-.202,.117,.03],[-.179,.293,0],[0,.365,0],[.179,.293,0],[.202,.117,.03]],.024,20)
      for(const side of [-1,1]) {
        ball('#dc2985',side*.194,.099,.035,.071,.1,.095)
        ball('#ffd048',side*.243,.1,.035,.035,.066,.063)
      }
    } else if(style===5) {
      const crown=new T.CylinderGeometry(.167,.154,.207,24)
      add(crown,cloth,-.027,.392,-.012,1,1,1,0,0,.125)
      crown.dispose()
      ball(cloth,0,.293,-.012,.237,.029,.221,0,0,.125)
      ring(gold,.157,.019,.345,-.012,.125)
    }
    return finish()
  }
  // A single tapered clay snout, with a fuller lower jaw and inset nostrils.
  function sculptFace() {
    const snout=new T.SphereGeometry(1,lite?24:44,lite?18:32)
    const pos=snout.attributes.position
    for(let i=0;i<pos.count;i++) {
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
      const curve=(1-.23*y)*Math.pow(1+.8*y*y,.48)
      const px=.174*x*curve,py=.247*y
      const d=Math.hypot(Math.abs(px)-.09,py+.122)
      pos.setXYZ(i,px,py,.195*z*curve-y*.043-(z>0?.028*Math.exp(-d*d*1600):0))
    }
    snout.computeVertexNormals()
    add(snout,coal,0,0,0,1,1,1)
    snout.dispose()
    for(const s of [-1,1]) {
      // Spade-shaped ears, with the broadest point near the tip.
      ball('#343337',s*.324,.065,-.039,.195,.078,.062,0,s*.16,-s*.27)
      ball('#332f37',s*.185,.1,-.01,.079,.041,.036,0,0,-s*.21)
      ball(ink,s*.09,-.122,.176,.014,.015,.012,0,s*.35)
    }
    ball(coal,-.155,-.094,.047,.102,.077,.045,0,-.4,.52)
    ball(ink,-.168,-.095,.072,.078,.054,.03,0,-.4,.48)
    for(let i=0;i<4;i++)for(const row of [-1,1]) {
      ball('#fff8d8',-.212+i*.027,-.111+i*.009+row*.015,.096+i*.012,.018,.014,.009,0,-.45,.3)
    }
    const mask=finish(face)
    for(const s of [-1,1]){
      ball('#fffefa',s*.056,.104,.169,.057,.059,.054)
      ball('#090915',s*.052-.004,.10,.217,.027,.029,.014)
      puff('#ffffff',s*.052-.013,.111,.231,.006,.006,.004)
    }
    const eyes=finish(gaze)
    eyes.geometry.translate(0,-.104,0)
    return {mask,eyes}
  }
  const faceParts=sculptFace()
  return {
    make(style) {
      const actor=new T.Group(), head=new T.Group()
      const eyes=faceParts.eyes.clone()
      eyes.position.y=.104
      head.position.set(0,.528,.146)
      head.add(faceParts.mask.clone(),eyes)
      const rig=makeLimbs(lite,clay)
      limbs.push(rig.mesh.geometry)
      actor.add(head,rig.mesh)
      let suit,hat,id
      function dress(value) {
        if(value===id)return
        id=value
        if(!cache.has(id))cache.set(id,{body:body(id),hat:headwear(id)})
        if(suit) {actor.remove(suit);head.remove(hat)}
        suit=cache.get(id).body.clone()
        hat=cache.get(id).hat.clone()
        actor.add(suit)
        head.add(hat)
      }
      dress(style)
      return {actor,head,eyes,dress,pose:rig.pose}
    },
    dispose() {
      for(const {body,hat} of cache.values()){body.geometry.dispose();hat.geometry.dispose()}
      for(const item of [...limbs,faceParts.mask.geometry,faceParts.eyes.geometry,sphere,tuft,fur,face,clay,gaze])item.dispose()
    },
  }
}
