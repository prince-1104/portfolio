import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseCalendar,fetchCalendar} from '../server/github.js'

// Same layout as GitHub's page: one table row per weekday, with the counts in separate tool-tip elements.
function page(total,count,start='2025-12-21'){
 const rows=Array.from({length:7},()=>'')
 let tips=''
 for(let i=0;i<total;i++){
   const date=new Date(Date.parse(start)+i*86400000).toISOString().slice(0,10)
   const id='contribution-day-component-'+i%7+'-'+Math.floor(i/7)
   const n=count(i)
   rows[i%7]+=`<td tabindex="0" data-ix="${Math.floor(i/7)}" style="width: 10px" data-date="${date}" id="${id}" data-level="0" role="gridcell" class="ContributionCalendar-day"></td>`
   if(n!==undefined)tips+=`<tool-tip id="tooltip-${i}" for="${id}" popover="manual" class="sr-only position-absolute">${n===0?'No contributions':n.toLocaleString('en')+(n===1?' contribution':' contributions')} on a day.</tool-tip>\n`
 }
 return '<h2>1,289 contributions in the last year</h2><table>'+rows.map(r=>'<tr>'+r+'</tr>').join('')+'</table>'+tips
}

test('reads the calendar in date order',()=>{
 const counts=[0,1,3,1204]
 const result=parseCalendar(page(369,i=>counts[i%4]))
 assert.equal(result.start,'2025-12-21')
 assert.equal(result.contributions,Array.from({length:369},(_,i)=>counts[i%4]).join(','))
})
test('rejects a page it cannot read in full',()=>{
 assert.throws(()=>parseCalendar('<html>Sign in</html>'))
 assert.throws(()=>parseCalendar(page(369,i=>i===200?undefined:2)))
 assert.throws(()=>parseCalendar(page(369,()=>1).replace(/<td[^>]*data-date="2026-03-02"[^>]*>/,'')))
})
test('accepts only a GitHub username',async()=>{
 for(const name of ['','../login','a b','x/y?z'])await assert.rejects(fetchCalendar(name),/Invalid GitHub username/)
})
