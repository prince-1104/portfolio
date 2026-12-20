// Shared structure for the editor, new records and server-side validation.
export const symbols = 'choice:github,linkedin,x,mail,globe,code,book,phone,arrow'
const artwork = 'choice:voice,search,audio,orbit,helix'
const link = {label:'text',url:'url',icon:symbols}
const scenario = {name:'text',steps:[{title:'text',display:'text',result:'text',description:'long'}]}
const demo = {demo:'choice:none,pendant,muscle',steps:[{title:'text',description:'long'}],note:'text'}
const project = {
  title:'required',slug:'slug',visible:'bool',category:'text',client:'text',date:'text',
  summary:'long',image:'image',artwork,metric:'text',caption:'text',details:'long',stack:'long',
  linkLabel:'text',url:'url',scenarios:[scenario],
  architecture:[{title:'text',description:'long'}],notes:[{title:'text',description:'long'}],
  benchmark:'long',results:[{label:'text',recall:'text',ranking:'text',latency:'text'}]
}
export const model = {
  profile:{
    firstName:'required',lastName:'text',role:'text',intro:'long',availability:'text',available:'bool',
    location:'text',timeZone:'timezone',portrait:'image',alternatePortrait:'image',logo:'image',wordmark:'text',
    resume:'pdf',email:'email',socials:[link],showClock:'bool'
  },
  appearance:{
    accent:'color',secondAccent:'color',glow:'color',background:'color',motion:'bool',spaceship:'bool',
    speed:'speed',starfield:'bool',lightOption:'bool',font:'choice:Archivo,Inter',
    scenes:[{name:'required',shape:'choice:Hyperloop,Orbit,Helix',backgroundImage:'image',description:'long'}]
  },
  highlights:[{title:'required',value:'text',description:'long',linkLabel:'text',url:'url'}],
  sections:[{title:'required',kind:'choice:work,skills,experience,venture,activity,contact,custom',
    id:'slug',inMenu:'bool',visible:'bool',menuLabel:'text',intro:'long',image:'image',body:'long',links:[link]}],
  projects:[project],
  moreProjects:[{title:'required',description:'long',url:'url'}],
  skills:[{title:'required',tools:'long',project:'text'}],
  technologies:[{name:'required',logo:'image'}],
  jobs:[{company:'required',role:'text',dates:'text',location:'text',open:'bool',achievements:[{description:'long'}]}],
  education:[{school:'required',degree:'text',dates:'text'}],
  venture:{name:'text',stage:'text',question:'text',description:'long',goal:'long',image:'image',links:[link],...demo},
  moreVentures:[{name:'required',visible:'bool',stage:'text',question:'text',description:'long',goal:'long',image:'image',links:[link],...demo}],
  activity:{username:'text',url:'url',start:'date',contributions:'counts'},
  contact:{headline:'text',message:'long',subject:'text',copyright:'text',links:[link]},
  labels:{
    contact:'text',work:'text',resume:'text',all:'text',moreProjects:'text',hideProjects:'text',caseStudy:'text',next:'text',
    education:'text',viewSkills:'text',hideSkills:'text',contributions:'text',copy:'text',copied:'text',
    top:'text',back:'text',demo:'text',play:'text',pause:'text',design:'text',notes:'text',benchmark:'text',
    method:'text',recall:'text',ranking:'text',median:'text',search:'text',empty:'text',close:'text',
    prevScene:'text',nextScene:'text',theme:'text',switchPortrait:'text',menu:'text',home:'text',skip:'text'
  },
  seo:{title:'required',description:'long',image:'image',favicon:'image'}
}
export const labels = {
  profile:'Profile & links',appearance:'Theme & motion',sections:'Page layout',highlights:'Popup highlights',
  projects:'Projects',moreProjects:'Other work',skills:'Skill groups',technologies:'Tool strip',jobs:'Experience',
  education:'Education',venture:'100x Build',moreVentures:'More ventures',activity:'GitHub chart',contact:'Contact & footer',
  labels:'Interface text',seo:'Page metadata'
}
export function blank(type) {
  if(Array.isArray(type))return []
  if(typeof type==='object')return Object.fromEntries(Object.entries(type).map(([k,t])=>[k,blank(t)]))
  if(type.startsWith('choice:'))return type.slice(7).split(',')[0]
  if(type==='slug')return 'item-'+crypto.randomUUID().slice(0,8)
  if(type==='bool')return true
  if(type==='speed')return 1
  if(type==='color')return '#aa92ff'
  if(type==='timezone')return 'Asia/Kolkata'
  if(type==='date')return new Date().toISOString().slice(0,10)
  return ''
}
export function buildSchema(z,type=model) {
  if(Array.isArray(type))return z.array(buildSchema(z,type[0])).max(150)
  if(typeof type==='object')return z.strictObject(Object.fromEntries(Object.entries(type).map(([k,t])=>[k,buildSchema(z,t)])))
  if(type.startsWith('choice:'))return z.enum(type.slice(7).split(','))
  const short=z.string().max(200)
  switch(type){
    case 'bool':return z.boolean()
    case 'speed':return z.number().min(.2).max(2)
    case 'slug':return short.regex(/^[a-z][a-z0-9-]{0,63}$/)
    case 'required':return short.trim().min(1)
    case 'color':return short.regex(/^#[\da-fA-F]{6}$/)
    case 'date':return z.iso.date()
    case 'timezone':return short.refine(s=>{try{new Intl.DateTimeFormat('en',{timeZone:s});return true}catch{return false}},'Use an IANA time zone')
    case 'email':return z.union([z.literal(''),z.email()])
    case 'counts':return z.string().max(5000).regex(/^(?:\d{1,6}(?:,\s*\d{1,6}){0,370})?$/)
    case 'long':return z.string().max(6000)
    case 'image':case 'pdf':case 'url':
      return z.string().max(1800).refine(v=>!v||/^https:\/\/[^\s\\]+$/i.test(v)||/^\/(?!\/)[\w./?&=%-]+$/.test(v)||
        (type==='url'&&/^(?:#[-a-z0-9]+|mailto:[^\s]+|tel:[+\d-]+)$/i.test(v)),'Use HTTPS, a local path or a valid contact link')
    default:return short
  }
}
