import * as T from 'three'
import valley from './art/valley.webp'

export function makeSky() {
  const scene = new T.Scene()
  const camera = new T.Camera()
  const image = new T.TextureLoader().load(valley)
  image.colorSpace = T.SRGBColorSpace
  const uniforms = { pan:{ value:0 }, image: { value: image }, time: { value: 0 }, aspect: { value: 1 } }
  const sky = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      uniform float aspect;
      uniform float pan;
      uniform sampler2D image;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main() {
        vec2 uv = vUv;
        // Retain the snow line and the right-hand aurora when framing a portrait scene.
        float extent = clamp(aspect / 1.72, .52, 1.);
        uv.x = uv.x * extent + (1. - extent) * .88;
        uv.x += pan*4.*uv.x*(1.-uv.x);
        float light = smoothstep(.46,.86,uv.y) * smoothstep(.35,.68,uv.x);
        uv.y += light * (.01*sin(time*.23+uv.x*19.)+.005*sin(uv.x*36.-time*.36));
        vec3 c = texture2D(image,uv).rgb;
        float curtain = .5+.5*sin(time*.38+uv.x*15.+uv.y*5.);
        c += c.g * light * (.16+.74*curtain) * mix(vec3(.05,.34,.46),vec3(.67,-.5,2.3),curtain);
        // A short meteor trail crosses the high sky between the curtains.
        float pass = mod(time + 1.3, 8.);
        vec2 tail = vec2((vUv.x-.55)*aspect-.49+pass*.45,vUv.y-.98+pass*.18);
        float streak = exp(-abs(tail.y-.4*tail.x)*520.)*exp(-abs(tail.x)*15.);
        c += vec3(.72,.87,1.) * (streak*smoothstep(-.008,.0,tail.x)
          + .86*exp(-dot(tail,tail)*8500.))*(1.-smoothstep(1.45,1.9,pass));
        vec2 grid = vec2(vUv.x*aspect, vUv.y)*25.;
        vec2 id = floor(grid);
        float n = hash(id);
        vec2 p = fract(grid) - .15 - .7*vec2(hash(id+33.), hash(id+21.));
        float spark = exp(-dot(p,p)*760.) * pow(.5+.5*cos(n*380.+time*(.55+n)),3.);
        c += smoothstep(.45,.75,uv.y) * step(.77,n) * spark * vec3(.67,.85,1.);
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }
    `,
  }))
  sky.frustumCulled = false
  scene.add(sky)
  return {
    scene, camera, uniforms,
    resize(w,h) { uniforms.aspect.value=w/h },
    dispose() { image.dispose(); sky.material.dispose(); sky.geometry.dispose() },
  }
}
