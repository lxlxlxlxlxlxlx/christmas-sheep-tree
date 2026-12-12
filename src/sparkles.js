import { useEffect, useRef } from 'react'

const colors=['#ffd276','#ff5387','#65fcfa','#b381ff','#ffad51','#fffaef']

function starSprite(color) {
  const tile=document.createElement('canvas')
  tile.width=tile.height=64
  const c=tile.getContext('2d')
  const glow=c.createRadialGradient(32,32,0,32,32,32)
  glow.addColorStop(0,'#fffdeb')
  glow.addColorStop(.14,color)
  glow.addColorStop(.4,color+'80')
  glow.addColorStop(1,color+'00')
  c.fillStyle=glow
  c.fillRect(0,0,64,64)
  c.fillStyle='#fff9db'
  c.beginPath()
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,r=i%2?4:20
    c.lineTo(32+Math.sin(a)*r,32+Math.cos(a)*r)
  }
  c.fill()
  return tile
}

// Delayed shells with outward drag and a short trail following the same arc.
function fireworks(list) {
  const scale=Math.min(innerWidth,innerHeight)
  const shells=[[.22,.29,0,1],[.78,.23,.16,2],[.49,.31,.45,3],[.14,.48,.78,4],[.85,.46,.93,1]]
  for (const [x,y,delay,color] of shells) {
    const count=scale<600?48:82
    for(let i=0;i<count;i++) {
      const a=i*2.39996
      const speed=scale*(.32+.21*Math.random())*(i%3===0?.56:1)
      list.push({x:x*innerWidth,y:y*innerHeight,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,
        age:-delay,duration:1.04+Math.random()*.43,size:11+Math.random()*9,trail:true,
        color:i%5===0?0:i%3===0?(color+2)%colors.length:color})
    }
  }
}

export function useSparkles(hand) {
  const canvas=useRef(null),particles=useRef([])
  const reduced=useRef(false)
  function emit(x,y,count,show=false) {
    if(reduced.current)return
    const list=particles.current
    if(show)fireworks(list)
    for(let i=0;i<count;i++) {
      const angle=Math.random()*Math.PI*2
      const speed=count>2?60+Math.random()*260:18+Math.random()*30
      list.push({x:x*innerWidth,y:y*innerHeight,vx:speed*Math.cos(angle),vy:speed*Math.sin(angle),
        age:0,duration:.53+Math.random()*.31,size:7+Math.random()*(count>2?18:8),color:i%colors.length})
    }
    if(list.length>560)list.splice(0,list.length-560)
  }
  useEffect(()=>{
    const layer=canvas.current,c=layer.getContext('2d')
    reduced.current=matchMedia('(prefers-reduced-motion: reduce)').matches
    const sprites=colors.map(starSprite)
    let last=0,frame,dirty=false
    function resize(){
      const dpr=Math.min(devicePixelRatio,2)
      layer.width=innerWidth*dpr;layer.height=innerHeight*dpr
      c.setTransform(dpr,0,0,dpr,0,0)
      c.globalCompositeOperation='lighter'
    }
    function paint(now) {
      frame=requestAnimationFrame(paint)
      const dt=Math.min(.1,(now-last)/1000)
      last=now
      const h=hand.current
      if(!dirty && !h.present && !particles.current.length)return
      c.clearRect(0,0,innerWidth,innerHeight)
      dirty=h.present||particles.current.length>0
      if(h.present){
        c.lineWidth=2
        c.strokeStyle='#ffe2a7'
        c.beginPath()
        c.arc(h.x*innerWidth,h.y*innerHeight,h.gesture==='pinch'?9:17,0,2*Math.PI)
        c.stroke()
        emit(h.x,h.y,1)
      }
      for(const p of particles.current){
        p.age+=dt
        if(p.age<0 || p.age>=p.duration)continue
        const t=p.age,life=1-t/p.duration
        const d=p.trail?(1-Math.exp(-2.08*t))*.48:t
        const x=p.x+p.vx*d, y=p.y+p.vy*d+58*t*t
        const s=p.size*(.46+.54*life)
        if(p.trail){
          const prev=Math.max(0,t-.106), a=(1-Math.exp(-2.08*prev))*.48
          c.strokeStyle=colors[p.color]
          c.globalAlpha=life*.72
          c.lineWidth=1.48*life
          c.beginPath()
          c.moveTo(p.x+p.vx*a,p.y+p.vy*a+58*prev*prev)
          c.lineTo(x,y)
          c.stroke()
        }
        c.globalAlpha=Math.min(1,life*1.85)
        c.drawImage(sprites[p.color],x-s/2,y-s/2,s,s)
      }
      c.globalAlpha=1
      particles.current=particles.current.filter(p=>p.age<p.duration)
    }
    resize()
    window.addEventListener('resize',resize)
    frame=requestAnimationFrame(paint)
    return ()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',resize)}
  },[hand])
  return {canvas,emit}
}
