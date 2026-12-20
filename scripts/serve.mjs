import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import api from '../api/portfolio.js'

const port=Number(process.env.PORT||4173)
const root=path.resolve('dist')
const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.pdf':'application/pdf','.woff2':'font/woff2','.jpg':'image/jpeg','.png':'image/png'}
let handle=api
if(process.argv.includes('--test')){
 const {PGlite}=await import('@electric-sql/pglite')
 const {handler}=await import('../server/handler.js')
 const {migrate}=await import('../server/db.js')
 const db=new PGlite()
 const q=async(sql,args)=>(await db.query(sql,args)).rows
 await migrate(q,'test-only-setup-key-for-local-testing')
 handle=handler(q)
}
http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost')
 if(url.pathname==='/api/portfolio')return handle(req,res)
 const file=path.resolve(root,['/','/admin','/admin/'].includes(url.pathname)?'index.html':'.'+decodeURIComponent(url.pathname))
 if(!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
   res.writeHead(404).end()
   return
 }
 res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream')
 fs.createReadStream(file).pipe(res)
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port))
