import { useEffect, useRef, useState } from 'react'

// A short original music-box waltz. Schedule ahead against the audio clock so
// the notes keep their timing while the GPU is busy with the Christmas tree.
function waltz(context, output) {
  const chords=[[48,55,64],[45,52,60],[41,48,57],[43,50,59],
    [48,55,64],[40,47,55],[41,48,57],[43,50,59]]
  const melody=[
    [76,79,84,0,83,79],[81,0,76,72,0,74],[77,81,84,88,0,84],[83,0,79,0,74,0],
    [76,79,84,0,88,91],[86,0,83,79,76,0],[81,84,89,88,86,81],[79,83,86,0,84,0],
  ]
  const bus=context.createGain()
  bus.gain.value=.7
  bus.connect(output)
  let step=0,when=context.currentTime+.03
  function note(pitch,at,volume,duration) {
    const frequency=440*2**((pitch-69)/12)
    for(const [ratio,weight] of [[1,1],[2.007,.23],[3.984,.068]]) {
      const osc=context.createOscillator(),gain=context.createGain()
      osc.frequency.value=frequency*ratio
      osc.connect(gain);gain.connect(bus)
      gain.gain.setValueAtTime(.0001,at)
      gain.gain.exponentialRampToValueAtTime(volume*weight,at+.012)
      gain.gain.exponentialRampToValueAtTime(.0001,at+duration/Math.sqrt(ratio))
      osc.start(at);osc.stop(at+duration+.06)
    }
  }
  function schedule(){
    if(when<context.currentTime)when=context.currentTime+.03
    while(when<context.currentTime+.34){
      const bar=Math.floor(step/6)%8,beat=step%6
      if(beat%2===0)note(chords[bar][beat/2],when,.085,2.7)
      if(melody[bar][beat])note(melody[bar][beat],when,.091,2)
      when+=.293
      step++
    }
  }
  schedule()
  const timer=setInterval(schedule,100)
  return ()=>{
    clearInterval(timer)
    bus.gain.setTargetAtTime(0,context.currentTime,.025)
    setTimeout(()=>bus.disconnect(),160)
  }
}

export function useSound(level) {
  const element=useRef(null), graph=useRef(null), stopScore=useRef(null), url=useRef(null)
  const [playing,setPlaying]=useState(false)
  const [title,setTitle]=useState('雪夜圆舞曲 · 八音盒')
  const [failed,setFailed]=useState(false)

  function stop(){
    stopScore.current?.()
    stopScore.current=null
    element.current?.pause()
    setPlaying(false)
  }
  async function play() {
    try {
      if(!graph.current){
        const context=new (window.AudioContext||window.webkitAudioContext)()
        const analyser=context.createAnalyser()
        analyser.fftSize=256
        context.createMediaElementSource(element.current).connect(analyser)
        analyser.connect(context.destination)
        graph.current={context,analyser,data:new Uint8Array(analyser.frequencyBinCount)}
        element.current.volume=.55
      }
      const {context,analyser}=graph.current
      await context.resume()
      if(url.current)await element.current.play()
      else stopScore.current??=waltz(context,analyser)
      setPlaying(true)
      setFailed(false)
    }catch{stop();setFailed(true)}
  }
  function upload(file){
    if(!file)return
    stop()
    if(url.current)URL.revokeObjectURL(url.current)
    url.current=URL.createObjectURL(file)
    element.current.src=url.current
    setTitle(file.name)
    play()
  }
  useEffect(()=>{
    if(!playing)return
    let frame
    function sample(){
      const {analyser,data}=graph.current
      analyser.getByteFrequencyData(data)
      let sum=0
      for(let i=1;i<17;i++)sum+=data[i]
      level.current=Math.min(1,sum/1200)
      frame=requestAnimationFrame(sample)
    }
    sample()
    return ()=>{cancelAnimationFrame(frame);level.current=0}
  },[playing,level])
  useEffect(()=>()=>{
    stopScore.current?.()
    graph.current?.context.close().catch(()=>{})
    if(url.current)URL.revokeObjectURL(url.current)
  },[])
  return {element,playing,title,failed,upload,toggle:()=>playing?stop():play()}
}
