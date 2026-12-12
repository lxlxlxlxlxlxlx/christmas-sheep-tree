import { useEffect, useRef } from 'react'

export function useSparkles(hand) {
  const canvas=useRef(null),particles=useRef([])
  function emit(x,y,count) {
    const list=particles.current
    for(let i=0;i<count;i++) {
      const angle=Math.random()*Math.PI*2
      const speed=count>2?60+Math.random()*228:18+Math.random()*20
      list.push({x:x*innerWidth,y:y*innerHeight,vx:speed*Math.cos(angle),vy:speed*Math.sin(angle),
        life:.55+Math.random()*.34,size:1.2+Math.random()*(count>2?5:2.5)})
    }
    if(list.length>160)list.splice(0,list.length-160)
  }
  useEffect(()=>{
    const layer=canvas.current,c=layer.getContext('2d')
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
    let last=0,frame,dirty=false
    function resize(){
      const dpr=Math.min(devicePixelRatio,2)
      layer.width=innerWidth*dpr;layer.height=innerHeight*dpr
      c.setTransform(dpr,0,0,dpr,0,0)
    }
    function paint(now) {
      frame=requestAnimationFrame(paint)
      const dt=Math.min(.08,(now-last)/1000)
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
        if(!reduce)emit(h.x,h.y,1)
      }
      c.fillStyle='#fff5c7';c.shadowColor='#ffb33a';c.shadowBlur=10
      for(const p of particles.current){
        p.life-=dt
        p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=100*dt
        c.globalAlpha=Math.max(0,p.life*1.2)
        const s=p.size*p.life
        c.beginPath()
        for(let k=0;k<8;k++){
          const a=k*Math.PI/4
          const r=k%2?s*.26:s
          c.lineTo(p.x+r*Math.sin(a),p.y+r*Math.cos(a))
        }
        c.fill()
      }
      c.globalAlpha=1
      particles.current=particles.current.filter(p=>p.life>0)
    }
    resize()
    window.addEventListener('resize',resize)
    frame=requestAnimationFrame(paint)
    return ()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',resize)}
  },[hand])
  return {canvas,emit}
}
