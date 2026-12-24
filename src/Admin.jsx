import React,{useState,useEffect,useRef,useContext,createContext} from 'react'
import {ArrowUp,ArrowDown,ArrowLeft,Plus,Trash2,Upload,LockKeyhole,LogOut,Eye,Check,X,Undo2,Redo2,Menu,ChevronRight,Copy,Download,PanelRightClose,ExternalLink,Image} from 'lucide-react'
import {model,labels,blank} from './model'
import {contentSchema} from './validate'
import './admin.css'

const Studio=createContext(null)
const nice=k=>k.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,s=>s.toUpperCase())
const mediaKinds=['pdf','image']
const groups=[['Website','profile','appearance','highlights','sections'],['Content','projects','moreProjects','skills','technologies','jobs','education','venture','moreVentures','activity','contact'],['Settings','labels','seo','media','account']]
const headings={...labels,media:'Media library',account:'Access & backups'}
const hints={
 profile:'Identity, availability and the links visitors use to reach you.',
 appearance:'Change the dark palette and rearrange the interactive scenes. Motion respects the visitor’s device preference.',
 sections:'Reorder sections, change menu labels or add a custom section with text, an image and links. Show or hide each section independently.',
 highlights:'These points open on the 3D illustration. Use #case- followed by a project slug to link to a case study.',
 projects:'Each project opens a case study. Keep its slug stable to preserve existing links. Categories create the project filters.',
 activity:'The chart updates from the public GitHub profile of this username, about every six hours. The counts saved here show only when GitHub cannot be reached: one per day, separated by commas, from the start date.',
 skills:'Enter the slug of a project to link a group to its case study.',
 labels:'Edit interface text, button labels, tooltips and accessibility labels.',
 media:'Files with a link are publicly readable. Upload only material you want to share. Maximum size per file is 3 MB.',
 account:'Create one-time codes, change your password and manage private copies of your content.'
}
function Login({api,setup,refresh}){
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[code,setCode]=useState(false)
 async function submit(e){
   e.preventDefault()
   const {secret,password,repeat}=Object.fromEntries(new FormData(e.target))
   if(setup&&password!==repeat)return setError('Passwords must match.')
   setBusy(true);setError('')
   try{await api(setup?'setup':'login',{secret,password,useCode:code});await refresh()}
   catch(e){setError(e.message)}
   finally{setBusy(false)}
 }
 return <div className="entrance"><form onSubmit={submit}>
   <a href="/" className="back"><ArrowLeft/> Portfolio</a>
   <div className="badge"><LockKeyhole/></div>
   <h1>{setup?'Claim your studio':'Portfolio studio'}</h1>
   <p>{setup?'Use the private key from .local/setup-key.txt once, then sign in with your own password.':code?'Use an unused code generated in Access & backups.':'Sign in to edit your portfolio.'}</p>
   <label>{setup?'Setup key':code?'One-time code':'Password'}<input autoComplete={setup||code?'one-time-code':'current-password'} type="password" name="secret" required maxLength="256"/></label>
   {setup&&<><label>New password<input autoComplete="new-password" type="password" name="password" minLength="12" maxLength="256" required placeholder="At least 12 characters"/></label>
   <label>Confirm password<input autoComplete="new-password" type="password" name="repeat" minLength="12" maxLength="256" required/></label></>}
   {error&&<p role="alert">{error}</p>}
   <button disabled={busy} className="solid">{busy?'Checking…':setup?'Set password':'Sign in'}<ChevronRight/></button>
   {!setup&&<button type="button" className="quiet" onClick={()=>{setCode(!code);setError('')}}>Use {code?'password':'one-time code'}</button>}
 </form></div>
}
function Entry({type,name,value,onChange}){
 const {assets,upload,busy}=useContext(Studio)
 const title=nice(name)
 if(Array.isArray(type))return <Collection type={type[0]} name={name} value={value} onChange={onChange}/>
 if(typeof type==='object')return <div className="fields">{Object.entries(type).map(([k,t])=>
  <Entry key={k} type={t} value={value[k]} name={k} onChange={next=>onChange({...value,[k]:next})}/>)}</div>
 if(type==='bool')return <label className="switchField"><input type="checkbox" checked={value} onChange={e=>onChange(e.target.checked)}/><i/>{title}</label>
 if(type==='speed')return <label>{title} · {value}×<input type="range" min=".2" max="2" step=".1" value={value} onChange={e=>onChange(+e.target.value)}/></label>
 const props={value,onChange:e=>onChange(e.target.value),'aria-label':title}
 const file=mediaKinds.includes(type),large=['long','counts'].includes(type)
 const media=assets.filter(a=>a.mime.startsWith(type==='pdf'?'application/':'image/'))
 return <div className={file||large?'wide':''}>
  <label>{title}{type==='required'?' *':''}
  {large?<textarea rows={type==='counts'?6:3} {...props}/>:type.startsWith('choice:')?<select {...props}>{type.slice(7).split(',').map(o=><option key={o} value={o}>{nice(o)}</option>)}</select>:
   <input {...props} type={['color','date','email'].includes(type)?type:'text'} spellCheck={!file&&type!=='slug'&&type!=='url'}/>}</label>
  {file&&<div className="fileField">
   {value&&type==='image'&&/^(https:\/\/|\/(?!\/))/.test(value)&&<img alt="" src={value}/>}
   <label className="btn"><Upload/>Upload<input hidden type="file" disabled={busy} accept={type==='pdf'?'application/pdf':'image/jpeg,image/png,image/webp'} onChange={e=>{upload(e.target.files[0],onChange);e.target.value=''}}/></label>
   {!!media.length&&<select aria-label={'Choose '+title+' from library'} value="" onChange={e=>e.target.value&&onChange(e.target.value)}><option value="">Choose file…</option>{media.map(m=><option value={m.url} key={m.id}>{m.filename}</option>)}</select>}
   {value&&<button onClick={()=>onChange('')}>Clear</button>}
  </div>}
 </div>
}
function Collection({name,type,value,onChange}){
 const {confirm}=useContext(Studio)
 const move=(i,delta)=>{const list=value.slice();list.splice(i+delta,0,list.splice(i,1)[0]);onChange(list)}
 const [expand,setExpand]=useState(-1)
 const [epoch,setEpoch]=useState(0)
 const reset=next=>{setExpand(next);setEpoch(x=>x+1)}
 return <div className="collection wide">
  <div className="groupHead"><strong>{nice(name)} <small>{value.length}</small></strong>
   <button className="btn" onClick={()=>{reset(value.length);onChange([...value,blank(type)])}}><Plus/>Add</button>
  </div>
  {value.map((item,i)=>{
    const title=item.title||item.name||item.company||item.label||item.school||item.description||item.kind||'New item'
    const remove=()=>{reset(-1);onChange(value.filter((_,j)=>i!==j))}
    return <details key={epoch+'-'+i} ref={el=>{if(el&&i===expand&&!el.dataset.initial){el.open=true;el.dataset.initial='1';requestAnimationFrame(()=>el.scrollIntoView({block:'nearest'}))}}}>
     <summary><ChevronRight/><span>{title}</span>
      <div onClick={e=>{e.preventDefault();e.stopPropagation()}}>
       <button aria-label={'Move '+title+' up'} disabled={i===0} onClick={()=>{move(i,-1);reset(-1)}}><ArrowUp/></button>
       <button aria-label={'Move '+title+' down'} disabled={i===value.length-1} onClick={()=>{move(i,1);reset(-1)}}><ArrowDown/></button>
       <button aria-label={'Delete '+title} className="danger" onClick={()=>confirm('Delete “'+title.slice(0,55)+'” from the draft?',remove)}><Trash2/></button>
      </div>
     </summary>
     <Entry type={type} name={name} value={item} onChange={next=>onChange(value.map((v,j)=>j===i?next:v))}/>
    </details>
  })}
 </div>
}
function Library(){
 const {assets,storage,upload,remove,confirm,notify,busy}=useContext(Studio)
 return <div className="library">
   <div className="groupHead"><strong>{storage==='neon-s3'?'Neon Object Storage':'Neon Postgres'}</strong>
    <label className="btn"><Upload/>Upload<input hidden type="file" disabled={busy} accept="image/jpeg,image/png,image/webp,application/pdf" onChange={e=>{upload(e.target.files[0]);e.target.value=''}}/></label>
   </div>
   {!assets.length&&<p>New uploads will appear here. Bundled site assets stay in your project.</p>}
   {assets.map(f=><div key={f.id} className="fileRow">
    {f.mime.startsWith('image/')?<img alt="" src={f.url}/>:<Image/>}
    <a href={f.url} target="_blank" rel="noreferrer">{f.filename}<small>{Math.ceil(f.bytes/1024)} KB · {f.backend}</small></a>
    <button title="Copy URL" onClick={async()=>{try{await navigator.clipboard.writeText(f.url);notify('Copied file path')}catch{notify(f.url)}}}><Copy/></button>
    <button className="danger" title="Delete file" onClick={()=>confirm('Permanently delete this upload?',()=>remove(f))}><Trash2/></button>
   </div>)}
 </div>
}
function Account({draft,restore,previous,run}){
 const [code,setCode]=useState('')
 async function security(e,action){
  e.preventDefault()
  const form=e.target,values=Object.fromEntries(new FormData(form))
  run(async api=>{
    if(action==='password'&&values.password!==values.repeat)throw Error('Passwords must match.')
    const result=await api(action,values)
    setCode(result.code||'')
    form.reset()
    return result.code?'Code generated':'Password changed'
  })
 }
 function backup(){
   const link=document.createElement('a')
   link.href=URL.createObjectURL(new Blob([JSON.stringify(draft,null,2)],{type:'application/json'}))
   link.download='portfolio-content.json'
   link.click()
   setTimeout(()=>URL.revokeObjectURL(link.href),3000)
 }
 return <div className="settings">
   <h3>Content backups</h3>
   <p>JSON contains the content and file paths. Keep the linked files in storage.</p>
   <div className="buttons"><button className="btn" onClick={backup}><Download/>Export JSON</button>
    <label className="btn"><Upload/>Import JSON<input hidden type="file" accept=".json" onChange={async e=>{
      const file=e.target.files[0];e.target.value=''
      if(file)run(async()=>{if(file.size>1000000)throw Error('File is too large');restore(JSON.parse(await file.text()))})
    }}/></label>
    {previous&&<button className="btn" onClick={()=>restore(previous)}>Restore previous version</button>}</div>
   <form onSubmit={e=>security(e,'one-time')}>
    <h3>One-time sign-in</h3><p>Create a code for your next sign-in. It expires in ten minutes and replaces any earlier code. Signing in ends your current session.</p>
    <label>Current password<input type="password" name="secret" autoComplete="current-password" required/></label>
    <button className="btn">Generate code</button>{code&&<output>{code}</output>}
   </form>
   <form onSubmit={e=>security(e,'password')}>
    <h3>Change password</h3>
    <label>Current password<input type="password" name="secret" autoComplete="current-password" required/></label>
    <label>New password<input type="password" name="password" autoComplete="new-password" minLength="12" required/></label>
    <label>Confirm new password<input type="password" name="repeat" autoComplete="new-password" minLength="12" required/></label>
    <button className="btn">Change password</button>
   </form>
 </div>
}
function Preview({doc}){
 const el=useRef(),latest=useRef(doc)
 useEffect(()=>{
   const send=()=>el.current?.contentWindow?.postMessage({type:'portfolio-preview',content:latest.current},location.origin)
   const listen=e=>{if(e.origin===location.origin&&e.source===el.current?.contentWindow&&e.data?.type==='preview-ready')send()}
   addEventListener('message',listen);return()=>removeEventListener('message',listen)
 },[])
 useEffect(()=>{
   const timeout=setTimeout(()=>{
     latest.current=doc
     el.current?.contentWindow?.postMessage({type:'portfolio-preview',content:doc},location.origin)
   },350)
   return()=>clearTimeout(timeout)
 },[doc])
 return <iframe ref={el} src="/?preview=1" title="Draft preview"/>
}
function Editor({api,data,refresh}){
 const [site,setSite]=useState(data),[draft,setDraft]=useState(data.content),[tab,choose]=useState('profile')
 const [menu,setMenu]=useState(false),[preview,showPreview]=useState(false),[busy,setBusy]=useState(false)
 const [message,notify]=useState(''),[ask,prompt]=useState(null)
 const undo=useRef([]),redo=useRef([]),last=useRef(0),main=useRef()
 const dirty=JSON.stringify(site.content)!==JSON.stringify(draft)
 const check=contentSchema.safeParse(draft)
 const valid=check.success
 const issue=valid?null:check.error.issues[0]
 const problem=issue?issue.path.join(' / ')+' — '+issue.message:''
 const confirm=(label,action)=>prompt({label,action})
 useEffect(()=>{
   if(!dirty)return
   function warn(e){e.preventDefault();e.returnValue=true}
   window.addEventListener('beforeunload',warn)
   return()=>window.removeEventListener('beforeunload',warn)
 },[dirty])
 useEffect(()=>{if(message){const id=setTimeout(()=>notify(''),6000);return()=>clearTimeout(id)}},[message])
 async function run(fn){
   if(busy)return
   setBusy(true)
   try{const msg=await fn(api);if(msg)notify(msg)}
   catch(e){notify(e.message)}
   finally{setBusy(false)}
 }
 function change(next,force=false){
   if(force||Date.now()-last.current>350)undo.current=[...undo.current.slice(-49),draft]
   last.current=Date.now();redo.current=[];setDraft(next)
 }
 function history(from,to){
   if(!from.current.length)return
   to.current.push(draft)
   last.current=0;setDraft(from.current.pop())
 }
 function restore(content){
   if(!contentSchema.safeParse(content).success)throw Error('This file is not a valid portfolio backup.')
   confirm('Replace the draft with this backup?',()=>change(content,true))
 }
 function publish(){
   if(!valid){choose(issue.path[0]);return notify(problem)}
   if(!dirty)return
   confirm('Publish these changes to the portfolio?',()=>run(async()=>{
    const next=await api('publish',{content:draft,revision:site.revision})
    setSite({...site,...next,previous:site.content,content:draft})
    last.current=0
    return 'Published revision '+next.revision
   }))
 }
 function upload(file,apply){
   if(!file)return
   run(async()=>{
     if(file.size>3000000)throw Error('Limit is 3 MB per file.')
     const data=await new Promise((resolve,reject)=>{
       const reader=new FileReader()
       reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file)
     })
     const asset=await api('upload',{filename:file.name,mime:file.type,data})
     setSite({...site,assets:[{...asset,mime:file.type,bytes:file.size,backend:site.storage,filename:file.name},...site.assets]})
     if(apply)apply(asset.url)
     return 'Upload complete'
   })
 }
 function remove(f){run(async()=>{
    if(JSON.stringify(draft).includes(f.url))throw Error('Remove the file from this draft first.')
    await api('remove',{id:f.id})
    setSite({...site,assets:site.assets.filter(a=>a.id!==f.id)})
    return 'Upload deleted'
 })}
 const leave=()=>run(async()=>{await api('logout',{});await refresh()})
 return <Studio.Provider value={{...site,busy,confirm,upload,remove,notify}}>
   <div className={'workspace'+(preview?' split':'')}>
    <header><button className="mobile" onClick={()=>setMenu(!menu)} aria-label="Open sections"><Menu/></button><img src="/mark.svg" alt=""/><strong>Studio</strong>
      <span className="revision">{dirty?'Draft changes':'Published · '+site.revision}</span>
      <div className="tools"><button aria-label="Undo" disabled={!undo.current.length||busy} onClick={()=>history(undo,redo)}><Undo2/></button>
       <button aria-label="Redo" disabled={!redo.current.length||busy} onClick={()=>history(redo,undo)}><Redo2/></button>
       <button className="btn" disabled={!valid} onClick={()=>showPreview(!preview)}>{preview?<PanelRightClose/>:<Eye/>}<span>{preview?'Close preview':'Preview'}</span></button>
       <button className="solid" disabled={!dirty||busy} onClick={publish}><Check/>Publish</button>
      </div>
    </header>
    <aside className={menu?'expanded':''}>
     {groups.map(([name,...items])=><div key={name}><h4>{name}</h4>{items.map(t=><button className={t===tab?'selected':''} key={t} onClick={()=>{choose(t);setMenu(false);main.current.scrollTop=0;last.current=0}}>{headings[t]}{Array.isArray(draft[t])&&<small>{draft[t].length}</small>}</button>)}</div>)}
     <a href="/" target="_blank" rel="noreferrer">Open site <ExternalLink/></a>
     <button onClick={()=>dirty?confirm('Discard unsaved changes and sign out?',leave):leave()}><LogOut/>Sign out</button>
    </aside>
    <main ref={main}><div className="pane">
      <h1>{headings[tab]}</h1>{hints[tab]&&<p>{hints[tab]}</p>}
      {!valid&&<p role="alert">{problem}</p>}
      <fieldset disabled={busy} key={tab}>
       {tab==='account'?<Account draft={draft} previous={site.previous} restore={restore} run={run}/>:tab==='media'?<Library/>:
         <Entry type={model[tab]} name={tab} value={draft[tab]} onChange={v=>change({...draft,[tab]:v})}/>}
      </fieldset>
    </div></main>
    {preview&&<div className="preview"><button className="mobile" onClick={()=>showPreview(false)}><X/>Close preview</button>
      {valid?<Preview doc={draft}/>:<p>Correct the highlighted fields for a preview.</p>}</div>}
   </div>
   {message&&<button role="status" className="toast" onClick={()=>notify('')}>{message}<X/></button>}
   {ask&&<dialog className="confirm" ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={()=>prompt(null)}>
     <h2>{ask.label}</h2><div className="buttons"><button className="btn" onClick={()=>prompt(null)}>Cancel</button>
     <button className="solid" onClick={()=>{ask.action();prompt(null)}}>Confirm</button></div></dialog>}
 </Studio.Provider>
}
export default function Admin({api}){
 const [status,setStatus]=useState(null),[error,setError]=useState('')
 async function refresh(){
   try{
    setError('')
    const auth=await api('status')
    setStatus(auth.signed?{...auth,site:await api('dashboard')}:auth)
   }catch(e){setError(e.message)}
 }
 useEffect(()=>{refresh()},[])
 return <div className="admin">{error?<div className="unavailable">{error}<div><button onClick={refresh}>Retry</button></div></div>:
  !status?<div id="load"/>:status.signed?<Editor data={status.site} refresh={refresh} api={api}/>:<Login setup={!status.configured} refresh={refresh} api={api}/>}</div>
}
