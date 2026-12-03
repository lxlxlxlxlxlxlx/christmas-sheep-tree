import { useEffect, useId, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Aperture, CircleHelp, ImagePlus, Images, Mouse, Music2, Pause, PenLine, Play,
  Settings2, Snowflake, Sparkles, Trash2, TreePine, Upload, X,
} from 'lucide-react'
import { dateCountdown, defaultPhotos, localRead, localWrite, photoStorage } from './data'
import { useSound } from './sound'
import { Intro } from './intro'
import './styles.css'

const lite=new URLSearchParams(location.search).has('lite')
const initialSettings={
  particles:lite?1500:6000,sheep:lite?64:120,bells:lite?70:160,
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

function Settings({settings,setSettings,mode,setMode,sound}) {
  const set=(key,value)=>setSettings(previous=>({...previous,[key]:value}))
  return <>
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
      </div>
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
      <Range label="小羊数量" min={0} max={600} step={1} value={settings.sheep} onChange={value=>set('sheep',value)}/>
      <Range label="彩球数量" min={0} max={600} step={1} value={settings.bells} onChange={value=>set('bells',value)}/>
      <Color label="彩球主色" value={settings.bellColor} onChange={value=>set('bellColor',value)}/>
    </section>
  </>
}

const titles={settings:'圣诞布置',gallery:'回忆相册',name:'祝福语',help:'操作指南'}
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

function Gallery({items,upload,remove,notice}) {
  return <div className="gallery-panel">
    <p>添加照片后，相框会出现在树旁。轻点相框会翻转，然后碎成星光。照片只保存在当前浏览器。</p>
    <FileButton accept="image/jpeg,image/png,image/webp" multiple onFiles={upload}><ImagePlus size={16}/> 上传照片</FileButton>
    {notice&&<p className="notice" role="status">{notice}</p>}
    <div className="gallery-grid">
      {items.map(item=><figure className="gallery-tile" key={item.id}>
        <img src={item.url} alt={item.name} loading="lazy"/>
        <button type="button" className="remove-photo" aria-label={'删除 '+item.name} onClick={()=>remove(item)}><Trash2 size={15}/></button>
      </figure>)}
    </div>
    {!items.length&&<p className="gallery-empty">相册里还没有照片。</p>}
  </div>
}

function Help() {
  return <div className="help-list">
    <p><Mouse size={19}/><span><strong>组装圣诞树</strong>轻点画面，星光会绽开再逐层聚成树。点满五次后，镜头开始环绕。</span></p>
    <p><Sparkles size={19}/><span><strong>按住绽放</strong>按住画面让星光与小羊散开，松手后回到当前进度。</span></p>
    <p><Images size={19}/><span><strong>相框</strong>轻点相框可翻转拉近，转完后碎成粒子。</span></p>
    <p><TreePine size={19}/><span><strong>旋转和缩放</strong>拖动画面旋转，滚轮或双指缩放。</span></p>
  </div>
}

function App() {
  const [intro,setIntro]=useState(true)
  const [revealing,setRevealing]=useState(false)
  const [name,setName]=useState(()=>localRead(storageKeys.name,''))
  const [message,setMessage]=useState(()=>localRead(storageKeys.message,'圣诞快乐'))
  const [panel,setPanel]=useState(null)
  const [mode,setMode]=useState('tree')
  const [settings,setSettings]=useState(initialSettings)
  const [status,setStatus]=useState('idle')
  const [build,setBuild]=useState({step:0,total:5,orbit:false})
  const [error,setError]=useState(false)
  const [defaults]=useState(defaultPhotos)
  const [removed,setRemoved]=useState(()=>localRead(storageKeys.removed,[]))
  const [uploads,setUploads]=useState([])
  const [notice,setNotice]=useState('')
  const view=useRef(null), world=useRef(null), hand=useRef(emptyHand), audio=useRef(0), photoUrls=useRef(new Set())
  const sound=useSound(audio)
  const photos=[...defaults.filter(item=>!removed.includes(item.id)),...uploads]
  const sceneSettings=useRef(null)
  sceneSettings.current={settings,photos,mode}

  useEffect(()=>{loadScene().catch(()=>{})},[])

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
    if(!revealing)return
    let cancelled=false
    loadScene().then(({createWorld})=>{
      if(cancelled)return
      const latest=sceneSettings.current
      world.current=createWorld(view.current,{
        lite,config:latest.settings,hand,audio,onStatus:setStatus,
        onBuild:(step,total,orbit)=>setBuild({step,total,orbit}),
      })
      world.current.photos(latest.photos)
      world.current.setMode(latest.mode)
    }).catch(error=>{
      if(cancelled)return
      console.error(error)
      setError(true)
    })
    return ()=>{cancelled=true;world.current?.dispose();world.current=null}
  },[revealing])
  useEffect(()=>{world.current?.config(settings)},[settings])
  useEffect(()=>{world.current?.setMode(mode)},[mode])
  useEffect(()=>{world.current?.photos(photos)},[defaults,removed,uploads])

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
  function saveBlessing(next) {
    const value=(next.name||'').trim().replace(/\s+/g,' ')
    const wish=(next.message||'').trim().replace(/\s+/g,' ')||'圣诞快乐'
    setName(value)
    setMessage(wish)
    localWrite(storageKeys.name,value)
    localWrite(storageKeys.message,wish)
  }
  const gestureLabel=build.orbit?'环绕观赏':status==='burst'?'绽放':`组装 ${build.step}/${build.total}`
  const wishLine=name?`${name}，${message}`:message
  return <div className="app" data-lite={lite}>
    <audio ref={sound.element} preload="none"/>
    <div className="world" ref={view}/>
    {revealing&&<>
      <div className="scene-shade" aria-hidden="true"/>
      <header className="topbar">
        <div className="brand"><div className="brand-icon"><Snowflake size={23} strokeWidth={1.35}/></div><span>Flock <em>Noël</em></span></div>
        <div className="header-actions">
          <div className="status" data-active={status==='burst'||build.orbit} aria-live="polite">
            <span className="status-dot"/><span>{mode==='tree'?'圣诞树':'星光漂浮'}</span><i/><span>{gestureLabel}</span>{lite&&<small>LITE</small>}
          </div>
          <button type="button" className="icon-button music-toggle" aria-label={sound.playing?'暂停音乐':'播放音乐'}
            title={sound.title} onClick={sound.toggle} aria-pressed={sound.playing}>
            {sound.playing?<Pause size={17}/>:<Music2 size={19}/>}
          </button>
        </div>
      </header>
      <main className="hero">
        <div className="hero-copy">
          <h1 lang="en">Merry <em>Christmas</em></h1>
          <p className={'hero-wish'+(name?' is-personal':'')}>{wishLine}</p>
          <div className="hero-actions">
            <Countdown/>
            <button type="button" className="name-button" onClick={()=>setPanel('name')}>
              <PenLine size={13}/>{name?'编辑祝福':'定制祝福'}
            </button>
          </div>
          <p className="build-hint">
            {build.orbit?'圣诞树已点亮，镜头正在环绕。按住画面可再次绽放。':`轻点画面组装羊群圣诞树（${build.step}/${build.total}）`}
          </p>
        </div>
      </main>
      <nav className="dock" aria-label="场景工具">
        <button onClick={()=>setPanel('settings')}><Settings2 size={20}/><span>圣诞布置</span></button>
        <button onClick={()=>setPanel('gallery')}><Images size={20}/><span>回忆相册</span></button>
        <button onClick={()=>setPanel('help')}><CircleHelp size={20}/><span>操作指南</span></button>
      </nav>
      <footer className="footer">
        <div className="quick-hints">
          <span><Mouse size={15}/><span className="mouse-text">拖动旋转 · 滚轮缩放</span><span className="touch-text">拖动旋转 · 双指缩放</span></span>
          <i/>
          <span><Sparkles size={15}/>轻点组装 · 按住绽放</span>
        </div>
      </footer>
      {error&&<div className="world-error" role="alert"><Aperture size={21}/> 当前设备无法打开 3D 场景。请检查浏览器的 WebGL 支持。<a href="?lite">试用轻量模式</a></div>}
      {panel&&<Panel key={panel} kind={panel} close={()=>setPanel(null)}>
        {panel==='settings'&&<Settings settings={settings} setSettings={setSettings} mode={mode} setMode={setMode} sound={sound}/>}
        {panel==='gallery'&&<Gallery items={photos} upload={uploadPhotos} remove={deletePhoto} notice={notice}/>}
        {panel==='name'&&<BlessingForm name={name} message={message} onSave={saveBlessing} onClose={()=>setPanel(null)}/>}
        {panel==='help'&&<Help/>}
      </Panel>}
    </>}
    {intro&&<Intro name={name} message={message} onReveal={()=>setRevealing(true)} onFinish={()=>setIntro(false)}/>}
  </div>
}
createRoot(document.getElementById('root')).render(<App/>)
