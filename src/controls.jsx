import React,{useState,useEffect} from 'react'
import {login,logout,api} from './cloud'
import {Stack} from '@astryxdesign/core/Stack'
import {Button} from '@astryxdesign/core/Button'
import {LockKeyhole,Eye,EyeOff,Heart,Check} from 'lucide-react'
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
export function NewDish({cats,Photo,done}){
 const [photo,select]=useState(0),[busy,wait]=useState(false),[error,warn]=useState('')
 async function submit(e){
 e.preventDefault();if(busy)return
 const data=Object.fromEntries(new FormData(e.currentTarget))
 if(!data.name.trim()){warn('Escribe un nombre.');return}
 wait(true);warn('')
 try{await api('admin/nuevo',{...data,price:Number(data.price),photo});await done()}
 catch(e){warn(e.message)}finally{wait(false)}
 }
 return <form className="newDish" onSubmit={submit}><Stack gap={4}>
 <label>Nombre del producto<input required name="name" maxLength={65} placeholder="Ej. Taco de costilla"/></label>
 <div className="pair"><label>Precio en MXN<input type="number" inputMode="numeric" name="price" min="1" max="9999" required placeholder="35"/></label>
 <label>Categoría<select name="cat" onChange={e=>select([0,3,6,8,11][e.target.selectedIndex])}>{cats.slice(1).map(([c])=><option key={c}>{c}</option>)}</select></label></div>
 <label>Descripción <small>(opcional)</small><textarea name="desc" maxLength={160} placeholder="Ingredientes y porción"/></label>
 <fieldset><legend>Elige una foto de la carta</legend><div className="gallery">{Array.from({length:12},(_,i)=><button aria-label={'Foto '+(i+1)} type="button" key={i} onClick={()=>select(i)} aria-pressed={photo===i}><Photo id={i}/>{i===photo&&<Check size={19}/>}</button>)}</div></fieldset>
 {error&&<p className="bad" role="alert">{error}</p>}
 <Button type="submit" label={busy?'Guardando…':'Guardar producto'} className="btn red" isDisabled={busy}/>
 </Stack></form>
}
