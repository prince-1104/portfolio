import {scrypt,randomBytes,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {digest} from './db.js'
import {storage,saveAsset,fetchAsset,deleteAsset,mediaUrl} from './storage.js'
import {fetchCalendar} from './github.js'
import {contentSchema} from '../src/validate.js'

const derive=promisify(scrypt)
const key=()=>randomBytes(32).toString('base64url')
const hash=async (pw,salt)=>Buffer.from(await derive(pw,salt,64,{N:131072,r:8,p:1,maxmem:192*1024*1024})).toString('hex')
const equal=(a,b)=>!!a&&!!b&&a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b))
async function encode(pw){
 const salt=key()
 return salt+':'+await hash(pw,salt)
}
async function verifies(pw,encoded){
 if(!encoded||!pw)return false
 const [salt,expected]=encoded.split(':')
 return equal(await hash(pw,salt),expected)
}
async function read(req){
 if(req.body!==undefined)return typeof req.body==='string'?JSON.parse(req.body):req.body
 const chunks=[]
 let n=0
 for await(const part of req){n+=part.length;if(n>4150000)throw Error('Size');chunks.push(part)}
 return JSON.parse(Buffer.concat(chunks).toString())
}
async function throttle(q,ip){
 // Atomic counters shared across serverless instances.
 const rows=await q(`INSERT INTO prince_portfolio.throttle AS t (key,started,attempts)
  VALUES ($1,now(),1),('global',now(),1) ON CONFLICT (key) DO UPDATE SET
  attempts=CASE WHEN t.started<now()-interval '10 minutes' THEN 1 ELSE t.attempts+1 END,
  started=CASE WHEN t.started<now()-interval '10 minutes' THEN now() ELSE t.started END
  RETURNING key,attempts`,[digest(ip)])
 return rows.every(r=>r.attempts <= (r.key==='global'?90:12))
}
function local(req){return !process.env.VERCEL && /^(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(req.headers.host||'')}
export function handler(query,calendar=fetchCalendar) {
 return async (req,res)=>{
  const send=(status,data)=>{
    res.statusCode=status
    res.setHeader('Content-Type','application/json; charset=utf-8')
    res.end(JSON.stringify(data))
  }
  const ok=data=>send(200,data||{ok:true})
  const error=(status,message)=>send(status,{error:message})
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Cross-Origin-Resource-Policy','same-origin')
  try{
   const url=new URL(req.url,'https://portfolio.invalid')
   const action=url.searchParams.get('action')||'content'
   const get=req.method==='GET'
   if(!get&&req.method!=='POST')return error(405,'Unsupported method')
   if(get&&action==='content'){
     const [data]=await query('SELECT content,revision FROM prince_portfolio.site')
     if(!data)return error(503,'Portfolio is not configured')
     // Browsers always ask again; Vercel answers from its nearest cache and refreshes it in the background.
     res.setHeader('Cache-Control','public, max-age=0, must-revalidate')
     res.setHeader('Vercel-CDN-Cache-Control','max-age=60, stale-while-revalidate=86400')
     return ok(data)
   }
   if(get&&action==='activity'){
     // The username comes from the published content, never from the visitor.
     const [data]=await query("SELECT content->'activity'->>'username' AS username FROM prince_portfolio.site")
     let fresh
     try{fresh=await calendar(data?.username)}catch(e){
       console.error('GitHub calendar unavailable',e.message)
       return error(502,'GitHub activity is unavailable')
     }
     // Ask GitHub at most every six hours. An error is never cached, and the page keeps its saved counts.
     res.setHeader('Cache-Control','public, max-age=0, must-revalidate')
     res.setHeader('Vercel-CDN-Cache-Control','max-age=21600, stale-while-revalidate=604800')
     return ok(fresh)
   }
   if(get&&action==='file'){
     const file=await fetchAsset(query,url.searchParams.get('id'))
     if(!file)return error(404,'File not found')
     res.setHeader('Content-Type',file.mime)
     res.setHeader('Cache-Control','public, max-age=3600')
     res.setHeader('Content-Security-Policy',"default-src 'none'; sandbox")
     if(file.mime==='application/pdf')res.setHeader('Content-Disposition','attachment; filename="Resume.pdf"')
     return res.end(Buffer.from(file.data))
   }
   const dev=local(req)
   const host=req.headers.host
   const sessionName=dev?'portfolio_session':'__Host-portfolio_session'
   const cookie=req.headers.cookie?.split(/; */).find(c=>c.startsWith(sessionName+'='))?.slice(sessionName.length+1)
   function setCookie(value){
     res.setHeader('Set-Cookie',sessionName+'='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+(value?'28800':'0')+(dev?'':'; Secure'))
   }
   if(!get&&(req.headers.origin!==(dev?'http://':'https://')+host||req.headers['x-portfolio']!=='studio'||
    req.headers['content-type']?.split(';')[0]!=='application/json'))return error(403,'Request origin not allowed')
   const sessionHash=digest(cookie||'')
   const [owner]=await query(`SELECT password IS NOT NULL AS configured,
    coalesce(session_hash=$1 AND expires>now(),false) AS signed FROM prince_portfolio.owner`,[sessionHash])
   if(!owner)return error(503,'Run database setup first')
   if(get&&action==='status')return ok(owner)
   let body
   if(!get){
     if(Number(req.headers['content-length'])>4150000)return error(413,'Upload is too large')
     try{body=await read(req)}catch{return error(400,'Invalid JSON')}
     if(!body||typeof body!=='object')return error(400,'Invalid request')
   }
   if(!get&&['setup','login','password','one-time'].includes(action)){
     if(['password','one-time'].includes(action)&&!owner.signed)return error(401,'Sign in again')
     if(action==='setup'&&owner.configured)return error(409,'Setup is already complete')
     const ip=process.env.VERCEL?req.headers['x-vercel-forwarded-for']?.split(',')[0]:req.socket?.remoteAddress
     if(!await throttle(query,ip||'unknown'))return error(429,'Too many attempts. Try again in 10 minutes.')
     const secret=typeof body.secret==='string'&&body.secret.length<=256?body.secret:''
     const password=typeof body.password==='string'?body.password:''
     const token=key(),tokenHash=digest(token)
     const deny=()=>error(401,'Check your password or access code')
     const [auth]=await query('SELECT setup_hash,password FROM prince_portfolio.owner')
     const activate=`session_hash=$1,expires=now()+interval '8 hours'`
     let result
     if(action==='setup'||action==='password'){
       if(password.length<12||password.length>256)return error(400,'Choose a password of 12–256 characters')
       const first=action==='setup'
       if(first?!equal(digest(secret),auth.setup_hash):!await verifies(secret,auth.password))return deny()
       const where=first?'password IS NULL AND setup_hash=$3':'session_hash=$3 AND expires>now()'
       result=await query(`UPDATE prince_portfolio.owner SET ${activate},password=$2,setup_hash=NULL,
           otp_hash=NULL,otp_expires=NULL WHERE ${where} RETURNING id`,[tokenHash,await encode(password),first?digest(secret):sessionHash])
     }else if(action==='one-time'){
       if(!await verifies(secret,auth.password))return deny()
       const code='once-'+randomBytes(18).toString('base64url')
       const rows=await query(`UPDATE prince_portfolio.owner SET otp_hash=$1,otp_expires=now()+interval '10 minutes'
        WHERE session_hash=$2 AND expires>now() RETURNING id`,[digest(code),sessionHash])
       return rows.length?ok({code}):deny()
     }else{
       if(!auth.password)return deny()
       if(body.useCode===true){
         result=await query(`UPDATE prince_portfolio.owner SET ${activate},otp_hash=NULL,otp_expires=NULL
           WHERE otp_hash=$2 AND otp_expires>now() RETURNING id`,[tokenHash,digest(secret)])
       }else{
         if(!await verifies(secret,auth.password))return deny()
         result=await query(`UPDATE prince_portfolio.owner SET ${activate} WHERE password=$2 RETURNING id`,[tokenHash,auth.password])
       }
     }
     if(!result.length)return deny()
     setCookie(token)
     await query("DELETE FROM prince_portfolio.throttle WHERE started<now()-interval '1 day'")
     return ok()
   }
   if(!owner.signed)return error(401,'Sign in again')
   if(get&&action==='dashboard'){
    const [site]=await query('SELECT content,revision,published,previous FROM prince_portfolio.site')
    const assets=await query('SELECT id,filename,mime,backend,bytes FROM prince_portfolio.media ORDER BY uploaded DESC')
    return ok({...site,storage,assets:assets.map(a=>({...a,url:mediaUrl(a.id)}))})
   }
   if(get)return error(405,'POST required')
   if(action==='logout'){
     await query('UPDATE prince_portfolio.owner SET session_hash=NULL,expires=NULL WHERE session_hash=$1',[sessionHash])
     setCookie('')
     return ok()
   }
   if(action==='publish'){
     const check=contentSchema.safeParse(body.content)
     if(!check.success){
       const issue=check.error.issues[0]
       return error(400,issue.path.join(' / ')+' — '+issue.message)
     }
     if(!Number.isSafeInteger(body.revision))return error(400,'Missing revision')
     const [row]=await query(`UPDATE prince_portfolio.site SET revision=revision+1,previous=content,content=$1::jsonb,
      published=now() WHERE revision=$2 AND EXISTS(SELECT 1 FROM prince_portfolio.owner WHERE session_hash=$3 AND expires>now())
      RETURNING revision,published`,[JSON.stringify(check.data),body.revision,sessionHash])
     return row?ok(row):error(409,'A newer revision exists or your session ended. Export your draft before reloading.')
   }
   if(action==='upload'){
     const media=await saveAsset(query,body)
     return media?ok(media):error(400,'Choose a valid PNG, JPEG, WebP or PDF up to 3 MB.')
   }
   if(action==='remove'){
     return await deleteAsset(query,body.id)?ok():error(409,'File missing or referenced by the current or previous version.')
   }
   return error(404,'Unknown action')
  }catch(e){
   console.error('Portfolio operation failed',e.code||e.name)
   if(!res.headersSent)error(503,'Service unavailable. Check the database and storage settings.')
   else res.end()
  }
 }
}

