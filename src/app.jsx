import React,{useState as state,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Theme} from '@astryxdesign/core/theme'
import {neutralTheme} from '@astryxdesign/theme-neutral/built'
import {Stack} from '@astryxdesign/core/Stack'
import {Button} from '@astryxdesign/core/Button'
import '@astryxdesign/core/astryx.css'
import '@astryxdesign/theme-neutral/theme.css'
import '@fontsource/lilita-one/latin-400.css'
import './app.css'
import './controls.css'
import {ArrowUpRight} from 'lucide-react'
import {Armchair,ReceiptText,ShoppingBag,Sandwich,CupSoda,IceCreamBowl,LayoutGrid,ChefHat,Clock3,Check,CheckCheck,CircleCheck,BellRing,Volume2,VolumeX,QrCode,ClipboardList,History,Flame,Trash2,CookingPot,HandPlatter,Search,Minus,Plus,X,ArrowRight,ChevronRight,TriangleAlert,MapPin,ClipboardCheck,Utensils,Download,RefreshCw} from 'lucide-react'
import {api,staff,table,base,photoUrl} from './cloud'
import {Gate,ProductEditor,Inventory} from './controls'
const stages=['Recibido','En preparación','Listo para servir','Entregado','Cancelado']
const fmt=n=>String(n).padStart(2,'0'),money=n=>'$'+n.toLocaleString('es-MX')
const price=items=>items.reduce((a,p)=>a+p.qty*p.price,0)
const key=s=>'ambar-cloud-'+table+'-'+s
const stored=(s,fallback)=>{try{return JSON.parse(localStorage.getItem(key(s)))??fallback}catch{return fallback}}
function save(s,v){localStorage.setItem(key(s),JSON.stringify(v))}
function token(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')}
function useFeed(load,delay){
 const [data,set]=state(null),[offline,off]=state(false),version=useRef(0),inFlight=useRef(false)
 async function refresh(){
  const v=++version.current;inFlight.current=true
  try{const r=await load();if(v===version.current){set(r);off(false)}}catch{if(v===version.current)off(true)}finally{if(v===version.current)inFlight.current=false}
 }
 useEffect(()=>{refresh();let id=setInterval(()=>{if(!inFlight.current&&(!document.hidden||staff))refresh()},delay);window.addEventListener('online',refresh);return()=>{clearInterval(id);window.removeEventListener('online',refresh)}},[])
 return [data,refresh,offline]
}
function Btn({children,onClick,kind='',disabled=false,label}){
 return <Button className={'btn '+kind} label={label||children} isDisabled={disabled} onClick={onClick}><span className="btnInner">{children}</span></Button>
}
function Brand(){return <div className="brand"><img src="./logo.svg" alt=""/><span>Carnitas <b>Ámbar</b></span></div>}
function Row({children,cls='',align='center',justify='start',gap=2}){return <Stack direction="horizontal" gap={gap} hAlign={justify} vAlign={align} className={cls}>{children}</Stack>}
function Alert({message}){return message?<div className="alert" role="alert"><TriangleAlert size={18}/>{message}</div>:null}
function Modal({title,close,children}){
 const ref=useRef(null)
 useEffect(()=>{const d=ref.current;d.showModal();document.body.style.overflow='hidden';return()=>{d.close();document.body.style.overflow=''}},[])
 return <dialog aria-label={title} ref={ref} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}><div className="sheet">
 <Row justify="between" cls="modalhead"><h2>{title}</h2><button className="round" aria-label="Cerrar" onClick={close}><X/></button></Row>{children}</div></dialog>
}
function Photo({id,image}){
 const [failed,setFailed]=state('')
 if(image&&image!==failed)return <div className="photo uploaded"><img src={photoUrl(image)} alt="" onError={()=>setFailed(image)}/></div>
 return <div className="photo" aria-hidden="true" style={{backgroundPosition:(.5+id%4*33)+'% '+(.5+Math.floor(id/4)*49.5)+'%'}}/>}
