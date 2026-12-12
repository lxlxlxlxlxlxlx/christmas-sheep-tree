import { useEffect, useRef, useState } from 'react'

export const labels = {
  searching:'请把手放进画面', idle:'已识别手掌', open:'张开 · 星光绽放',
  thumb:'点赞 · 切换装扮', victory:'比耶 · 许愿爱心', fist:'握拳 · 聚拢', point:'食指 · 左右旋转', pinch:'捏合 · 拎起小羊', zoom:'双手 · 缩放',
}
const distance=(a,b,ratio)=>Math.hypot((a.x-b.x)*ratio, a.y-b.y)
const clamp=n=>Math.min(.995, Math.max(.005,n))

// Use palm-relative distances and joint angles so the gestures work at different scales.
export function recognize(hands, ratio, last) {
  const h=hands[0]
  if(!h)return null
  const palm=h[9]
  if(hands.length>1) {
    const other=hands[1][9]
    return {gesture:'zoom', x:1-(palm.x+other.x)/2, y:(palm.y+other.y)/2,
      gap:Math.max(.1,distance(palm,other,ratio))}
  }
  const d=(i,j)=>distance(h[i],h[j],ratio)
  const size=Math.max(.035,d(5,17),d(0,9)*.85)
  const straight=[8,12,16,20].map(tip=>
    d(tip,0)>d(tip-2,0)*1.12 && d(tip,tip-3)>.82*(d(tip,tip-2)+d(tip-2,tip-3)))
  const n=straight.filter(Boolean).length
  const close=d(4,8)/size<(last==='pinch'?.53:.32)
  let gesture='idle', target=palm
  const raisedThumb=n===0 && h[4].y<Math.min(h[5].y,h[9].y,h[8].y)-.26*size
    && h[2].y-h[4].y>.48*size && d(4,8)>.47*size
  if(raisedThumb){
    gesture='thumb'
    target=h[4]
  } else if(close && (n>=1 || d(8,0)>size*1.25)){
    gesture='pinch'
    target={x:(h[4].x+h[8].x)/2,y:(h[4].y+h[8].y)/2}
  } else if(n===0)gesture='fist'
  else if(straight[0] && n===1){gesture='point';target=h[8]}
  else if(n===2 && straight[0] && straight[1])gesture='victory'
  else if(n>=3)gesture='open'
  return {gesture,x:clamp(.5+(.5-target.x)*1.38),y:clamp(.5+(target.y-.5)*1.33)}
}

const errors={
  NotAllowedError:'相机权限未开启。可在浏览器的网站设置中允许相机，再试一次。',
  NotFoundError:'没有找到摄像头，仍可用鼠标或触屏互动。',
  NotReadableError:'相机正被占用，请关闭其他使用相机的应用后重试。',
  SecurityError:'请通过 HTTPS 或本机地址打开页面以使用摄像头。',
}

export function useHands(hand) {
  const [state,setState]=useState('off')
  const [gesture,setGesture]=useState('searching')
  const [error,setError]=useState('')
  const video=useRef(null)
  const session=useRef(null)
  function stop(){
    const live=session.current
    session.current=null
    if(live){
      cancelAnimationFrame(live.frame)
      live.stream?.getTracks().forEach(track=>track.stop())
      live.detector?.close()
    }
    if(video.current)video.current.srcObject=null
    hand.current={present:false}
    setState('off')
    setGesture('searching')
  }
  useEffect(()=>{
    const hide=()=>{if(document.hidden)stop()}
    document.addEventListener('visibilitychange',hide)
    window.addEventListener('pagehide',stop)
    return ()=>{
      stop()
      document.removeEventListener('visibilitychange',hide)
      window.removeEventListener('pagehide',stop)
    }
  },[])

  async function start() {
    if(session.current)return
    setError('')
    if(!navigator.mediaDevices?.getUserMedia) {setError(errors.SecurityError);return}
    const live={}
    session.current=live
    const active=()=>session.current===live
    const fail=err=>{
      if(!active())return
      stop()
      setError(errors[err.name] || '手势识别未能启动，请检查网络后重试。')
    }
    setState('permission')
    try{
      const stream=await navigator.mediaDevices.getUserMedia({
        video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:24}},audio:false,
      })
      if(!active()){stream.getTracks().forEach(t=>t.stop());return}
      live.stream=stream
      stream.getVideoTracks()[0].onended=()=>{if(active())stop()}
      const camera=video.current
      camera.srcObject=stream
      setState('loading')
      await camera.play()
      const {FilesetResolver,HandLandmarker}=await import('@mediapipe/tasks-vision')
      if(!active())return
      const root=new URL('./vision/',document.baseURI)
      const files=await FilesetResolver.forVisionTasks(new URL('wasm',root).href)
      if(!active())return
      const detector=await HandLandmarker.createFromOptions(files,{
        baseOptions:{modelAssetPath:new URL('hand_landmarker.task',root).href, delegate:'CPU'},
        runningMode:'VIDEO', numHands:2, minHandDetectionConfidence:.58,
        minHandPresenceConfidence:.55,minTrackingConfidence:.52,
      })
      if(!active()){detector.close();return}
      live.detector=detector
      let nextFrame=0,lastTime=-1,lastSeen=0,stable='searching',candidate='',since=0
      function detect(now){
        if(!active())return
        live.frame=requestAnimationFrame(detect)
        if(now<nextFrame || camera.readyState<2 || camera.currentTime===lastTime)return
        lastTime=camera.currentTime
        nextFrame=now+52
        try{
          const {landmarks}=detector.detectForVideo(camera,now)
          const sample=recognize(landmarks,camera.videoWidth/camera.videoHeight,stable)
          if(!sample) {
            if(now-lastSeen>190){
              hand.current={present:false}
              stable='searching';candidate=''
              setGesture(stable)
            }
            return
          }
          lastSeen=now
          if(sample.gesture!==candidate){candidate=sample.gesture;since=now}
          if(candidate!==stable && now-since>=(candidate==='thumb'?210:candidate==='pinch'?35:78)){
            stable=candidate
            setGesture(stable)
          }
          const prev=hand.current
          const mix=prev.present?.52:1
          const smooth=k=>prev[k]==null?sample[k]:prev[k]+(sample[k]-prev[k])*mix
          hand.current={present:true,x:smooth('x'),y:smooth('y'),
            gap:sample.gap ? smooth('gap') : prev.gap,gesture:stable}
        }catch(err){fail(err)}
      }
      setState('live')
      live.frame=requestAnimationFrame(detect)
    } catch(err) {fail(err)}
  }
  return {video,state,gesture,error,start,stop,dismiss:()=>setError('')}
}
