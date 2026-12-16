import { createClient } from '@supabase/supabase-js'
import {endpoint,publishable} from './config'
const params=new URLSearchParams(location.search)
export const staff=params.has('cocina')
export const table=/^[1-8]$/.test(params.get('mesa'))?Number(params.get('mesa')):1
export const base=location.origin+location.pathname.replace(/index\.html$/,'')
const db=createClient(endpoint,publishable,{auth:{persistSession:staff,storage:sessionStorage,storageKey:'ambar-cocina',autoRefreshToken:staff,detectSessionInUrl:false}})
export async function api(op,data={}){
 const {data:result,error}=await db.rpc('ambar_api',{op,d:data}).abortSignal(AbortSignal.timeout(10000))
 if(error) throw Error(error.code==='P0001'?error.message:'No se pudo completar la solicitud. Revisa tu conexión y vuelve a intentarlo.')
 return result
}
export async function renewVisit(tokens){
 const {error}=await db.rpc('ambar_activity',{tokens}).abortSignal(AbortSignal.timeout(10000))
 if(error)throw error
}
export async function login(password){
 if(password!=null){
 const {error}=await db.auth.signInWithPassword({email:'cocina@carnitas-ambar.example.com',password})
 if(error)throw Error('No se pudo iniciar sesión. Revisa la contraseña y tu conexión.')
 } else if(!(await db.auth.getSession()).data.session)return false
 try{await api('admin');return true}catch{await logout();throw Error('No fue posible abrir el panel de cocina.')}
}
export async function logout(){await db.auth.signOut({scope:'local'})}

const photos=db.storage.from('ambar-productos')
export function photoUrl(file){
 return photos.getPublicUrl(file).data.publicUrl
}
async function removeUnused(file){
 if(!file)return
 // Storage also rejects removal if a product still references this file.
 const {error}=await photos.remove([file])
 if(error)console.warn('No se pudo retirar una foto sin usar.')
}
export async function saveProduct(action,values,file){
 let uploaded
 if(file){
  const path=crypto.randomUUID()+'.jpg'
  const {error}=await photos.upload(path,file,{contentType:'image/jpeg',cacheControl:'86400',upsert:false})
  if(error)throw Error('No se pudo subir la foto. Revisa tu conexión y vuelve a intentarlo.')
  uploaded=path
 }
 let result
 try{
  result=await api('admin/'+action,{...values,image:uploaded??values.image})
 }catch(error){
  await removeUnused(uploaded).catch(()=>{})
  throw error
 }
 await removeUnused(result.unused).catch(()=>{})
}