function Qty({n,set,min=0}){return <div className="qty"><button aria-label="Quitar una unidad" disabled={n<=min} onClick={()=>set(n-1)}>{n===1&&!min?<Trash2 size={16}/>:<Minus size={17}/>}</button><b>{n}</b><button aria-label="Agregar una unidad" disabled={n>=30} onClick={()=>set(n+1)}><Plus size={17}/></button></div>}
function Product({p,done}){
 const [n,set]=state(p.qty||1),[comment,write]=state(p.comment||'')
 const options=p.cat==='Tacos'?['Sin cebolla','Sin cilantro','Salsa aparte']:p.cat==='Bebidas'?['Sin hielo']:[]
 return <Stack gap={4}><div className="widephoto"><Photo id={p.photo??p.id} image={p.image}/></div>
 <p>{p.desc}</p>
 <label>Indicaciones para cocina <small>(opcional)</small>
 <textarea value={comment} onChange={e=>write(e.target.value)} maxLength={150} placeholder="¿Cómo lo quieres?"/></label>
 {options.length>0&&<div className="picks">{options.map(s=><button key={s} aria-pressed={comment.includes(s)} onClick={()=>write((comment.includes(s)?comment.split(', ').filter(v=>v!==s):[comment,s].filter(Boolean)).join(', ').slice(0,150))}>{s}</button>)}</div>}
 <Row cls="productaction" gap={3}><Qty n={n} set={set} min={1}/><Btn kind="red grow" onClick={()=>done({...p,qty:n,comment:comment.trim()})}>{(p.qty?'Guardar':'Agregar')+' · '+money(p.price*n)}</Btn></Row>
 </Stack>
}
function Taco(){return <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M2 18C2 2 19 1 22 18H2ZM7 18Q8 8 14 7M4 11Q2 8 6 8Q6 4 10 6M14 12h.1M17 15h.1M12 15h.1"/></svg>}
const cats=[['Todo',LayoutGrid],['Tacos',Taco],['Antojitos',Sandwich],['Para compartir',HandPlatter],['Bebidas',CupSoda],['Postres',IceCreamBowl]]
function Hero({products}){const lowest=Math.min(...(products||[]).filter(p=>p.cat==='Tacos'&&p.available).map(p=>p.price))
 return <section className="hero" aria-label="¡Hoy tocan tacos!">
 <div className="rays"/><img className="happy" src="./hoy.svg" alt="¡Hoy tocan tacos!"/><img className="dish" src="./tacos.png" alt="Tacos de carnitas con limón"/>
 <svg className="accents" viewBox="0 0 1160 260" preserveAspectRatio="none" aria-hidden="true"><g fill="#dc2519"><path d="M71 74Q26 77 31 86Q35 93 71 74M73 64Q27 36 28 51Q30 60 73 64M78 58Q62 12 56 27Q54 35 78 58"/><path transform="translate(1156 201) rotate(180)" d="M71 74Q26 77 31 86Q35 93 71 74M73 64Q27 36 28 51Q30 60 73 64M78 58Q62 12 56 27Q54 35 78 58"/></g>
 {[[513,97,1],[109,219,.6],[1062,50,.72],[570,190,.7],[695,37,.5],[926,233,.75]].map(([x,y,s],i)=><path key={x} fill={i<3?'#241713':'#fff9ed'} transform={'translate('+x+' '+y+') scale('+s+')'} d="M0 -19Q2 -2 17 0Q2 2 0 19Q-2 2 -17 0Q-2 -2 0 -19"/>)}</svg>
 {Number.isFinite(lowest)&&<div className="sticker"><span>DESDE</span><b>{money(lowest)}</b></div>}
 </section>}
const plain=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const reviewUrl='https://search.google.com/local/writereview?placeid=ChIJUXygPgC10YURJF_iwgJVt44'
function ReviewLink(){
 return <section className="reviewCard">
  <div className="reviewIntro">
   <svg className="reviewStar" viewBox="0 0 78 72" aria-hidden="true">
    <g transform="rotate(-12 39 36)" strokeLinejoin="round">
     <path fill="#281a14" stroke="#281a14" strokeWidth="6" transform="translate(1 3)" d="M39 8 48 26 68 29 53 43 57 62 39 53 21 62 25 43 10 29 30 26Z"/>
     <path fill="#ffb320" stroke="#fff" strokeWidth="5" d="M39 8 48 26 68 29 53 43 57 62 39 53 21 62 25 43 10 29 30 26Z"/>
     <path d="M30 33v4m17-4v4m-14 5q6 6 12 0" fill="none" stroke="#281a14" strokeWidth="3.3" strokeLinecap="round"/>
    </g>
    <path fill="#d92b1c" d="M53 12Q55 -2 60 2T53 12M59 15Q71 3 73 9T59 15M12 26Q-2 27 1 21T12 26M15 20Q2 12 8 10T15 20"/>
   </svg>
   <div className="reviewText"><strong>¿Qué tal tu visita?</strong><span>Tu opinión nos ayuda a mejorar.</span></div>
  </div>
  <a className="reviewLink" href={reviewUrl} target="_blank" rel="noopener noreferrer">
   <svg className="reviewGoogle" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285f4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.33v2.76h3.57c2.09-1.92 3.27-4.75 3.27-8.1Z"/>
    <path fill="#34a853" d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.57-2.76c-.98.66-2.23 1.05-3.71 1.05-2.86 0-5.29-1.93-6.16-4.53H2.15v2.84A11 11 0 0 0 12 23Z"/>
    <path fill="#fbbc05" d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.15a11 11 0 0 0 0 9.9Z"/>
    <path fill="#ea4335" d="M12 5.36c1.62 0 3.07.56 4.21 1.65l3.15-3.15A10.55 10.55 0 0 0 12 1a11 11 0 0 0-9.85 6.05l3.69 2.84C6.71 7.29 9.14 5.36 12 5.36Z"/>
   </svg>
   Dejar reseña en Google Maps
   <ArrowUpRight aria-hidden="true" size={20} strokeWidth={2.6}/>
  </a>
 </section>
}
function Customer(){
 const [cat,choose]=state('Todo'),[query,search]=state(''),[modal,open]=state(null),[cart,setCart]=state(()=>stored('cart',[])),[note,write]=state(()=>stored('note','')),[sending,busy]=state(false),[error,warn]=state('')
 const [menu,update,offline]=useFeed(()=>api('menu'),5000)
 const [orders,track,disconnected]=useFeed(()=>{const tokens=stored('orders',[]);return tokens.length?api('seguir',{tokens}):[]},2200)
 const active=orders?.filter(o=>o.stage<3)||[]
 const delivered=orders?.[0]?.stage===3
 const products=menu?.products.filter(p=>(cat==='Todo'||cat===p.cat)&&plain(p.name+' '+p.desc).includes(plain(query.trim())))||[]
 const count=cart.reduce((a,p)=>a+p.qty,0)
 const latest=p=>menu?.products.find(v=>v.id===p.id)
 const changed=p=>latest(p)&&(latest(p).name!==p.name||latest(p).price!==p.price)
 const closed=p=>menu&&(!latest(p)?.available||changed(p))
 function change(items){setCart(items);save('cart',items);warn('')}
 function add(p){
 const idx=cart.findIndex(c=>c.id===p.id&&c.name===p.name&&c.comment===p.comment&&p.price===c.price&&c.qty+p.qty<=30)
 change(idx===-1?[...cart,p]:cart.map((c,i)=>idx===i?{...c,qty:c.qty+p.qty}:c))
 }
 function close(){if(!sending){open(null);warn('')}}
 async function submit(){
 if(!cart.length||sending)return
 busy(true);warn('')
 const signature=JSON.stringify([cart,note]),prev=stored('intent',{}),id=prev.signature===signature?prev.id:token()
 save('intent',{signature,id})
 try{
 await api('pedir',{table,items:cart.map(({id,name,price,qty,comment})=>({id,name,price,qty,comment})),note,token:id})
 save('orders',[id,...stored('orders',[]).filter(x=>x!==id)].slice(0,20))
 save('intent',{});change([]);write('');save('note','');await track();open('orders')
 }catch(e){warn(e.message.startsWith('Failed')||e.name==='TimeoutError'?'No se confirmó el envío. Reintenta con la misma orden.':e.message);update()}
 finally{busy(false)}
 }
 const showCart=()=>open('cart')
 return <><header><div className="shell head"><Brand/><div className="spacer"/>
 <button className="myorders" aria-label="Mis pedidos" onClick={()=>open('orders')}><ReceiptText size={20}/><span>Mis pedidos</span>{active.length>0&&<b>{active.length}</b>}</button>
 <div className="table"><Armchair size={19}/>Mesa {fmt(table)}</div>
 <button className="bag" aria-label="Mi pedido" onClick={showCart}><ShoppingBag size={19}/><span>Mi pedido</span><b>{count}</b></button>
 </div></header>
 <main className="shell customer">
 <Alert message={offline||disconnected?'Sin conexión con la taquería. Intentando reconectar…':''}/>
 <Hero products={menu?.products}/>
 {delivered&&!active.length&&<ReviewLink/>}
 {active.length>0&&<button className="statusStrip" onClick={()=>open('orders')}><Clock3 size={19}/> Pedido #{fmt(active[0].id)} · {stages[active[0].stage]}<ChevronRight size={18}/></button>}
 <div className="menutop"><h1>Nuestro menú</h1><div className="search"><Search size={19}/><input aria-label="Buscar en el menú" value={query} onChange={e=>search(e.target.value)} placeholder="Buscar en el menú"/>{query&&<button aria-label="Limpiar búsqueda" onClick={()=>search('')}><X size={18}/></button>}</div></div>
 <nav className="filters" aria-label="Categorías">{cats.map(([c,I])=><button key={c} aria-pressed={cat===c} onClick={()=>choose(c)}><I size={19}/>{c}</button>)}</nav>
 <div className="grid">{products.map(p=><article key={p.id} className={'product '+(!p.available?'sold':'')}>
 <button disabled={!p.available} className="details" onClick={()=>open({p})}><Photo id={p.photo??p.id} image={p.image}/>
 {(!p.available||p.id===0)&&<span className="flag">{p.available?<><Flame size={14} fill="currentColor"/>Favorito</>:'Agotado'}</span>}
 <div className="info"><h3>{p.name}</h3><p>{p.desc}</p></div></button>
 <div className="cost"><strong>{money(p.price)}</strong>{p.available&&<button className="add" aria-label={'Agregar '+p.name} onClick={()=>add({...p,qty:1,comment:''})}><Plus size={23} strokeWidth={2.8}/></button>}</div>
 </article>)}</div>
 {!products.length&&<div className="empty">{menu?.products.length===0?'Estamos actualizando la carta.':menu?<><h3>Sin coincidencias</h3><button onClick={()=>{choose('Todo');search('')}}>Ver todo el menú</button></>:'Cargando menú…'}</div>}
 {(!delivered||active.length>0)&&<ReviewLink/>}
 <footer>Precios de demostración en MXN · Imágenes ilustrativas<br/><a href="https://maps.app.goo.gl/ZbGti8MWp2hPMUHw7" target="_blank" rel="noreferrer"><MapPin size={15}/>Carnitas Ámbar · Tepeapulco, Hidalgo</a></footer>
 </main>
 {count>0&&<button className="floating" onClick={showCart}><ShoppingBag size={20}/><b>{count}</b> Ver pedido <span>{money(price(cart))}</span><ChevronRight size={20}/></button>}
 {modal?.p&&<Modal title={modal.p.name} close={()=>open(modal.idx!=null?'cart':null)}><Product p={modal.p} done={line=>{
 if(modal.idx!=null){change(cart.map((p,i)=>i===modal.idx?line:p));open('cart')}else{add(line);close()}
 }}/></Modal>}
 {modal==='cart'&&<Modal title={'Mi pedido · Mesa '+fmt(table)} close={close}>
 {!count?<div className="empty"><ShoppingBag/><h3>Tu pedido está vacío</h3><Btn onClick={close}>Explorar menú</Btn></div>:
 <Stack gap={4}>
 <fieldset disabled={sending}>{cart.map((p,i)=><div className="cartline" key={i}>
 <Photo id={latest(p)?.photo??p.photo??p.id} image={menu?latest(p)?.image:p.image}/><div><b>{p.name}</b>{p.comment&&<p>{p.comment}</p>}
 {closed(p)?<p className="bad">{changed(p)?'Cambió en el menú. Quítalo y vuelve a agregarlo.':'Ya no está disponible'}</p>:<button className="edit" onClick={()=>open({p:{...p,...latest(p)},idx:i})}>Personalizar</button>}</div><div className="end"><b>{money(p.price*p.qty)}</b>
 <Qty n={p.qty} set={qty=>change(cart.map((v,k)=>k===i?{...v,qty}:v).filter(v=>v.qty))}/></div></div>)}
 <label>Nota para cocina <small>(opcional)</small><textarea value={note} onChange={e=>{write(e.target.value);save('note',e.target.value)}} maxLength={180} placeholder="Ej. Traer las salsas aparte"/></label></fieldset>
 <Row justify="between"><h3>Total en MXN</h3><h3>{money(price(cart))}</h3></Row>
 <Alert message={error}/><Btn kind="red" onClick={submit} disabled={sending||cart.some(closed)||offline}>{sending?'Enviando…':'Enviar pedido a cocina'}</Btn>
 <small className="center">Demo · El pago se hace en caja.</small></Stack>}</Modal>}
 {modal==='orders'&&<Modal title="Mis pedidos" close={close}><Alert message={disconnected?'Reconectando con cocina…':''}/>
 {orders?.length?orders.map(o=><section key={o.id} className="track"><Row justify="between"><h3>Pedido #{fmt(o.id)}</h3><b>Mesa {fmt(o.table)}</b></Row>
 <div className={'stage s'+o.stage} aria-live="polite">{stages[o.stage]}</div>
 {o.stage!==4&&<div className="progress">{stages.slice(0,4).map((s,i)=><i key={i} className={i<=o.stage?'done':''}/>)}</div>}
 <Lines o={o}/><strong>Total {money(o.total)}</strong>
 {delivered&&o.id===orders[0].id&&<ReviewLink/>}
 </section>):<div className="empty"><ReceiptText/><h3>Aún no has enviado pedidos</h3></div>}
 <Btn kind="full" onClick={close}>Volver al menú</Btn></Modal>}
 </>
}
function Lines({o}){return <div className="lines">{o.items.map((p,i)=><div key={i}><span>{p.qty}×</span><div>{p.name}{p.comment&&<p>{p.comment}</p>}</div></div>)}{o.note&&<aside>{o.note}</aside>}</div>}
const tabs=[['Pedidos',ClipboardList],['Historial',History],['Productos',Utensils],['Mesas y QR',QrCode]]
function Kitchen({exit}){
 const [editor,edit]=state(null)
 const [feed,refresh,down]=useFeed(()=>api('admin'),2000)
 const [tab,go]=state(0),[selected,select]=state(0),[dialog,ask]=state(null),[sound,toggle]=state(false),[error,warn]=state(''),[pending,lock]=state(false)
 const audio=useRef(null),last=useRef(null)
 function tone(){
 const ctx=audio.current||=new AudioContext()
 ctx.resume()
 for(const [i,hz] of [659,880].entries()){
 const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*.14
 o.frequency.value=hz;o.connect(g);g.connect(ctx.destination);g.gain.setValueAtTime(.1,t);g.gain.exponentialRampToValueAtTime(.001,t+.35);o.start(t);o.stop(t+.36)
 }}
 useEffect(()=>{if(feed){const max=Math.max(0,...feed.orders.map(o=>o.id));if(sound&&last.current!==null&&max>last.current)tone();last.current=max}},[feed])
 async function submit(path,body={}){
 lock(true);warn('')
 try{await api('admin/'+path,body);ask(null);await refresh()}catch(e){warn(e.message);ask(null)}finally{lock(false)}
 }
 const advance=(o,to)=>submit('estado',{id:o.id,from:o.stage,to})
 const orders=feed?.orders||[],shown=orders.filter(o=>!selected||o.table===selected),active=shown.filter(o=>o.stage<3)
 const tables=Array.from({length:feed?.tables||8},(_,i)=>i+1)
 function ticket(o){
 const min=Math.max(0,Math.floor(((o.stage>=3?o.changed:feed.now)-o.placed)/60000))
 return <article className="ticket" key={o.id}>
 <Row justify="between"><h3>Mesa {fmt(o.table)}</h3><span className={'elapsed '+(min>=10&&o.stage<3?'late':'')}><Clock3 size={15}/>{min} min</span></Row>
 <div className="meta">#{fmt(o.id)} · {new Date(o.placed).toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit',hour12:false})}{o.example&&<span>Ejemplo</span>}{o.stage>=3&&' · '+stages[o.stage]+' · '+new Date(o.placed).toLocaleDateString('es-MX')}</div>
 <Lines o={o}/>
 <Row justify="between" cls="ticketfoot"><strong>{money(o.total)}</strong>{o.stage<3&&<button onClick={()=>ask(o)}>Cancelar</button>}</Row>
 {o.stage<3&&<Btn label={['Preparar','Marcar listo','Entregar'][o.stage]+' pedido '+o.id} kind={'full action'+o.stage} disabled={pending||down} onClick={()=>advance(o,o.stage+1)}>{['Preparar','Marcar listo','Entregar'][o.stage]} {o.stage===0?<ArrowRight size={18}/>:<Check size={18}/>}</Btn>}
 </article>
 }
 return <div className="staff"><header><div className="desk head"><Brand/><div className="division"/> <strong className="deskname">Cocina</strong><div className="spacer"/><span className={'live '+(down?'bad':'')}><i/>{down?'Sin conexión':'En vivo'}</span>
 <button className="sound" aria-label="Aviso sonoro" aria-pressed={sound} onClick={()=>{if(!sound)tone();toggle(!sound)}}>{sound?<Volume2 size={19}/>:<VolumeX size={19}/>}<span>{sound?'Sonido activo':'Activar sonido'}</span></button></div></header>
 <main className="desk"><nav className="tabs">{tabs.map(([name,I],i)=><button key={name} aria-pressed={tab===i} onClick={()=>{go(i);warn('')}}><I size={19}/>{name}</button>)}</nav>
 <Alert message={down?'Se perdió la conexión. Reintentando…':error}/>
 <div className="toolbar"><h1>{['Pedidos en cocina','Historial de pedidos','Productos','Mesas y códigos QR'][tab]}</h1>
 {tab===2&&<Btn kind="red" label="Agregar producto" disabled={down} onClick={()=>edit({})}><Plus size={19}/>Agregar producto</Btn>}
 {tab<2&&<select aria-label="Filtrar por mesa" value={selected} onChange={e=>select(Number(e.target.value))}><option value={0}>Todas las mesas</option>{tables.map(t=><option key={t} value={t}>Mesa {fmt(t)}</option>)}</select>}</div>
 {!feed?<p>Conectando…</p>:tab===0?<div className="board">{[['Nuevos',BellRing],['En preparación',CookingPot],['Listos',HandPlatter]].map(([label,I],i)=>{
 const col=active.filter(o=>o.stage===i)
 return <section key={label} className={'col c'+i}><h2><I size={21}/>{label}<span>{col.length}</span></h2>{col.length?col.map(ticket):<div className="empty"><ClipboardCheck/>Sin pedidos</div>}</section>
 })}</div>:tab===1?<div className="archive">{shown.filter(o=>o.stage>=3).sort((a,b)=>b.changed-a.changed).map(ticket)}{!shown.some(o=>o.stage>=3)&&<p>Aún no hay pedidos cerrados.</p>}</div>:tab===2?<Inventory products={feed.products} Photo={Photo} edit={edit} disable={pending||down} toggle={p=>submit('producto',{id:p.id,available:!p.available})}/>:
 <><p>Cada código abre el menú de su mesa desde cualquier conexión a internet.</p><div className="qrgrid">{tables.map(n=>{
 const url=base+'?mesa='+n,src='./mesas/mesa-'+n
 return <article key={n}><h3>Mesa {fmt(n)}</h3><img width="160" height="160" src={src+'.png'} alt={'QR de la mesa '+n}/><a href={url} target="_blank" rel="noreferrer">{url}</a><Row justify="center"><a className="download" href={src+'.pdf'} download><Download size={16}/>Folleto</a><a className="download" href={src+'.ndef'} download><Download size={16}/>NFC</a></Row></article>
 })}</div></>}
 <div className="deskfoot"><span>Demo · {tab===1?'Últimos 150 pedidos cerrados':'Carnitas Ámbar'}</span>
 {orders.some(o=>o.example)&&<button onClick={()=>ask('examples')}>Quitar pedidos de ejemplo</button>}<a href="./?mesa=1" target="_blank">Abrir menú</a><button onClick={exit}>Cerrar sesión</button></div></main>
 {editor&&<ProductEditor {...editor} Modal={Modal} cats={cats} Photo={Photo} done={async()=>{await refresh();edit(null)}} close={()=>edit(null)}/>}
 {dialog&&<Modal title={dialog==='examples'?'¿Quitar los ejemplos?':'¿Cancelar el pedido #'+fmt(dialog.id)+'?'} close={()=>ask(null)}><Stack gap={4}><p>{dialog==='examples'?'Se eliminarán únicamente los pedidos iniciales marcados como ejemplo.':'La mesa '+dialog.table+' verá el pedido como cancelado.'}</p><Btn kind="red" disabled={pending} onClick={()=>dialog==='examples'?submit('ejemplos'):advance(dialog,4)}>{dialog==='examples'?'Quitar ejemplos':'Confirmar cancelación'}</Btn></Stack></Modal>}
 </div>
}
document.title=staff?'Cocina · Carnitas Ámbar':'Mesa '+fmt(table)+' · Carnitas Ámbar'
createRoot(document.getElementById('root')).render(<Theme theme={neutralTheme} mode="light">{staff?<Gate>{exit=><Kitchen exit={exit}/>}</Gate>:<Customer/>}</Theme>)
