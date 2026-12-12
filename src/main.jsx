import { useEffect, useId, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Aperture, ThumbsUp, ChevronLeft, ChevronRight, Check, Shirt, Shuffle, CircleHelp, ImagePlus, Images, Music2, Pause, PenLine, Play, RotateCcw,
  Settings2, Heart, Orbit, Sparkles, Trash2, TreePine, Upload, X, Hand, HandGrab, Pointer,
  Maximize, Minimize, Camera, MoveHorizontal, ScanLine, Mouse, Stars,
} from 'lucide-react'
import { dateCountdown, portraits, outfits, actions, localRead, localWrite, photoStorage } from './data'
import sheepLogo from './art/sheep.svg'
import { useSound } from './sound'
import { labels, useHands } from './hands'
import { useSparkles } from './sparkles'
import '@fontsource/great-vibes/latin-400.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/cormorant-garamond/latin-600-italic.css'
import './styles.css'

const lite=new URLSearchParams(location.search).has('lite')
const initialSettings={
  outfit:-1,action:'auto',
  particles:lite?1500:6000,sheep:lite?18:26,bells:lite?86:138,
  primary:'#ffd98a',accent:'#ff5964',bellColor:'#f2c14e',
}
const emptyHand={x:.5,y:.5,present:false,gesture:'idle'}
const storageKeys={name:'sheep-tree:name',message:'sheep-tree:message',removed:'sheep-tree:removed'}
let sceneModule
const loadScene=()=>sceneModule??=import('./scene')

function Countdown() {
  const [now,setNow]=useState(()=>new Date())
  useEffect(()=>{
    const timer=setInterval(()=>setNow(new Date()),1000)
    return ()=>clearInterval(timer)
  },[])
  const {festive,values}=dateCountdown(now)
  return <div className="countdown" aria-label="圣诞倒计时">
    <div className="countdown-label"><span/>{festive?'今天是圣诞节':'距离圣诞节'}<span/></div>
    <div className="countdown-digits">
      {values.map((value,index)=><div className="countdown-unit" key={index}>
        <strong>{String(value).padStart(2,'0')}</strong><span>{['天','时','分','秒'][index]}</span>
      </div>)}
    </div>
  </div>
}

function FileButton({ accept, multiple, onFiles, children, className='' }) {
  const input=useRef(null)
  return <>
    <button type="button" className={'secondary '+className} onClick={()=>input.current?.click()}>{children}</button>
    <input tabIndex={-1} hidden type="file" ref={input} accept={accept} multiple={multiple} onChange={event=>{
      onFiles(Array.from(event.target.files??[]))
      event.target.value=''
    }}/>
  </>
}

function Color({label,value,onChange}) {
  return <label className="color-control">
    <span>{label}</span>
    <input type="color" aria-label={label} value={value} onChange={e=>onChange(e.target.value)}/>
  </label>
}
function Range({label,value,min,max,step,onChange}) {
  const id=useId()
  return <div className="range-control">
    <span><label htmlFor={id}>{label}</label><output htmlFor={id}>{value.toLocaleString('zh-CN')}</output></span>
    <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={e=>onChange(Number(e.target.value))}/>
  </div>
}

