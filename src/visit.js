import {useEffect,useState} from 'react'
import {table,renewVisit} from './cloud'

const idleLimit=2*60*60*1000
export function token(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')}
const key=name=>'ambar-cloud-'+table+'-'+name
function read(name,fallback){
 try{return JSON.parse(localStorage.getItem(key(name)))??fallback}
 catch{return fallback}
}
function write(name,value){localStorage.setItem(key(name),JSON.stringify(value))}
function valid(visit,now){
 return visit?.id && Number.isFinite(visit.last) && visit.last<=now && now-visit.last<idleLimit
}
function currentVisit(){
 const now=Date.now(),prior=read('visit',null)
 if(valid(prior,now))return prior
 // Antes de esta versión no había reloj local. Supabase filtra los comprobantes antiguos.
 for(const name of ['cart','note','intent','orders']){
  if(!prior&&name==='orders')continue
  localStorage.removeItem(key(name))
 }
 const next={id:token(),last:now}
 write('visit',next)
 return next
}

export function useVisit(){
 const [id,setId]=useState(()=>currentVisit().id)
 useEffect(()=>{
  let expiry,flush,lastSent=0
  const sync=()=>{
   clearTimeout(expiry)
   const visit=currentVisit()
   if(visit.id!==id){setId(visit.id);return}
   expiry=setTimeout(sync,Math.max(0,visit.last+idleLimit-Date.now()))
  }
  function notify(){
   const visit=read('visit',null)
   if(visit?.id!==id||!valid(visit,Date.now()))return
   const tokens=read('orders',[])
   if(!tokens.length)return
   lastSent=Date.now()
   renewVisit(tokens).catch(()=>{lastSent=0})
  }
  function interact(event){
   if(!event.isTrusted)return
   const now=Date.now(),visit=read('visit',null)
   if(!valid(visit,now)||visit.id!==id){
    // Impide enviar un carrito viejo al volver de una pestaña suspendida.
    event.stopImmediatePropagation()
    if(event.cancelable)event.preventDefault()
    sync()
    return
   }
   write('visit',{id,last:now})
   clearTimeout(expiry)
   expiry=setTimeout(sync,idleLimit)
   clearTimeout(flush)
   if(now-lastSent>=5000)notify()
   else flush=setTimeout(notify,750)
  }
  const otherTab=e=>{if(e.key===key('visit')||e.key===null)sync()}
  const events=['pointerdown','click','keydown','input','wheel','touchmove']
  events.forEach(name=>window.addEventListener(name,interact,{capture:true,passive:name==='wheel'||name==='touchmove'}))
  window.addEventListener('storage',otherTab)
  window.addEventListener('pageshow',sync)
  document.addEventListener('visibilitychange',sync)
  sync()
  return ()=>{
   clearTimeout(expiry)
   clearTimeout(flush)
   events.forEach(name=>window.removeEventListener(name,interact,true))
   window.removeEventListener('storage',otherTab)
   window.removeEventListener('pageshow',sync)
   document.removeEventListener('visibilitychange',sync)
  }
 },[id])
 function isCurrent(){
  const visit=read('visit',null)
  return visit?.id===id&&valid(visit,Date.now())
 }
 return {id,stored:(name,fallback)=>isCurrent()?read(name,fallback):fallback,
  save:(name,value)=>{if(isCurrent())write(name,value)}}
}
