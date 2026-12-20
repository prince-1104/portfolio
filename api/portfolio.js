import {connect} from '../server/db.js'
import {handler} from '../server/handler.js'
let serve
export default async function portfolio(req,res){
 if(!process.env.DATABASE_URL){
   res.statusCode=503
   res.setHeader('Content-Type','application/json')
   return res.end(JSON.stringify({error:'Configure DATABASE_URL and run setup.'}))
 }
 serve??=handler(connect())
 return serve(req,res)
}
