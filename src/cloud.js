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
export async function login(password){
 if(password!=null){
 const {error}=await db.auth.signInWithPassword({email:'cocina@carnitas-ambar.example.com',password})
 if(error)throw Error('No se pudo iniciar sesión. Revisa la contraseña y tu conexión.')
 } else if(!(await db.auth.getSession()).data.session)return false
 try{await api('admin');return true}catch{await logout();throw Error('No fue posible abrir el panel de cocina.')}
}
export async function logout(){await db.auth.signOut({scope:'local'})}
