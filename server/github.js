// Reads the contribution calendar GitHub shows on a public profile. It needs no token,
// and it holds only what a signed-out visitor to that profile can already see.
const attr=(tag,name)=>tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1]

export function parseCalendar(html){
 const counts=new Map()
 for(const [,tag,text] of html.matchAll(/<tool-tip\b([^>]*)>([^<]*)</g)){
   const found=text.trim().match(/^(No|[\d,]+) contributions?\b/)
   if(found)counts.set(attr(tag,'for'),found[1]==='No'?0:Number(found[1].replaceAll(',','')))
 }
 const days=[...html.matchAll(/<td\b[^>]*\sdata-date="[^>]*>/g)]
   .map(([tag])=>({date:attr(tag,'data-date'),count:counts.get(attr(tag,'id'))}))
   .sort((a,b)=>a.date<b.date?-1:1)
 // The chart draws one square per day from the start date, so a gap or an unread count would shift every later square.
 const first=Date.parse(days[0]?.date)
 if(days.length<300||days.length>371||days.some((d,i)=>d.count===undefined||Date.parse(d.date)!==first+i*86400000))
   throw Error('Unexpected GitHub calendar')
 return {start:days[0].date,contributions:days.map(d=>d.count).join(',')}
}

export async function fetchCalendar(username){
 const name=String(username||'').trim().replace(/^@/,'')
 if(!/^[a-z\d](?:[a-z\d-]{0,38})$/i.test(name))throw Error('Invalid GitHub username')
 const response=await fetch('https://github.com/users/'+name+'/contributions',{
   headers:{Accept:'text/html','Accept-Language':'en'},signal:AbortSignal.timeout(8000)
 })
 if(!response.ok)throw Error('GitHub answered '+response.status)
 return parseCalendar(await response.text())
}
