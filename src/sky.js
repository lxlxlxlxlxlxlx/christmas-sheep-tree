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
        c += c * light * .20*sin(time*.58+uv.x*25.);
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
