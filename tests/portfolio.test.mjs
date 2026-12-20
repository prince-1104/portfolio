import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PGlite} from '@electric-sql/pglite'
import {handler} from '../server/handler.js'
import {migrate} from '../server/db.js'
import {contentSchema} from '../src/validate.js'
import seed from '../server/seed.json' with {type:'json'}
import http from 'node:http'

test('published content, private setup, single-use codes, concurrency and assets',async t=>{
 const db=new PGlite()
 const query=async(sql,args)=>(await db.query(sql,args)).rows
 const secret='isolated-account-random-test-key-xx'
 const password='test-only-local-passphrase'
 await migrate(query,secret)
 const server=http.createServer(handler(query))
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 t.after(async()=>{server.close();await db.close()})
 const origin='http://127.0.0.1:'+server.address().port
 let cookie=''
 async function call(action,body,opts={}){
   const r=await fetch(origin+'/api/portfolio?action='+action,{method:body?'POST':'GET',headers:{cookie,origin,'content-type':'application/json','x-portfolio':'studio',...opts},body:JSON.stringify(body)})
   if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
   return [r.status,await r.json()]
 }
 assert(contentSchema.safeParse(seed).success)
 assert.equal((await call('dashboard'))[0],401)
 assert.equal((await call('setup',{secret,password},{origin:'https://example.org'}))[0],403)
 assert.equal((await call('setup',{secret:'invalid',password}))[0],401)
 assert.equal((await call('setup',{secret,password}))[0],200)
 assert.equal((await call('setup',{secret,password}))[0],409)
 assert.equal((await call('dashboard'))[0],200)
 const first=cookie
 const [,otp]=await call('one-time',{secret:password})
 assert(otp.code)
 await call('logout',{})
 assert.equal((await call('dashboard'))[0],401)
 const login={secret:otp.code,useCode:true}
 assert.equal((await call('login',login))[0],200)
 assert.equal((await call('login',login))[0],401)
 assert.equal((await call('dashboard',undefined,{cookie:first}))[0],401)
 const content=structuredClone(seed)
 content.profile.firstName='Changed'
 content.profile.socials[0].url='javascript:invalid'
 assert.equal((await call('publish',{content,revision:1}))[0],400)
 content.profile.socials=[]
 assert.equal((await call('publish',{content,revision:1}))[0],200)
 assert.equal((await call('publish',{content,revision:1}))[0],409)
 assert.equal((await call('content'))[1].content.profile.firstName,'Changed')
 assert.equal((await call('dashboard'))[1].previous.profile.firstName,seed.profile.firstName)
 const data=Buffer.from('%PDF-1.5 demo content')
 const [,asset]=await call('upload',{filename:'cv.pdf',data:data.toString('base64'),mime:'application/pdf'})
 assert(asset.url)
 assert.deepEqual(Buffer.from(await (await fetch(origin+asset.url)).arrayBuffer()),data)
 assert.equal((await call('remove',{id:asset.id}))[0],200)
 assert.equal((await call('password',{secret:password,password:'another-long-string'}))[0],200)
 await call('logout',{})
 assert.equal((await call('login',{secret:password}))[0],401)
 assert.equal((await call('login',{secret:'another-long-string'}))[0],200)
 assert.equal((await migrate(query,secret)).configured,true)
 assert.equal((await call('content'))[1].revision,2)
})

