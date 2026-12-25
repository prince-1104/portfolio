import React,{useState,useEffect,useRef} from 'react'
import {ArrowUpRight,ArrowDownRight,ArrowLeft,ArrowRight,ArrowUp,ChevronLeft,ChevronRight,Download,Sun,Moon,Mail,Copy,Check,Menu,X,Search,Pause,Play,Plus,Minus,Globe,BookOpen,Code2,Phone,ChevronDown} from 'lucide-react'
import {fly} from './flight'
import './portfolio.css'

const icons={mail:Mail,globe:Globe,book:BookOpen,phone:Phone,code:Code2,arrow:ArrowUpRight}
const brandPaths={
 github:'M12 .9a11.3 11.3 0 0 0-3.57 22c.56.1.77-.24.77-.54v-2.1c-3.14.68-3.8-1.34-3.8-1.34-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.14.08 1.73 1.16 1.73 1.16 1.01 1.73 2.64 1.23 3.28.94.1-.73.4-1.23.72-1.51-2.51-.29-5.15-1.26-5.15-5.59 0-1.24.44-2.25 1.16-3.04-.11-.28-.5-1.44.11-3 0 0 .95-.31 3.11 1.16a10.6 10.6 0 0 1 5.66 0c2.16-1.47 3.11-1.16 3.11-1.16.62 1.56.23 2.72.12 3 .72.79 1.16 1.8 1.16 3.04 0 4.34-2.65 5.3-5.17 5.58.41.35.77 1.04.77 2.1v3.1c0 .3.2.65.78.54A11.3 11.3 0 0 0 12 .9Z',
 linkedin:'M20.5 1.5h-17a2 2 0 0 0-2 2v17a2 2 0 0 0 2 2h17a2 2 0 0 0 2-2v-17a2 2 0 0 0-2-2ZM8 19.25H4.8V9.2H8ZM6.4 7.8a1.86 1.86 0 1 1 0-3.72 1.86 1.86 0 0 1 0 3.72Zm13 11.45h-3.17v-4.9c0-1.18-.02-2.68-1.63-2.68-1.63 0-1.88 1.27-1.88 2.6v4.98H9.57V9.2h3v1.37h.05c.42-.79 1.45-1.62 2.98-1.62 3.2 0 3.8 2.1 3.8 4.84Z',
 x:'M18.9 2H22l-7.5 8.55L23.3 22h-6.9L11 14.94 4.77 22H1.65l7.93-9.04L1.12 2h7.05l4.94 6.52zM17.8 20H19L7.02 3.91H5.45L17.8 20z'
}
function Icon({name}){
 const Tag=icons[name]
 return Tag?<Tag/>:<svg viewBox="0 0 24 24" fill="currentColor"><path fillRule="evenodd" d={brandPaths[name]}/></svg>
}
function Link({href,children,...props}){
 if(!href)return null
 return <a {...props} href={href} {...(/^https:/i.test(href)?{target:'_blank',rel:'noopener noreferrer'}:{})}>{children}</a>
}
function Links({items,compact=false}){
 return <div className={'links '+(compact?'compact':'')}>{items.map((l,i)=><Link key={i} href={l.url} title={l.label} aria-label={l.label}><Icon name={l.icon}/>{!compact&&l.label}</Link>)}</div>
}
function Clock({profile:p}){
 const [time,setTime]=useState(new Date())
 useEffect(()=>{const timer=setInterval(()=>setTime(new Date()),15000);return()=>clearInterval(timer)},[])
 if(!p.showClock)return null
 return <div className="clock"><Globe/>{p.location}<span>/</span>{time.toLocaleTimeString('en-US',{timeZone:p.timeZone,hour:'2-digit',minute:'2-digit'})}</div>
}
function Sculpture({shape,appearance,light,paused,small=false,background=''}){
 const ref=useRef(null)
 const [failed,setFailed]=useState(false)
 const fallback=shape==='Orbit'?'/orbit.webp':shape==='Helix'?'/summit.webp':'/coast.webp'
 useEffect(()=>{
   let off,cancelled=false
   const canvas=ref.current
   import('./engine').then(({startEngine})=>{
     if(cancelled)return
     off=startEngine(canvas,shape,appearance,light,paused,small,background)
     setFailed(false)
   }).catch(()=>!cancelled&&setFailed(true))
   return ()=>{cancelled=true;off?.()}
 },[shape,appearance,light,paused,small,background])
 return <div className="sculpture" aria-hidden="true">
   {failed&&<img src={fallback} alt=""/>}<canvas ref={ref}/>
 </div>
}
function Stage({doc,paused,light}){
 const {appearance:a,labels:l,highlights}=doc
 const [active,setActive]=useState(0),[popup,setPopup]=useState(-1)
 const index=active%a.scenes.length,scene=a.scenes[index]
 const pad=useRef(),area=useRef(),touch=useRef()
 const change=d=>{setActive((index+d+a.scenes.length)%a.scenes.length);setPopup(-1)}
 useEffect(()=>{
   if(a.spaceship&&!paused)return fly(pad.current,area.current)
 },[paused,a.spaceship])
 useEffect(()=>{
   const reset=e=>{if(e.key==='Escape'||e.type==='pointerdown'&&!area.current?.contains(e.target))setPopup(-1)}
   document.addEventListener('pointerdown',reset);document.addEventListener('keydown',reset)
   return()=>{document.removeEventListener('pointerdown',reset);document.removeEventListener('keydown',reset)}
 },[])
 const pin=highlights[popup]
 return <div className="stage" ref={area} onTouchStart={e=>touch.current=e.touches[0]} onTouchEnd={e=>{
   const dx=e.changedTouches[0].clientX-touch.current.clientX
   if(Math.abs(dx)>Math.max(55,Math.abs(e.changedTouches[0].clientY-touch.current.clientY)))change(dx<0?1:-1)
 }}>
   <div className="atmosphere"/>
   {scene.backgroundImage&&scene.shape!=='Hyperloop'&&<img className="backdrop" src={scene.backgroundImage} alt=""/>}
   <div className="drawing" key={scene.shape}><Sculpture shape={scene.shape} appearance={a} light={light} paused={paused} background={scene.backgroundImage}/></div>
   <div className="orbit-track"/><span className="launch" ref={pad}/>
   {highlights.map((h,i)=>{
     const angle=2*Math.PI*i/highlights.length-1.13
     return <button key={i} className="pin" aria-label={h.title} aria-expanded={popup===i} style={{left:50+Math.cos(angle)*37+'%',top:47+Math.sin(angle)*35+'%'}}
       onMouseEnter={e=>{if(matchMedia('(hover:hover)').matches)setPopup(i)}} onClick={()=>setPopup(i)}><Plus/></button>
   })}
   {pin&&<div className="spot" role="region" aria-label={pin.title} key={popup}>
     <button aria-label={l.close} onClick={()=>setPopup(-1)}><X/></button>
     <span>{pin.title}</span><b>{pin.value}</b><p>{pin.description}</p>
     <Link href={pin.url} onClick={()=>setPopup(-1)}>{pin.linkLabel}<ArrowUpRight/></Link>
   </div>}
   <div className="sceneControls">
     {a.scenes.length>1&&<button aria-label={l.prevScene} onClick={()=>change(-1)}><ChevronLeft/></button>}
     <div title={scene.description} aria-live="polite">{scene.name}<div className="bars">{a.scenes.map((s,i)=><i className={index===i?'current':''} key={i}/>)}</div></div>
     {a.scenes.length>1&&<button aria-label={l.nextScene} onClick={()=>change(1)}><ChevronRight/></button>}
   </div>
 </div>
}
// Custom orbit and helix projects keep the simple artwork below.
const sceneFor=p=>p.slug==='agents'?'agents':['voice','search','audio'].includes(p.artwork)?p.artwork:null
function Artwork({project:p,paused,speed}){
 const ref=useRef(null),view=useRef(null),stop=useRef(paused)
 const [ready,setReady]=useState(false)
 const kind=p.image?null:sceneFor(p)
 stop.current=paused
 useEffect(()=>{
   if(!kind)return
   let cancelled=false
   const canvas=ref.current
   const near=new IntersectionObserver(([e])=>{
     if(!e.isIntersecting)return
     near.disconnect()
     import('./scenes').then(({startScene})=>cancelled?null:startScene(canvas,kind,{metric:p.metric},{paused:stop.current,speed})).then(started=>{
       if(cancelled||!started){started?.dispose();return}
       view.current=started
       started.pause(stop.current)
       setReady(true)
     }).catch(()=>{})
   },{rootMargin:'500px'})
   near.observe(canvas)
   return()=>{cancelled=true;near.disconnect();view.current?.dispose();view.current=null;setReady(false)}
 },[kind,p.metric,speed])
 useEffect(()=>view.current?.pause(paused),[paused])
 if(p.image)return <img src={p.image} alt="" loading="lazy"/>
 const range=n=>Array.from({length:n},(_,i)=>i)
 return <div className={'artwork '+p.artwork+(ready?' ready':'')} aria-hidden="true">
  {p.artwork==='voice'?<svg viewBox="0 0 500 240">{range(64).map(i=><path key={i} d={'M-10 125 Q60 '+(185-i*1.9)+' 122 120 C180 '+(-135+i*6)+' 245 '+(460-i*5)+' 319 101 S410 '+(175-i*2)+' 530 100'} stroke={'hsl('+(15+i*.58)+' 100% '+(52+i/2)+'%)'} fill="none" opacity=".68" strokeWidth=".8"/>)}</svg>:
  p.artwork==='search'?<div className="paper">{range(3).map(i=><div key={i}><i/><i/><i/><i/><i/></div>)}</div>:
  p.artwork==='audio'?<div className="waves">{range(74).map(i=><i key={i} style={{height:4+Math.abs(Math.sin(i*.25)*Math.cos(i*.039+1.6)*Math.cos(i*12))*90+'%',animationDelay:i*-.34+'s'}}/>)}</div>:
  <div className="atom">{range(13).map(i=><i key={i} style={{transform:'rotate('+(i*14)+'deg)'}}/>)}</div>}
  {kind&&<canvas ref={ref}/>}
 </div>
}
function Modal({title,onClose,children}){
 const dialog=useRef()
 useEffect(()=>{const el=dialog.current;el.showModal();return()=>el.close()},[])
 return <dialog ref={dialog} className="modal" aria-label={title} onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===dialog.current)onClose()}}><div>
   <div className="modalHead"><span>{title}</span><button aria-label="Close" onClick={onClose}><X/></button></div>{children}
 </div></dialog>
}
function CaseStudy({p,l,next,close,paused,speed}){
 const [scenario,setScenario]=useState(0),[step,setStep]=useState(0),[node,setNode]=useState(0),[playing,setPlaying]=useState(false)
 const rows=p.scenarios[scenario]?.steps,item=rows?.[step]
 useEffect(()=>{if(playing){const timer=setInterval(()=>setStep(x=>(x+1)%rows.length),4000);return()=>clearInterval(timer)}},[playing,rows])
 return <Modal title={l.caseStudy} onClose={close}><article className="case">
   <small>{[p.client,p.date].filter(Boolean).join('   /   ')}</small>
   <h2>{p.title}</h2><p>{p.details||p.summary}</p><div className="stackline">{p.stack}</div>
   {item&&<><div className="tabs">{p.scenarios.map((s,i)=><button key={i} aria-pressed={scenario===i} onClick={()=>{setScenario(i);setStep(0)}}>{s.name}</button>)}</div>
    <div className="sim"><Artwork project={p} paused={paused} speed={speed}/><small>{l.demo}</small><div key={item.title}><span>{item.display}</span><b>{item.result}</b></div></div>
    <div className="tabs steps"><button aria-label={playing?l.pause:l.play} onClick={()=>setPlaying(!playing)}>{playing?<Pause/>:<Play/>}</button>{rows.map((r,i)=><button key={i} aria-pressed={step===i} onClick={()=>{setStep(i);setPlaying(false)}}>{r.title}</button>)}</div>
    <p>{item.description}</p></>}
   {p.metric&&<div className="result"><strong>{p.metric}</strong><p>{p.caption}</p></div>}
   {!!p.architecture.length&&<><h3>{l.design}</h3><div className="tabs">{p.architecture.map((n,i)=><button key={i} aria-pressed={i===node} onClick={()=>setNode(i)}>{n.title}</button>)}</div><p>{p.architecture[node]?.description}</p></>}
   {!!p.notes.length&&<h3>{l.notes}</h3>}
   {p.notes.map((n,i)=><div key={i}><h4>{n.title}</h4><p>{n.description}</p></div>)}
   {!!p.results.length&&<><h3>{l.benchmark}</h3><p>{p.benchmark}</p><div className="table"><table><thead><tr>{[l.method,l.recall,l.ranking,l.median].map((name,i)=><th key={i}>{name}</th>)}</tr></thead><tbody>{p.results.map((r,i)=><tr key={i}><td>{r.label}</td><td>{r.recall}</td><td>{r.ranking}</td><td>{r.latency}</td></tr>)}</tbody></table></div></>}
   <div className="caseFooter"><Link href={p.url}>{p.linkLabel}<ArrowUpRight/></Link>{next&&<a href={'#case-'+next.slug}>{l.next}<ArrowRight/></a>}</div>
 </article></Modal>
}
function Work({doc,paused}){
 const [filter,setFilter]=useState(''),[more,setMore]=useState(false)
 const projects=doc.projects.filter(p=>p.visible),l=doc.labels
 const filters=[...new Set(projects.map(p=>p.category).filter(Boolean))]
 return <>
  {!!filters.length&&<div className="tabs filters">{['',...filters].map(f=><button key={f} aria-pressed={f===filter} onClick={()=>setFilter(f)}>{f||l.all}</button>)}</div>}
  <div className="gallery">{projects.filter(p=>!filter||filter===p.category).map(p=><article key={p.slug} className="project" onPointerMove={e=>{
    if(e.pointerType!=='mouse')return
    const box=e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--x',(e.clientX-box.x)/box.width-.5)
    e.currentTarget.style.setProperty('--y',(e.clientY-box.y)/box.height-.5)
  }}><div className="cover"><Artwork project={p} paused={paused} speed={doc.appearance.speed}/><span>{p.category}</span><ArrowUpRight/></div>
  <div className="projectTitle"><h3><a href={'#case-'+p.slug}>{p.title}</a></h3><small>{p.client}</small></div>
  <p>{p.summary}</p><div className="caseFooter"><span>{l.caseStudy}<ArrowUpRight/></span><Link href={p.url}>{p.linkLabel}</Link></div>
  </article>)}</div>
  {!!doc.moreProjects.length&&<><button className="more" onClick={()=>setMore(!more)}>{more?l.hideProjects:l.moreProjects}{more?<Minus/>:<Plus/>}</button>
  {more&&doc.moreProjects.map((p,i)=><Link className="listRow" key={i} href={p.url}><strong>{p.title}</strong><p>{p.description}</p><ArrowUpRight/></Link>)}</>}
 </>
}
function Skills({doc}){
 const [show,setShow]=useState(true),l=doc.labels
 const strip=doc.technologies.map((t,i)=><span key={i}>{t.logo&&<img alt="" src={t.logo}/>}{t.name}</span>)
 return <>
  <div className="toolStrip"><div>{strip}</div><div aria-hidden="true">{strip}</div></div>
  <button className="more" aria-expanded={show} onClick={()=>setShow(!show)}>{show?l.hideSkills:l.viewSkills}{show?<Minus/>:<Plus/>}</button>
  {show&&<div className="skillGrid">{doc.skills.map((s,i)=>{
     const project=doc.projects.find(p=>p.visible&&p.slug===s.project)
     // Commas separate skills, except inside brackets.
     return <div key={i} className="skillCard"><div><h3>{s.title}</h3>{project&&<a href={'#case-'+project.slug}>{project.title}<ArrowUpRight/></a>}</div>
       <ul>{s.tools.split(/,\s*(?![^()]*\))/).filter(Boolean).map(t=><li key={t}>{t}</li>)}</ul></div>
  })}</div>}
 </>
}
// A looping explainer. Each step lasts STEP seconds and can be opened directly.
const STEP=4
function Demo({v,paused}){
 const ref=useRef(null),view=useRef(null),stop=useRef(paused)
 const [step,setStep]=useState(0),[ready,setReady]=useState(false)
 stop.current=paused
 useEffect(()=>{
   let cancelled=false
   const canvas=ref.current
   const near=new IntersectionObserver(([e])=>{
     if(!e.isIntersecting)return
     near.disconnect()
     import('./ventures').then(({startDemo})=>cancelled?null:startDemo(canvas,v.demo,{paused:stop.current,onTime:t=>setStep(Math.floor(t%(STEP*4)/STEP))})).then(started=>{
       if(cancelled||!started){started?.dispose();return}
       view.current=started
       started.pause(stop.current)
       setReady(true)
     }).catch(()=>{})
   },{rootMargin:'500px'})
   near.observe(canvas)
   return()=>{cancelled=true;near.disconnect();view.current?.dispose();view.current=null;setReady(false)}
 },[v.demo])
 useEffect(()=>view.current?.pause(paused),[paused])
 return <div className={'demo'+(ready?' ready':'')}>
   <canvas ref={ref} aria-hidden="true"/>
   <ol>{v.steps.slice(0,4).map((s,i)=><li key={i}><button aria-pressed={i===step} onClick={()=>view.current?.seek(i*STEP+(paused?2.6:0))}><b>{i+1}. {s.title}</b><span>{s.description}</span></button></li>)}</ol>
   {v.note&&<small>{v.note}</small>}
 </div>
}
function Venture({v,paused,children}){
 const demo=v.demo&&v.demo!=='none'
 return <div className={'experiment'+(demo?' withDemo':'')}>
   <div><div><small>{v.stage}</small><h3>{v.name}</h3><h4>{v.question}</h4></div><div><p>{v.description}</p><p>{v.goal}</p><Links items={v.links}/></div></div>
   {demo?<Demo v={v} paused={paused}/>:v.image?<img alt="" src={v.image}/>:children}
 </div>
}
function Career({doc}){
 return <>{doc.jobs.map((job,i)=><details key={i} open={job.open}>
  <summary><span><strong>{job.company}</strong><span>{job.role} · {job.location}</span></span><time>{job.dates}</time><ChevronDown/></summary>
  {job.achievements.map((item,j)=><p key={j}>{item.description}</p>)}
 </details>)}{!!doc.education.length&&<h3 className="edu">{doc.labels.education}</h3>}
 {doc.education.map((e,i)=><div className="listRow" key={i}><strong>{e.school}</strong><p>{e.degree}</p><time>{e.dates}</time></div>)}</>
}
function Activity({data:saved,labels}){
 const [live,setLive]=useState(null)
 useEffect(()=>{
   let current=true
   // The saved counts show first, and stay if GitHub cannot be reached.
   fetch('/api/portfolio?action=activity').then(r=>r.ok?r.json():null)
     .then(fresh=>{if(current&&fresh?.contributions)setLive(fresh)}).catch(()=>{})
   return()=>{current=false}
 },[])
 const data={...saved,...live}
 const values=data.contributions?data.contributions.split(',').map(Number):[]
 const stamp=i=>new Date(Date.parse(data.start)+i*86400000).toLocaleDateString('en-GB',{timeZone:'UTC',dateStyle:'medium'})
 return <><Link className="account" href={data.url}>{data.username}<ArrowUpRight/></Link>
 {!!values.length&&<><div className="heatWrap"><div className="heat" aria-label="Daily GitHub contributions">{values.map((n,i)=>{
   const level=n===0?0:n<3?1:n<8?2:n<16?3:4
   const tip=stamp(i)+' · '+n+' '+labels.contributions
   return <span className={'heatCell level-'+level} role="img" tabIndex="0" aria-label={tip} data-tip={tip} title={tip} key={i}/>
 })}</div></div>
 <div className="caseFooter"><span>{values.reduce((sum,n)=>sum+n,0).toLocaleString()} {labels.contributions}</span><span>{stamp(0)} – {stamp(values.length-1)}</span></div></>}</>
}
function Contact({doc}){
 const {profile:p,contact:c,labels:l}=doc
 const [copied,setCopied]=useState(false)
 return <><h3>{c.headline}</h3><p>{c.message}</p>
 {p.email&&<div className="email"><a href={'mailto:'+p.email+'?subject='+encodeURIComponent(c.subject)}>{p.email}</a><button title={l.copy} aria-label={l.copy} onClick={async()=>{
    try{await navigator.clipboard.writeText(p.email);setCopied(true);setTimeout(()=>setCopied(false),2000)}
    catch{const range=new Range();range.selectNodeContents(document.querySelector('.email a'));getSelection().removeAllRanges();getSelection().addRange(range)}
 }}>{copied?<Check/>:<Copy/>}</button>{copied&&<small role="status">{l.copied}</small>}</div>}
 <Links items={c.links}/><div className="end">{c.copyright}<a href="#top">{l.top}<ArrowUp/></a></div></>
}
function Profile({doc}){
 const [alternate,setAlternate]=useState(false),p=doc.profile
 const img=alternate?p.alternatePortrait:p.portrait
 return <div className="social"><button aria-label={doc.labels.switchPortrait} disabled={!p.alternatePortrait} onClick={()=>setAlternate(!alternate)}>{img&&<img alt="" src={img}/>}</button><Links compact items={p.socials}/></div>
}
function Finder({links,labels:l,onClose}){
 const [term,setTerm]=useState('')
 const hits=links.filter(([label])=>label.toLowerCase().includes(term.toLowerCase()))
 return <Modal title={l.search} onClose={onClose}><div className="finder"><input autoFocus placeholder={l.search} value={term} onChange={e=>setTerm(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.nextElementSibling?.click()}}/>
 {hits.map(([name,url],i)=><a key={i} href={url} onClick={onClose}>{name}<ArrowUpRight/></a>)}{!hits.length&&<p>{l.empty}</p>}</div></Modal>
}
export default function Portfolio({content:doc}){
 const {profile:p,labels:l,appearance:a,venture:v}=doc
 const sections=doc.sections.filter(s=>s.visible),work=sections.find(s=>s.kind==='work'),contact=sections.find(s=>s.kind==='contact')
 const [light,mode]=useState(false),[open,menu]=useState(false),[find,search]=useState(false)
 const [paused,pause]=useState(!a.motion||matchMedia('(prefers-reduced-motion: reduce)').matches)
 const [hash,setHash]=useState(location.hash)
 const projects=doc.projects.filter(p=>p.visible)
 const index=projects.findIndex(p=>hash==='#case-'+p.slug),current=projects[index]
 const toggle=()=>menu(false)
 const close=()=>{history.replaceState(null,'',location.pathname+location.search);setHash('')}
 useEffect(()=>{
   const change=()=>{setHash(location.hash);menu(false);search(false)}
   const key=e=>{
     if(e.key==='Escape')menu(false)
     if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'&&!document.querySelector('.case')){e.preventDefault();search(x=>!x)}
   }
   const reduce=matchMedia('(prefers-reduced-motion: reduce)')
   const motion=()=>pause(reduce.matches||!a.motion)
   reduce.addEventListener('change',motion)
   window.addEventListener('hashchange',change);window.addEventListener('keydown',key)
   if(location.hash&&!location.hash.startsWith('#case-'))setTimeout(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'}),50)
   return()=>{window.removeEventListener('hashchange',change);window.removeEventListener('keydown',key);reduce.removeEventListener('change',motion)}
 },[a.motion])
 useEffect(()=>{
   document.title=doc.seo.title
   document.querySelector('meta[name=description]').content=doc.seo.description
   document.querySelector('link[rel=icon]').href=doc.seo.favicon
   for(const field of ['title','description','image']){
     let meta=document.querySelector('meta[property="og:'+field+'"]')
     if(!meta){meta=document.createElement('meta');meta.setAttribute('property','og:'+field);document.head.append(meta)}
     meta.content=doc.seo[field]
   }
 },[doc.seo])
 const talk=contact?'#'+contact.id:p.email?'mailto:'+p.email:null
 const stopped=paused||!!current||find
 const theme={'--accent':a.accent,'--sky':a.secondAccent,'--glow':a.glow,'--bg':a.background,'--display':a.font}
 return <div id="top" style={theme} className={'site'+(light?' light':'')+(stopped?' paused':'')}>
 <a className="skip" href="#main">{l.skip}</a>
 <div className="opening">
  {a.starfield&&<div className="starfield" aria-hidden="true">{Array.from({length:160},(_,i)=><i key={i} style={{left:(i*47.77%100)+'%',top:(i*i*43.111%100)+'%',opacity:(i%9+1)*.075,animationDelay:-i*.83+'s'}}/>)}</div>}
  <header className="wrap">
    <a className="logo" href="#top" aria-label={l.home}>{p.logo&&<img src={p.logo} alt=""/>}{p.wordmark}</a>
    <nav className={open?'open':''}>{sections.filter(s=>s.inMenu).map(s=><a href={'#'+s.id} key={s.id} onClick={toggle}>{s.menuLabel||s.title}</a>)}</nav>
    <div className="actions">
     <button aria-label={l.search} onClick={()=>search(true)}><Search/></button>
     <button aria-label={paused?l.play:l.pause} title={paused?l.play:l.pause} onClick={()=>pause(!paused)}>{paused?<Play/>:<Pause/>}</button>
     {a.lightOption&&<button aria-label={l.theme} onClick={()=>mode(!light)}>{light?<Moon/>:<Sun/>}</button>}
     {l.contact&&<Link href={talk} className="outline">{l.contact}<ArrowUpRight/></Link>}
     <button className="hamburger" aria-label={l.menu} aria-expanded={open} onClick={()=>menu(!open)}>{open?<X/>:<Menu/>}</button>
    </div>
  </header>
  <div className="wrap hero">
    <div className="identity">
      {p.availability&&<div className="status"><i className={p.available?'online':''}/>{p.availability}</div>}
      <h1>{p.firstName}<br/><span>{p.lastName}</span><em>.</em></h1>
      <div className="role">{p.role}</div>
      <p>{p.intro}</p>
      <div className="cta">{work&&l.work&&<a className="primary" href={'#'+work.id}>{l.work}<ArrowDownRight/></a>}
        {p.resume&&l.resume&&<a className="secondary" href={p.resume} download={p.firstName+'-'+p.lastName+'-Resume.pdf'}><Download/>{l.resume}</a>}
      </div>
    </div>
    <Stage doc={doc} light={light} paused={stopped}/>
  </div>
  <div className="wrap under"><Profile doc={doc}/><div className="rule"/><Clock profile={p}/></div>
 </div>
 <main className="wrap" id="main">
 {sections.map(s=><section className={'block '+s.kind} id={s.id} key={s.id}>
   <h2>{s.title}<em>.</em></h2>{s.intro&&<p className="sectionIntro">{s.intro}</p>}
   {s.image&&<img className="feature" src={s.image} alt=""/>}
   {s.body&&<p className="content">{s.body}</p>}
   {s.kind==='work'&&<Work doc={doc} paused={stopped}/>}
   {s.kind==='skills'&&<Skills doc={doc}/>}
   {s.kind==='experience'&&<Career doc={doc}/>}
   {s.kind==='venture'&&<>
     <Venture v={v} paused={stopped}><Sculpture small shape="Helix" appearance={a} light={light} paused={stopped}/></Venture>
     {doc.moreVentures?.filter(x=>x.visible).map((x,i)=><Venture v={x} key={i} paused={stopped}><Sculpture small shape="Orbit" appearance={a} light={light} paused={stopped}/></Venture>)}
   </>}
   {s.kind==='activity'&&<Activity data={doc.activity} labels={l}/>}
   {s.kind==='contact'&&<Contact doc={doc}/>}
   {!!s.links.length&&<Links items={s.links}/>}
 </section>)}
 </main>
 {current&&<CaseStudy key={current.slug} paused={paused} speed={a.speed} p={current} l={l} next={projects.length>1?projects[(index+1)%projects.length]:null} close={close}/>}
 {find&&<Finder labels={l} onClose={()=>search(false)} links={[...sections.map(s=>[s.title,'#'+s.id]),...projects.map(p=>[p.title,'#case-'+p.slug]),[l.resume,p.resume]].filter(i=>i[1])}/>}
 </div>
}
