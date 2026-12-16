import React,{useState,useEffect} from 'react'
import {login,logout,saveProduct} from './cloud'
import {preparePhoto} from './photos'
import {Stack} from '@astryxdesign/core/Stack'
import {Button} from '@astryxdesign/core/Button'
import {LockKeyhole,Eye,EyeOff,Camera,Images,Check,ChevronDown,Pencil,Trash2} from 'lucide-react'
export function Gate({children}){
 const [ready,set]=useState(null),[busy,wait]=useState(false),[error,warn]=useState(''),[visible,reveal]=useState(false)
 useEffect(()=>{login().then(set).catch(e=>{warn(e.message);set(false)})},[])
 async function enter(e){
 e.preventDefault();if(busy)return
 wait(true);warn('')
 try{set(await login(e.currentTarget.elements.password.value))}
 catch(e){warn(e.message)}finally{wait(false)}
 }
 if(ready)return children(async()=>{await logout();set(false)})
 return <main className="gate"><form onSubmit={enter}><Stack gap={4} align="stretch">
 <img width="105" src="./logo.svg" alt="Carnitas Ámbar"/><h1>Panel de cocina</h1>
 {ready===null?<p>Comprobando acceso…</p>:<>
 <label>Contraseña del equipo<div className="pass"><LockKeyhole size={19}/><input type={visible?'text':'password'} name="password" autoComplete="current-password" required/><button type="button" aria-label="Mostrar contraseña" onClick={()=>reveal(!visible)}>{visible?<EyeOff size={20}/>:<Eye size={20}/>}</button></div></label>
 {error&&<p className="bad" role="alert">{error}</p>}
 <Button type="submit" label={busy?'Ingresando…':'Entrar a cocina'} isDisabled={busy} className="btn red"/>
 <a href="./?mesa=1">Ver menú</a></>}
 </Stack></form></main>
}

export function Inventory({products,Photo,edit,disable,toggle}){
 if(!products.length)return <p>No hay productos. Agrega el primero para mostrarlo en el menú.</p>
 return <div className="inventory">{products.map(p=><article key={p.id} className="stock">
  <Photo id={p.photo} image={p.image}/>
  <div className="stockName"><b>{p.name}</b><p>${p.price} · {p.cat}</p></div>
  <button className="availability" role="switch" aria-checked={p.available} aria-label={p.name} disabled={disable} onClick={()=>toggle(p)}>{p.available?'Disponible':'Agotado'}<i/></button>
  <div className="actions">
   <button type="button" aria-label={'Editar '+p.name} disabled={disable} onClick={()=>edit({product:p})}><Pencil size={16}/>Editar</button>
   <button type="button" aria-label={'Eliminar '+p.name} disabled={disable} onClick={()=>edit({product:p,remove:true})}><Trash2 size={16}/>Eliminar</button>
  </div>
 </article>)}</div>
}
export function ProductEditor({cats,Photo,Modal,product,remove,done,close}){
 const [photo,select]=useState(product?.photo??0),[busy,wait]=useState(false),[error,warn]=useState('')
 const [image,setImage]=useState(product?.image||null),[file,setFile]=useState(null),[preview,show]=useState(null)
 const [loading,reading]=useState(false),[expanded,expand]=useState(false)
 const picker=React.useRef(null),camera=React.useRef(null)
 useEffect(()=>{
  if(!file){show(null);return}
  const url=URL.createObjectURL(file)
  show(url)
  return ()=>URL.revokeObjectURL(url)
 },[file])
 function choose(index){
  select(index);setImage(null);setFile(null);warn('')
 }
 async function upload(e){
  const source=e.target.files?.[0]
  if(!source)return
  e.target.value=''
  reading(true);warn('')
  try{
   setFile(await preparePhoto(source))
   setImage(null)
   expand(false)
  }catch(err){warn(err.message)}finally{reading(false)}
 }
 async function submit(e){
  e.preventDefault()
  if(busy||loading)return
  const values=Object.fromEntries(new FormData(e.currentTarget))
  if(!remove&&!values.name.trim()){warn('Escribe un nombre.');return}
  wait(true);warn('')
  try{
   const ref=product?{id:product.id,revision:product.revision}:{}
   if(remove)await saveProduct('eliminar',ref)
   else await saveProduct(product?'editar':'nuevo',{...ref,...values,price:Number(values.price),photo,image},file)
   await done()
  }catch(err){warn(err.message)}finally{wait(false)}
 }
 const title=remove?'¿Eliminar producto?':product?'Editar producto':'Agregar producto'
 const label=remove?'Eliminar producto':product?'Guardar cambios':'Guardar producto'
 return <Modal title={title} close={()=>{if(!busy)close()}}>
 <form className="newDish" onSubmit={submit}><Stack gap={4}>
 {remove?<><div className="deleting"><Photo id={photo} image={image}/><b>{product.name}</b></div>
 <p>Se quitará del menú de todas las mesas. Los pedidos ya enviados conservarán el producto y su precio.</p></>:
 <>
 <label>Nombre del producto<input required name="name" maxLength={65} defaultValue={product?.name} placeholder="Ej. Taco de costilla"/></label>
 <div className="pair"><label>Precio en MXN<input type="number" inputMode="numeric" name="price" min="1" max="9999" required defaultValue={product?.price} placeholder="35"/></label>
 <label>Categoría<select name="cat" defaultValue={product?.cat} onChange={e=>{if(!product&&!file&&!image)select([0,3,6,8,11][e.target.selectedIndex])}}>{cats.slice(1).map(([c])=><option key={c}>{c}</option>)}</select></label></div>
 <label>Descripción <small>(opcional)</small><textarea name="desc" defaultValue={product?.desc} maxLength={160} placeholder="Ingredientes y porción"/></label>
 <fieldset disabled={loading||busy} className="photoField"><legend>Foto del producto</legend>
 <div className="uploadRow">
 <div className="preview">{preview?<img src={preview} alt="Vista previa de la foto"/>:<Photo id={photo} image={image}/>}</div>
 <div className="sources">
 <button type="button" onClick={()=>picker.current.click()}><Images size={18}/>Subir foto</button>
 <button type="button" onClick={()=>camera.current.click()}><Camera size={18}/>Tomar foto</button>
 </div></div>
 <input ref={picker} aria-label="Archivo de foto" type="file" hidden accept="image/*" onChange={upload}/>
 <input ref={camera} aria-label="Foto con cámara" type="file" hidden accept="image/*" capture="environment" onChange={upload}/>
 {loading&&<small role="status">Preparando foto…</small>}
 <button type="button" className="presets" aria-expanded={expanded} onClick={()=>expand(!expanded)}>Usar una foto de la carta<ChevronDown size={18}/></button>
 {expanded&&<div className="gallery">{Array.from({length:12},(_,i)=><button aria-label={'Foto '+(i+1)} type="button" key={i} onClick={()=>choose(i)} aria-pressed={!file&&!image&&photo===i}><Photo id={i}/>{!file&&!image&&i===photo&&<Check size={19}/>}</button>)}</div>}
 </fieldset>
 </>}
 {error&&<p className="bad" role="alert">{error}</p>}
 <div className={remove?'deleteActions':'saveAction'}>
 {remove&&<button type="button" disabled={busy} onClick={close}>Cancelar</button>}
 <Button type="submit" label={busy?(remove?'Eliminando…':'Guardando…'):label} className="btn red" isDisabled={busy||loading}/>
 </div>
 </Stack></form></Modal>
}
