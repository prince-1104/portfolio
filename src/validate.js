import {z} from 'zod'
import {buildSchema} from './model.js'
export const contentSchema=buildSchema(z).superRefine((doc,ctx)=>{
 const issues=(key,message)=>ctx.addIssue({code:'custom',path:[key],message})
 for(const [group,key] of [['projects','slug'],['sections','id']]){
   const seen=new Set(['top','admin'])
   for(const item of doc[group]){
     if(seen.has(item[key])||item[key].startsWith('case-'))issues(group,'Choose unique IDs. The case- prefix is reserved.')
     seen.add(item[key])
   }
 }
 if(!doc.appearance.scenes.length)issues('appearance','Keep at least one scene')
 if(doc.projects.some(p=>p.scenarios.some(s=>!s.steps.length)))issues('projects','Each demo scenario needs at least one step')
 if(JSON.stringify(doc).length>350000)issues('profile','Portfolio content is too large')
})