function Settings({settings,setSettings,mode,setMode,sound,assemble}) {
  const set=(key,value)=>setSettings(previous=>({...previous,[key]:value}))
  return <>
    <section className="panel-section">
      <div className="picker-title">
        <h3>羊群换装</h3>
        <button className="mix" aria-pressed={settings.outfit===-1} onClick={()=>set('outfit',-1)}><Shuffle size={14}/> 缤纷混搭</button>
      </div>
      <div className="outfits">
        {outfits.map((name,i)=><button key={name} aria-pressed={settings.outfit===i} onClick={()=>set('outfit',i)}>
          <img src={portraits[i].url} alt=""/><span>{name}</span>
          {settings.outfit===i&&<i><Check size={14}/></i>}
        </button>)}
      </div>
      <div className="picker-title">
        <h3>羊群动作</h3>
        <button className="mix" aria-pressed={settings.action==='auto'} onClick={()=>set('action','auto')}><Sparkles size={14}/> 自由表演</button>
      </div>
      <div className="segmented" aria-label="羊群动作">
        {actions.map(([id,name])=>
          <button key={id} aria-pressed={settings.action===id} onClick={()=>set('action',id)}>{name}</button>)}
      </div>
    </section>
    <section className="panel-section">
      <h3>圣诞音乐</h3>
      <div className="track">
        <button type="button" className="track-play" aria-label={sound.playing?'暂停音乐':'播放音乐'} onClick={sound.toggle}>
          {sound.playing?<Pause size={17}/>:<Play size={17}/>}
        </button>
        <div className="track-meta"><span>当前曲目</span><strong title={sound.title}>{sound.title}</strong></div>
      </div>
      {sound.failed&&<p className="notice" role="status">曲目无法播放，请试试其他音频文件。</p>}
      <FileButton accept="audio/*" onFiles={files=>sound.upload(files[0])}><Upload size={15}/> 上传本地音乐</FileButton>
    </section>
    <section className="panel-section">
      <h3>展示模式</h3>
      <div className="segmented" aria-label="展示模式">
        <button onClick={()=>setMode('tree')} aria-pressed={mode==='tree'}><TreePine size={15}/> 圣诞树</button>
        <button onClick={()=>setMode('float')} aria-pressed={mode==='float'}><Sparkles size={15}/> 星光漂浮</button>
        <button onClick={()=>setMode('heart')} aria-pressed={mode==='heart'}><Heart size={15}/> 许愿爱心</button>
      </div>
      <button className="secondary replay" onClick={assemble}><Stars size={16}/> 重玩五次点亮</button>
    </section>
    <section className="panel-section">
      <h3>星光粒子</h3>
      <Range label="粒子数量" min={1000} max={10000} step={500} value={settings.particles} onChange={value=>set('particles',value)}/>
      <div className="colors">
        <Color label="主色" value={settings.primary} onChange={value=>set('primary',value)}/>
        <Color label="点缀色" value={settings.accent} onChange={value=>set('accent',value)}/>
      </div>
    </section>
    <section className="panel-section">
      <h3>小羊与彩球</h3>
      <Range label="小羊数量" min={0} max={60} step={1} value={settings.sheep} onChange={value=>set('sheep',value)}/>
      <Range label="彩球数量" min={0} max={600} step={1} value={settings.bells} onChange={value=>set('bells',value)}/>
      <Color label="彩球主色" value={settings.bellColor} onChange={value=>set('bellColor',value)}/>
    </section>
  </>
}

const titles={settings:'圣诞布置',gallery:'回忆相册',name:'祝福语',help:'玩法指南',hands:'手势互动'}
function Panel({kind,close,children}) {
  const ref=useRef(null)
  useEffect(()=>{
    const dialog=ref.current
    if(!dialog.open)dialog.showModal()
    return ()=>{if(dialog.open)dialog.close()}
  },[])
  return <dialog className="panel" ref={ref} aria-labelledby="panel-title"
    onCancel={event=>{event.preventDefault();close()}}
    onClick={event=>{if(event.target===event.currentTarget)close()}}>
    <div className="panel-inner">
      <header className="panel-heading">
        <h2 id="panel-title">{titles[kind]}</h2>
        <button type="button" className="icon-button" aria-label="关闭面板" onClick={close}><X size={19}/></button>
      </header>
      <div className="panel-content">{children}</div>
    </div>
  </dialog>
}

function BlessingForm({name,message,onSave,onClose}) {
  const [draftName,setDraftName]=useState(name)
  const [draftMessage,setDraftMessage]=useState(message)
  const field=useRef(null)
  useEffect(()=>{field.current?.focus()},[])
  const nextName=()=>draftName.trim().replace(/\s+/g,' ')
  const nextMessage=()=>draftMessage.trim().replace(/\s+/g,' ')||'圣诞快乐'
  const preview=(nextName()?nextName()+'，':'')+nextMessage()
  return <div className="blessing-form">
    <section className="panel-section">
      <h3>称呼（可留空）</h3>
      <input ref={field} className="text-field" value={draftName} maxLength={24}
        placeholder="输入名字" autoComplete="off" onChange={event=>setDraftName(event.target.value)}/>
      <h3 className="field-title">祝福语</h3>
      <textarea className="text-field" value={draftMessage} maxLength={60} rows={3}
        placeholder="圣诞快乐" onChange={event=>setDraftMessage(event.target.value)}/>
      <p className="name-preview">{preview}</p>
      <div className="name-actions">
        <button type="button" className="secondary" onClick={()=>{onSave({name:nextName(),message:nextMessage()});onClose()}}>
          保存祝福
        </button>
      </div>
    </section>
  </div>
}

