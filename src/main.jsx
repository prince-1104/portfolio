import React from 'react'
import {createRoot} from 'react-dom/client'
import './base.css'

export async function api(action,data){
 const response=await fetch('/api/portfolio?action='+action,data===undefined?{}:{
   method:'POST',headers:{'Content-Type':'application/json','X-Portfolio':'studio'},body:JSON.stringify(data)
 })
 const body=await response.json().catch(()=>({error:'Could not reach the portfolio API.'}))
 if(!response.ok||body.error)throw Error(body.error||'Request failed')
 return body
}
const root=createRoot(document.getElementById('root'))
async function start(){
 if(location.pathname.replace(/\/$/,'')==='/admin'){
   document.title='Portfolio studio'
   const {default:Admin}=await import('./Admin.jsx')
   root.render(<Admin api={api}/>)
   return
 }
 const preview=window.parent!==window && new URLSearchParams(location.search).has('preview')
 const page=import('./Portfolio.jsx')
 // Fetch the hero's 3D code and default picture now, instead of after the content arrives.
 import('./engine').catch(()=>{})
 new Image().src='/coast.webp'
 if(preview){
   const {default:Portfolio}=await page
   addEventListener('message',e=>{
     if(e.origin===location.origin && e.source===parent && e.data?.type==='portfolio-preview'){
       root.render(<Portfolio content={e.data.content}/>)
     }
   })
   parent.postMessage({type:'preview-ready'},location.origin)
 }else{
   const [module,{content}]=await Promise.all([page,window.__PORTFOLIO__?{content:window.__PORTFOLIO__}:api('content')])
   root.render(React.createElement(module.default,{content}))
 }
}
start().catch(()=>root.render(<main className="unavailable"><h1>Couldn’t load this page</h1><button onClick={()=>location.reload()}>Try again</button></main>))
