const database = 'christmas-sheep-tree'
const store = 'gallery'
export function photoStorage(action, value) {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(database,1)
    request.onupgradeneeded=()=>{
      if(!request.result.objectStoreNames.contains(store))request.result.createObjectStore(store,{keyPath:'id'})
    }
    request.onerror=()=>reject(request.error)
    request.onsuccess=()=>{
      const db=request.result
      const tx=db.transaction(store,action==='getAll'?'readonly':'readwrite')
      const table=tx.objectStore(store)
      const result=action==='getAll'?table.getAll():table[action](value)
      tx.oncomplete=()=>{ db.close(); resolve(result.result) }
      tx.onabort=tx.onerror=()=>{ db.close(); reject(tx.error??result.error) }
    }
  })
}

const pictures=import.meta.glob('./art/noel-*.webp',{eager:true,import:'default'})
export const outfits=['原味羊毛','圣诞红装','森林精灵','雪花毛衣','莓果耳罩','星夜礼服']
export const actions=[
  ['run','奔跑'],['wave','挥手'],['jump','飞跃'],
  ['skate','滑冰'],['dance','跳舞'],['salute','敬礼'],
]
export const portraits=[
  ['踏雪出发','run'],['圣诞来信','wave'],['精灵起飞','jump'],
  ['冰上圆舞曲','skate'],['莓果派对','dance'],['绅士登场','salute'],
  ['暖冬合影'],['一起追星'],
].map(([name,action],i)=>({
  id:'noel-'+i,slot:i,name,action,outfit:i<outfits.length?i:-1,
  url:pictures['./art/noel-'+i+'.webp'],default:true,
}))

export function localRead(key,fallback) {
  try { return JSON.parse(localStorage.getItem(key))??fallback }
  catch { return fallback }
}
export function localWrite(key,value) {
  try { localStorage.setItem(key,JSON.stringify(value)) } catch {}
}

export function dateCountdown(now) {
  const y=now.getFullYear()
  const holiday=new Date(y,11,25)
  const festive=now>=holiday && now<new Date(y,11,26)
  if(now>=new Date(y,11,26))holiday.setFullYear(y+1)
  const seconds=Math.max(0,Math.ceil((holiday-now)/1000))
  return { festive, values:[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60] }
}