function PhotoViewer({items,initial,close,wear}) {
  const ref=useRef(null), touch=useRef(null)
  const [index,setIndex]=useState(initial)
  const item=items[index]
  const move=step=>setIndex(i=>(i+step+items.length)%items.length)
  useEffect(()=>{
    const dialog=ref.current
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  return <dialog ref={ref} className="viewer" aria-label="查看照片"
    onClick={e=>{if(e.target===ref.current)close()}}
    onCancel={e=>{e.preventDefault();e.stopPropagation();close()}}
    onKeyDown={e=>{
      if(e.key==='ArrowLeft')move(-1)
      if(e.key==='ArrowRight')move(1)
    }}>
    <div className="viewer-shell">
      <header>
        <strong aria-live="polite">{item.name}</strong>
        <span>{index+1} / {items.length}</span>
        <button className="icon-button" aria-label="关闭照片" onClick={close}><X size={19}/></button>
      </header>
      <img src={item.url} alt={item.name}
        onTouchStart={e=>{touch.current=e.touches[0].clientX}}
        onTouchEnd={e=>{
          const dx=e.changedTouches[0].clientX-touch.current
          if(touch.current!=null && Math.abs(dx)>48)move(dx<0?1:-1)
          touch.current=null
        }}/>
      <footer>
        <button className="icon-button" aria-label="上一张" disabled={items.length<2} onClick={()=>move(-1)}><ChevronLeft/></button>
        {item.action?<button className="primary wear" onClick={()=>wear(item)}><Shirt size={16}/> 穿上同款</button>:<span>{item.default?'圣诞合影':'我的照片'}</span>}
        <button className="icon-button" aria-label="下一张" disabled={items.length<2} onClick={()=>move(1)}><ChevronRight/></button>
      </footer>
    </div>
  </dialog>
}

function Gallery({items,upload,remove,restore,notice,illustrations,setIllustrations,wear}) {
  const [opened,setOpened]=useState(null)
  const [managing,setManaging]=useState(false)
  const hidden=items.filter(item=>item.default).length<portraits.length
  return <div className="gallery-panel">
    <p>点开肖恩的单人照，试穿同款。你上传的照片会挂在树旁，只保存在当前浏览器。</p>
    <div className="gallery-tools">
      <FileButton accept="image/jpeg,image/png,image/webp" multiple onFiles={upload}><ImagePlus size={16}/> 上传照片</FileButton>
      {hidden&&<button className="restore" onClick={restore}>恢复默认照片</button>}
      <button className="secondary" aria-pressed={managing} onClick={()=>setManaging(!managing)}>{managing?'完成':'管理'}</button>
    </div>
    <label className="illustrations"><input type="checkbox" checked={illustrations} onChange={e=>setIllustrations(e.target.checked)}/> 在树旁展示肖恩的圣诞照</label>
    {notice&&<p className="notice" role="status">{notice}</p>}
    <div className="gallery-grid">
      {items.map(item=><figure className="gallery-tile" key={item.id}>
        <button className="photo-open" aria-label={'查看 '+item.name} onClick={()=>setOpened(item.id)}>
          <img src={item.url} alt={item.name} loading="lazy"/>
          <span>{item.name}</span>
        </button>
        {(managing||!item.default)&&<button type="button" className="remove-photo" aria-label={'删除 '+item.name} onClick={()=>remove(item)}><Trash2 size={15}/></button>}
      </figure>)}
    </div>
    {!items.length&&<p className="gallery-empty">相册里还没有照片。</p>}
    {opened&&<PhotoViewer initial={items.findIndex(item=>item.id===opened)} items={items} close={()=>setOpened(null)} wear={wear}/>}
  </div>
}

function Guide({start}) {
  return <div className="help-list">
    <img className="guide-lamb" src={portraits[6].url} alt=""/>
    {start?<p>开启摄像头后，面向镜头伸手。画面仅在本机识别，切到后台时相机会自动关闭。</p>:<>
      <p><Mouse/><span><strong>摸摸小羊</strong>轻点小羊让它跳起来，长按空白处放烟花。</span></p>
      <p><Shirt/><span><strong>换装和动作</strong>在「装扮」里搭配服装和动作。打开「相册」看单人照，也能直接穿上同款。</span></p>
      <p><MoveHorizontal/><span><strong>环绕与缩放</strong>拖动旋转，滚轮或双指缩放。点「回正」恢复初始视角。</span></p>
      <p><Orbit/><span><strong>巡游</strong>穿过树下的羊群，再绕树飞向星光。拖动画面或点「退出」返回。</span></p>
      <p><TreePine/><span><strong>点亮圣诞树</strong>在「装扮」里选「重玩五次点亮」，再轻点空白处五次。</span></p>
    </>}
    <p><ThumbsUp/><span><strong>竖起拇指</strong>每次点赞切换一套服装，放下再举起可以继续换。</span></p>
    <p><Hand/><span><strong>张开手掌</strong>放烟花，让小羊和星光飞向四周，握拳聚拢。</span></p>
    <p><Pointer/><span><strong>伸出食指</strong>左右划动，转动圣诞树。</span></p>
    <p><HandGrab/><span><strong>捏合拇指和食指</strong>对准小羊捏住带它飞，松手送它回家。</span></p>
    <p><Heart/><span><strong>比个耶</strong>伸出食指和中指，把星光变成跳动的爱心。</span></p>
    <p><ScanLine/><span><strong>双手缩放</strong>两手拉开看细节，靠近看全景。</span></p>
    {start&&<button className="primary" onClick={start}><Camera size={18}/> 打开摄像头</button>}
  </div>
}

function App() {
  const [name,setName]=useState(()=>localRead(storageKeys.name,''))
  const [message,setMessage]=useState(()=>localRead(storageKeys.message,'圣诞快乐'))
  const [panel,setPanel]=useState(null)
  const [mode,setMode]=useState('tree')
  const [settings,setSettings]=useState(initialSettings)
  const [status,setStatus]=useState('idle')
  const [remaining,setRemaining]=useState(5)
  const [touring,setTouring]=useState(false)
  const [full,setFull]=useState(false)
  const [error,setError]=useState(false)
  const [illustrations,setIllustrations]=useState(()=>localRead('sheep-tree:frames',false))
  const [removed,setRemoved]=useState(()=>localRead(storageKeys.removed,[]))
  const [uploads,setUploads]=useState([])
  const [notice,setNotice]=useState('')
  const view=useRef(null), world=useRef(null), hand=useRef(emptyHand), audio=useRef(0), photoUrls=useRef(new Set())
  const sound=useSound(audio)
  const hands=useHands(hand)
  const sparks=useSparkles(hand)
  const lastChange=useRef(-Infinity)
  useEffect(()=>{
    if(hands.gesture!=='thumb' || performance.now()-lastChange.current<950)return
    lastChange.current=performance.now()
    setSettings(current=>({...current,outfit:current.outfit>=outfits.length-1?-1:current.outfit+1}))
  },[hands.gesture])
  useEffect(()=>{
    const sync=()=>setFull(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange',sync)
    return ()=>document.removeEventListener('fullscreenchange',sync)
  },[])
  const photos=[...portraits.filter(item=>!removed.includes(item.id)),...uploads]
  const sceneSettings=useRef(null)
  sceneSettings.current={settings,photos:illustrations?photos:uploads,mode}


  useEffect(()=>{
    let cancelled=false
    photoStorage('getAll').then(items=>{
      if(cancelled)return
      setUploads(items.map(item=>{
        const url=URL.createObjectURL(item.blob)
        photoUrls.current.add(url)
        return {...item,url}
      }))
    }).catch(()=>{})
    return ()=>{
      cancelled=true
      for(const url of photoUrls.current)URL.revokeObjectURL(url)
      photoUrls.current.clear()
    }
  },[])

  useEffect(()=>{
    let cancelled=false
    loadScene().then(({createWorld})=>{
      if(cancelled)return
      const latest=sceneSettings.current
      world.current=createWorld(view.current,{
        lite,config:latest.settings,hand,audio,onStatus:setStatus,
        onSpark:sparks.emit,onTour:setTouring,onRemaining:setRemaining,
      })
      world.current.photos(latest.photos)
      world.current.setMode(latest.mode)
    }).catch(error=>{
      if(cancelled)return
      console.error(error)
      setError(true)
    })
    return ()=>{cancelled=true;world.current?.dispose();world.current=null}
  },[])
  useEffect(()=>{world.current?.config(settings)},[settings])
  useEffect(()=>{world.current?.setMode(mode)},[mode])
  useEffect(()=>{localWrite('sheep-tree:frames',illustrations)},[illustrations])
  useEffect(()=>{world.current?.photos(illustrations?photos:uploads)},[uploads,removed,illustrations])

  async function uploadPhotos(files) {
    const valid=files.filter(file=>['image/jpeg','image/png','image/webp'].includes(file.type)
      ||(!file.type&&/\.(jpe?g|png|webp)$/i.test(file.name)))
    if(!valid.length){if(files.length)setNotice('请选择 JPG、PNG 或 WEBP 格式的照片。');return}
    const results=await Promise.all(valid.map(async file=>{
      const preview=URL.createObjectURL(file)
      try{
        const image=new Image()
        image.src=preview
        await image.decode()
      }catch{
        URL.revokeObjectURL(preview)
        return null
      }
      const record={id:crypto.randomUUID?.()??Date.now()+'-'+Math.random().toString(36).slice(2),name:file.name,blob:file}
      let persisted=true
      try{await photoStorage('put',record)}catch{persisted=false}
      photoUrls.current.add(preview)
      return {...record,url:preview,persisted}
    }))
    const pictures=results.filter(Boolean)
    setUploads(current=>[...current,...pictures])
    setNotice(pictures.length!==files.length?'部分文件无法作为照片读取。':pictures.some(item=>!item.persisted)?'浏览器未能保存部分照片，刷新后可能丢失。':'')
  }
  async function deletePhoto(item) {
    if(item.default) {
      setRemoved(current=>{
        const next=[...current,item.id]
        localWrite(storageKeys.removed,next)
        return next
      })
      return
    }
    if(item.persisted!==false) {
      try{await photoStorage('delete',item.id)}
      catch{setNotice('照片未能删除，请重试。');return}
    }
    setUploads(current=>current.filter(photo=>photo.id!==item.id))
    photoUrls.current.delete(item.url)
    URL.revokeObjectURL(item.url)
  }
  function wear(item) {
    setSettings(current=>({...current,outfit:item.outfit,action:item.action,sheep:current.sheep||initialSettings.sheep}))
    setPanel(null)
    setMode('tree')
    world.current?.reset()
  }
  function restore() {
    setRemoved([])
    localWrite(storageKeys.removed,[])
  }
  function saveBlessing(next) {
    const value=(next.name||'').trim().replace(/\s+/g,' ')
    const wish=(next.message||'').trim().replace(/\s+/g,' ')||'圣诞快乐'
    setName(value)
    setMessage(wish)
    localWrite(storageKeys.name,value)
    localWrite(storageKeys.message,wish)
  }
  const wishLine=name?`${name}，${message}`:message
  const cameraOn=hands.state!=='off'
  const reset=()=>{setMode('tree');world.current?.reset()}
  return <div className="app" data-lite={lite} data-touring={touring} data-magic={status==='burst'||status==='heart'||mode==='float'}>
    <audio ref={sound.element} preload="none" loop/>
    <div className="world" ref={view}/>
    <canvas className="sparkles" ref={sparks.canvas} aria-hidden="true"/>
    <div className="scene-shade" aria-hidden="true"/>
    <header className="topbar">
      <div className="brand">
        <img className="brand-icon" src={sheepLogo} alt=""/>
        <span>Flock <em>Noël</em></span>
      </div>
      <div className="header-actions">
        <button type="button" className="icon-button" aria-label={sound.playing?'暂停音乐':'播放音乐'} title={sound.playing?'暂停音乐':'播放音乐'} onClick={sound.toggle} aria-pressed={sound.playing}>
          {sound.playing?<Pause/>:<Music2/>}
        </button>
        <button className="icon-button" title="玩法指南" aria-label="玩法指南" onClick={()=>setPanel('help')}><CircleHelp/></button>
        {document.fullscreenEnabled&&<button className="icon-button" title={full?'退出全屏':'全屏欣赏'} aria-label={full?'退出全屏':'全屏欣赏'} onClick={()=>full?document.exitFullscreen():document.documentElement.requestFullscreen()}>{full?<Minimize/>:<Maximize/>}</button>}
      </div>
    </header>
    <main className="hero" inert={touring}>
      <h1 lang="en"><span>Merry</span> <span>Christmas</span></h1>
      <div className="wish">
        <button className="edit" title="编辑祝福" aria-label="编辑祝福" onClick={()=>setPanel('name')}>
          <span>{wishLine}</span><PenLine size={13}/>
        </button>
      </div>
      <button className="primary gesture" aria-pressed={cameraOn} onClick={()=>cameraOn?hands.stop():setPanel('hands')}>
        {cameraOn?<X size={19}/>:<Hand size={19}/>}
        {cameraOn?'关闭手势':'开启手势互动'}
      </button>
    </main>
    {status==='heart'&&<div className="dedication"><span>For you</span><strong>{wishLine}</strong></div>}
    <div className="camera" hidden={!cameraOn}>
      <video ref={hands.video} muted autoPlay playsInline/>
      <span role="status">{hands.state==='permission'?'等待相机授权…':hands.state==='loading'?'正在准备手势…':labels[hands.gesture]}</span>
      <button aria-label="关闭摄像头" onClick={hands.stop}><X size={14}/></button>
    </div>
    <footer className="footer">
      <Countdown/>
      <nav className="dock" aria-label="场景工具">
        <button onClick={()=>setPanel('settings')}><Settings2/><span>装扮</span></button>
        <button onClick={()=>setPanel('gallery')}><Images/><span>相册</span></button>
        <button data-active={status==='burst'} onClick={()=>{setMode('tree');world.current?.burst()}}><Sparkles/><span>绽放</span></button>
        <button onClick={()=>{hands.stop();setMode('tree');world.current?.tour()}} aria-pressed={touring}><Orbit/><span>{touring?'退出':'巡游'}</span></button>
        <button onClick={reset}><RotateCcw/><span>回正</span></button>
      </nav>
      <div className="hints"><Mouse size={16}/><span>拖动旋转 · 滚轮缩放</span></div>
    </footer>
    {status==='assemble'&&<div className="toast">再点 {remaining} 次，点亮圣诞树</div>}
    {hands.error&&<div className="toast" role="alert">{hands.error}<button aria-label="关闭提示" onClick={hands.dismiss}><X size={16}/></button></div>}
    {error&&<div className="toast" role="alert"><Aperture size={21}/> 当前设备无法打开 3D 场景。<a href="?lite">试用轻量模式</a></div>}
    {panel&&<Panel key={panel} kind={panel} close={()=>setPanel(null)}>
      {panel==='settings'&&<Settings settings={settings} setSettings={setSettings} mode={mode} setMode={setMode} sound={sound}
        assemble={()=>{setPanel(null);setMode('tree');world.current?.assemble()}}/>}
      {panel==='gallery'&&<Gallery items={photos} wear={wear} restore={restore} illustrations={illustrations} setIllustrations={setIllustrations} upload={uploadPhotos} remove={deletePhoto} notice={notice}/>}
      {panel==='name'&&<BlessingForm name={name} message={message} onSave={saveBlessing} onClose={()=>setPanel(null)}/>}
      {panel==='help'&&<Guide/>}
      {panel==='hands'&&<Guide start={()=>{setPanel(null);hands.start()}}/>}
    </Panel>}
  </div>
}
createRoot(document.getElementById('root')).render(<App/>)
