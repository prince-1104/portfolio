import {randomBytes} from 'node:crypto'
import fs from 'node:fs'
import {connect,migrate} from '../server/db.js'
const key=process.env.ADMIN_SETUP_KEY||randomBytes(24).toString('base64url')
if(!process.env.DATABASE_URL)throw Error('Set DATABASE_URL in .env.local before setup')
if(!process.env.ADMIN_SETUP_KEY)fs.appendFileSync('.env.local','\nADMIN_SETUP_KEY='+key+'\n',{mode:0o600})
try{
 const state=await migrate(connect(true),key)
 console.log('Portfolio revision',state.revision)
 if(state.configured)console.log('Administrator already configured.')
 else if(state.matched){
   fs.mkdirSync('.local',{recursive:true,mode:0o700})
   fs.writeFileSync('.local/setup-key.txt',key,{mode:0o600})
   console.log('Set your password at /admin using the private key in .local/setup-key.txt.')
 }else console.log('Use the key saved by the first setup. Existing setup key left unchanged.')
}catch(e){
 console.error('Database setup failed.',e.code||e.sourceError?.cause?.code||'Check database access.')
 process.exitCode=1
}
