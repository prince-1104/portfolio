import {THREE,mount,studio,bars,tag,paint,picture,glow,check,pedestal,mesh,box,shell,metal,neon,clamp,ramp,pop} from './showcase'

// Investor demos. Both tell a four-step story from left to right, four seconds a step.
export const STEP=4
const V=(x,y,z)=>new THREE.Vector3(x,y,z)
const font=(size,weight=600)=>weight+' '+size+'px Inter, Arial, sans-serif'
const still=new THREE.Object3D()
const zones=[-3.75,-1.15,1.6,4.05]

// Wide screens see the whole story. Narrow ones follow it, one step at a time.
function director(set){
 let wide=true,aspect=2.2,focus=zones[0]
 return {fit(a){aspect=a;wide=a>1.6;set.camera.aspect=a;set.camera.updateProjectionMatrix()},
  move(t,dt,step){
   set.move(t,{x:0,y:0})
   focus+=(zones[step]-focus)*(dt?1-Math.exp(-dt*3.2):1)
   const x=wide?focus*.07:focus,far=wide?9.5*Math.max(1,2.1/aspect):7.3/aspect
   set.camera.position.set(x+Math.sin(t*.3)*.35,wide?2.15:1.75,far)
   set.camera.lookAt(x,wide?1.5:1.45,0)
  }}
}
function person(parent,{top,hair,long=false}){
 const root=new THREE.Group(),skin=shell('#d99a73',{roughness:.45,clearcoat:.3}),cloth=shell(top,{roughness:.5,clearcoat:.35}),mane=shell(hair,{roughness:.35}),dark=shell('#24151c',{roughness:.15})
 root.position.set(zones[0],.2,0);parent.add(root)
 const outline=[[0,0],[.37,.02],[.36,.3],[.35,.5],[.45,.95],[.49,1.2],[.42,1.4],[.2,1.52],[0,1.53]].map(p=>new THREE.Vector2(...p))
 mesh(new THREE.LatheGeometry(new THREE.SplineCurve(outline).getPoints(44),48),cloth,root).scale.z=.66
 mesh(new THREE.CylinderGeometry(.125,.16,.36,28),skin,root,0,1.62)
 const head=new THREE.Group();head.position.y=2.06;root.add(head)
 mesh(new THREE.SphereGeometry(.34,40,32),skin,head).scale.set(.94,1.1,.96)
 const cap=mesh(new THREE.SphereGeometry(.375,40,28,0,Math.PI*2,0,Math.PI*.56),mane,head,0,.05,-.035);cap.rotation.x=-.42;cap.scale.set(1,1.07,1)
 if(long){const fall=mesh(new THREE.SphereGeometry(.38,36,28),mane,head,0,-.28,-.17);fall.scale.set(1.08,1.5,.62)}
 for(const side of [-1,1]){
   mesh(new THREE.SphereGeometry(.038,16,12),dark,head,side*.12,.02,.315)
   const blush=mesh(new THREE.CircleGeometry(.05,20),new THREE.MeshBasicMaterial({color:'#ff7f7a',transparent:true,opacity:.35}),head,side*.19,-.09,.295);blush.rotation.y=side*.5
 }
 const mouth=mesh(new THREE.TorusGeometry(.06,.012,8,24,Math.PI),dark,head,0,-.1,.325)
 const arms=[-1,1].map(side=>{
   const arm=new THREE.Group(),fore=new THREE.Group()
   arm.position.set(side*.5,1.3,0);arm.rotation.z=side*.16;root.add(arm)
   mesh(new THREE.SphereGeometry(.155,28,20),cloth,arm)
   mesh(new THREE.CapsuleGeometry(.1,.42,10,22),skin,arm,0,-.3)
   fore.position.y=-.58;arm.add(fore)
   mesh(new THREE.CapsuleGeometry(.082,.38,10,22),skin,fore,0,-.24)
   mesh(new THREE.SphereGeometry(.1,22,16),skin,fore,0,-.53)
   return {arm,fore}
 })
 return {root,head,arms,
  feel(worry){mouth.rotation.z=worry>.5?0:Math.PI;mouth.position.y=worry>.5?-.17:-.1}}
}
// A round close-up, joined to the place it magnifies by a soft beam.
function closeup(scene,color,from){
 const group=new THREE.Group();group.position.set(zones[1],1.55,.1);scene.add(group)
 const R=1.12
 mesh(new THREE.CircleGeometry(R,72),new THREE.MeshBasicMaterial({color:'#0b0a18',transparent:true,toneMapped:false}),group,0,0,-.32)
 mesh(new THREE.TorusGeometry(R,.062,18,96),metal('#e9e4ff'),group)
 mesh(new THREE.TorusGeometry(R*.955,.014,10,96),neon(color,1.3),group,0,0,.03)
 glow(color,3.6,group,0,0,-.4,.35)
 const shape=new THREE.BufferGeometry().setFromPoints([from,V(zones[1]-.1,1.55+R,-.4),V(zones[1]-.1,1.55-R,-.4)])
 const beam=new THREE.Mesh(shape,new THREE.MeshBasicMaterial({color,transparent:true,opacity:.14,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}))
 beam.renderOrder=-1 // drawn first, so the lens background hides its far end
 scene.add(beam)
 return {group,beam,R}
}
function panel(scene,x,w,h,edge){
 const group=new THREE.Group();group.position.set(x,1.6,0);group.scale.setScalar(1.1);scene.add(group)
 mesh(box(w+.08,h+.08,.09,.14),shell(edge,{emissive:edge,emissiveIntensity:.4}),group,0,0,-.04)
 mesh(box(w,h,.12,.12),shell('#12101f',{roughness:.2}),group)
 const pw=640,ph=Math.round(640*h/w),map=paint(pw,ph,()=>{})
 picture(map,w*.97,h*.97,group,0,0,.068)
 return {group,map}
}
function phone(scene){
 const group=new THREE.Group();group.position.set(zones[3],1.55,.2);group.scale.setScalar(1.1);scene.add(group)
 mesh(box(1.16,2.2,.16,.16),metal('#5a5270'),group)
 mesh(box(1.08,2.12,.165,.14),shell('#0b0914',{roughness:.08}),group,0,0,.006)
 const map=paint(320,640,()=>{})
 picture(map,1.02,2.04,group,0,0,.096)
 return {group,map}
}
const cover=(g,top,bottom)=>{const s=g.createLinearGradient(0,0,0,640);s.addColorStop(0,top);s.addColorStop(1,bottom);g.fillStyle=s;g.beginPath();g.roundRect(0,0,320,640,40);g.fill();g.fillStyle='#07060d';g.beginPath();g.roundRect(112,16,96,24,12);g.fill();g.textAlign='center'}
function stream(scene,color,a,b){
 const path=new THREE.QuadraticBezierCurve3(a,V((a.x+b.x)/2,Math.max(a.y,b.y)+.7,.8),b)
 const dots=Array.from({length:7},()=>{const d=mesh(new THREE.SphereGeometry(.045,14,10),neon(color,1.3),scene);glow(color,.4,d,0,0,0,.6);return d})
 return (t,level)=>dots.forEach((d,i)=>{const k=(t*.55+i/7)%1;path.getPoint(k,d.position);d.scale.setScalar(Math.max(.001,level*Math.sin(k*Math.PI)))})
}

// Doptonin: pendant → skin chemistry → personal baseline → trusted contact.
function pendant(scene){
 const set=studio(scene,{from:'#6b2a5c',to:'#120a1c',floor:'#26142c',key:'#fff0ea',rim:'#ff7fb5'}),camera=director(set)
 pedestal('#ff8fc0',scene,zones[0],0,.82)
 const her=person(scene,{top:'#7a4bd6',hair:'#2a1620',long:true})
 her.root.rotation.y=.14
 const chain=new THREE.CatmullRomCurve3([V(-.17,1.55,.08),V(-.13,1.38,.27),V(0,1.2,.36),V(.13,1.38,.27),V(.17,1.55,.08)])
 mesh(new THREE.TubeGeometry(chain,50,.011,8),metal('#ffe2a8'),her.root)
 const jewel=new THREE.Group();jewel.position.set(0,1.13,.38);her.root.add(jewel)
 mesh(new THREE.SphereGeometry(.1,32,24),metal('#ffd98c'),jewel).scale.set(1,1.2,.5)
 const gem=mesh(new THREE.SphereGeometry(.06,24,18),shell('#ff5fa2',{emissive:'#ff2f86',emissiveIntensity:.8}),jewel,0,0,.035)
 const aura=glow('#ff6fae',.9,jewel,0,0,.08,.6)
 const waves=[0,1,2].map(()=>mesh(new THREE.TorusGeometry(1,.012,8,70),new THREE.MeshBasicMaterial({color:'#ff9cc8',transparent:true,toneMapped:false,depthWrite:false}),jewel))
 const {group:lens,beam}=closeup(scene,'#ff8fc0',V(zones[0]+.1,1.33,.42))
 // Skin below, sensor above, molecules travelling between them
 mesh(box(1.56,.2,.3,.07),shell('#e8a27e'),lens,0,-.5)
 mesh(box(1.36,.2,.3,.07),shell('#d9755f'),lens,0,-.7)
 mesh(box(1.3,.16,.3,.06),metal('#ffd98c'),lens,0,.62)
 const cups=Array.from({length:6},(_,i)=>{const c=mesh(new THREE.TorusGeometry(.075,.024,10,28,Math.PI),shell('#ff8fc0',{emissive:'#ff4d96',emissiveIntensity:.3}),lens,-.5+i*.2,.46,.08);return c})
 tag('Pendant sensor',lens,{height:.25,fill:'#1b1020f2',edge:'#ffd98c90'}).position.set(0,.84,.2)
 tag('Skin',lens,{height:.25,fill:'#1b1020f2',edge:'#e8a27e90'}).position.set(0,-.64,.2)
 const M=34,drops=bars(M,'#ffb04d',lens,0,new THREE.SphereGeometry(.052,16,12))
 const calm=new THREE.Color('#8fd0ff'),hot=new THREE.Color('#ff9a3d'),tint=new THREE.Color()
 const chart=panel(scene,zones[2],2.35,1.9,'#b98cff')
 const rows=[['Hormone marker','#ffa84f',.0],['Heart rate','#ff6f9f',1.7],['Skin response','#8ec5ff',3.1]]
 const plot=(s,rise)=>(g,w,h)=>{
   g.font=font(38);g.fillStyle='#fff';g.fillText('Her live signals',34,56)
   rows.forEach(([name,color,phase],r)=>{
     const y=150+r*112
     g.fillStyle='#ffffff12';g.beginPath();g.roundRect(34,y-18,w-68,44,10);g.fill()
     g.font=font(29,500);g.fillStyle='#e2dcf5';g.fillText(name,36,y-34)
     g.beginPath();g.strokeStyle=color;g.lineWidth=6;g.lineJoin='round'
     for(let i=0;i<=90;i++){
       const u=i/90,local=clamp((u-(1-rise*.75))/.4)
       const pulse=r===1?Math.max(0,Math.sin(u*38+s*5))**8*13:Math.sin(u*15+s*2+phase)*6
       g.lineTo(38+u*(w-76),y+4-pulse-local*local*(3-2*local)*54)
     }
     g.stroke()
   })
   g.textAlign='right';g.font=font(26,500);g.fillStyle='#b9b1d2';g.fillText('shaded = her normal range',w-34,h-22);g.textAlign='left'
 }
 const warn=tag('Danger pattern',scene,{height:.36,fill:'#4a1023f2',edge:'#ff6b8a',dot:'#ff5577'})
 const mobile=phone(scene)
 const alert=on=>g=>{
   cover(g,on?'#6b1f43':'#2b2145','#120c1e')
   g.fillStyle='#fff';g.font=font(32);g.fillText(on?'Alert':'All calm',160,104)
   g.fillStyle='#2e2748';g.beginPath();g.roundRect(26,136,268,232,24);g.fill()
   g.strokeStyle='#ffffff26';g.lineWidth=9;g.beginPath();g.moveTo(26,220);g.lineTo(294,290);g.moveTo(120,136);g.lineTo(92,368);g.moveTo(226,136);g.lineTo(206,368);g.stroke()
   if(on){g.fillStyle='#ff4f80';g.beginPath();g.arc(160,238,28,Math.PI*.85,Math.PI*.15);g.lineTo(160,300);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(160,238,11,0,7);g.fill()}
   g.font=font(25);g.fillStyle='#fff';g.fillText(on?'Location shared':'Connected',160,416)
   g.font=font(24,500);g.fillStyle='#d3c9ea';g.fillText(on?'with her trusted contact':'to trusted contact',160,450)
   g.fillStyle=on?'#ff4f80':'#4a3f70';g.beginPath();g.roundRect(44,500,232,66,33);g.fill();g.fillStyle='#fff';g.font=font(26);g.fillText(on?'Call her':'Ready',160,542)
 }
 let shown=null,tick=0
 const sent=check(mobile.group,.22);sent.position.set(.52,1.02,.18)
 const toChart=stream(scene,'#ffb04d',V(zones[1]+1,1.6,.3),V(zones[2]-1.1,1.6,.3)),toPhone=stream(scene,'#ff5f8f',V(zones[2]+1.1,1.6,.3),V(zones[3]-.4,1.6,.4))
 return {camera:set.camera,fit:camera.fit,update(t,dt){
   const s=t%(STEP*4),end=1-ramp(s,15.2,16),sense=ramp(s,.6,1.6)*end,stress=ramp(s,5.5,9)*end,danger=ramp(s,9.3,9.9)*end,help=ramp(s,12.3,12.9)*end
   camera.move(t,dt,Math.floor(s/STEP))
   her.root.position.y=.2+Math.sin(t*1.5)*.025
   her.head.rotation.set(0,Math.sin(t*.7)*.12+danger*Math.sin(t*5)*.1,0)
   her.feel(danger*(1-help))
   her.arms.forEach(({arm,fore},i)=>{const side=i?1:-1;arm.rotation.z=side*(.16+Math.sin(t*1.5)*.02);fore.rotation.x=-.12-danger*.35*(1-help)})
   const beat=Math.max(0,Math.sin(t*(4+stress*5)))**4
   gem.scale.setScalar(1+beat*.25);aura.material.opacity=.4+beat*.5
   waves.forEach((w,i)=>{const k=(t*.6+i/3)%1;w.scale.setScalar(.12+k*(.45+danger*.5));w.material.opacity=(1-k)*.8*Math.max(sense*.5,danger)})
   beam.material.opacity=.04+sense*.13
   for(let i=0;i<M;i++){
     const speed=.22+i*.618%1*.16+stress*.14,k=(t*speed*.55+i*.618)%1,on=i/M<.3+stress*.7
     const x=-.6+i*.7549%1*1.2,y=-.4+k*.84
     still.position.set(x*(1-k*.12)+Math.sin(t*1.4+i)*.05,y,.1+Math.sin(i*2)*.1)
     still.scale.setScalar(on?Math.max(.001,sense*Math.sin(Math.min(1,k*1.12)*Math.PI)**.4*(.8+i%3*.16)):.001);still.updateMatrix()
     drops.setMatrixAt(i,still.matrix);drops.setColorAt(i,tint.lerpColors(calm,hot,clamp(stress*1.4-i%5*.08)))
   }
   drops.instanceMatrix.needsUpdate=drops.instanceColor.needsUpdate=true
   cups.forEach((c,i)=>{c.material.emissiveIntensity=.2+sense*(.5+stress)*Math.max(0,Math.sin(t*4+i*1.3))})
   if(!dt||tick++%3===0)chart.map.redraw(plot(t,stress))
   chart.group.rotation.y=-.06+Math.sin(t*.6)*.03
   warn.position.set(zones[2],2.86,.35);warn.scale.setScalar(Math.max(.001,pop(danger)*(1+Math.sin(t*7)*.03)))
   toChart(t,sense);toPhone(t,danger)
   const state=help>.5;if(state!==shown){shown=state;mobile.map.redraw(alert(state))}
   mobile.group.rotation.set(0,-.2+Math.sin(t*.8)*.04,help*(1-ramp(s,13.4,13.9))*Math.sin(t*42)*.025)
   sent.scale.setScalar(Math.max(.001,pop((s-13.4)/.6)*end))
 }}
}

// Ameba: a workout → a look inside the muscle → scan against scan → visible progress.
function muscle(scene){
 const set=studio(scene,{from:'#0e6a72',to:'#06121b',floor:'#0c2530',key:'#f2fffb',rim:'#45e6d0'}),camera=director(set)
 pedestal('#4fe6d2',scene,zones[0],0,.82)
 const athlete=person(scene,{top:'#1fa79a',hair:'#1d1a22'})
 athlete.root.rotation.y=.42
 const active=athlete.arms[1],bicep=mesh(new THREE.SphereGeometry(.115,28,20),shell('#ff8a6b',{emissive:'#ff4d3a',emissiveIntensity:.4}),active.arm,0,-.28,.055)
 const heat=glow('#ff7a5c',.95,active.arm,0,-.28,.15,.5)
 const bell=new THREE.Group();bell.position.set(0,-.55,.06);active.fore.add(bell)
 const bar=mesh(new THREE.CylinderGeometry(.03,.03,.5,16),metal('#c9d3de'),bell);bar.rotation.z=Math.PI/2
 for(const side of [-1,1]){const w=mesh(new THREE.CylinderGeometry(.15,.15,.13,32),shell('#27313d'),bell,side*.24);w.rotation.z=Math.PI/2}
 const {group:lens,beam}=closeup(scene,'#4fe6d2',V(zones[0]+.6,1.25,.3))
 const layout=[[0,0],[0,.36],[0,-.36],[0,.72],[0,-.72]].map(([,y])=>y)
 const fibres=layout.map((y,i)=>{
   const length=2*Math.sqrt(1.0-y*y)*.94
   const group=new THREE.Group();group.position.set(0,y,-.06);lens.add(group)
   const fibre=mesh(new THREE.CapsuleGeometry(.13,length-.26,12,30),shell(i%2?'#e8604f':'#f27a63'),group);fibre.rotation.z=Math.PI/2
   const marks=Math.floor(length/.15)
   for(let k=1;k<marks;k++){const m=mesh(new THREE.TorusGeometry(.131,.008,6,28),new THREE.MeshBasicMaterial({color:'#ffd2c0',transparent:true,opacity:.5}),group,-length/2+k*length/marks);m.rotation.y=Math.PI/2}
   return group
 })
 const scanner=mesh(new THREE.PlaneGeometry(.035,1.9),neon('#8ffff0',1.3),lens,0,0,.22)
 const sweep=glow('#4fe6d2',1.5,lens,0,0,.2,.5)
 // New tissue: small bright points that settle between the fibres
 const N=44,sprouts=bars(N,'#8dffe9',lens,0,new THREE.SphereGeometry(.03,12,10))
 // The mascot: a soft, shifting cell
 const cell=new THREE.Group();scene.add(cell)
 const soft=new THREE.SphereGeometry(.34,40,30),rest=soft.attributes.position.array.slice()
 mesh(soft,new THREE.MeshPhysicalMaterial({color:'#5ff0d8',transparent:true,opacity:.78,roughness:.1,clearcoat:1,emissive:'#12a894',emissiveIntensity:.5}),cell)
 mesh(new THREE.SphereGeometry(.1,24,18),shell('#ff9d6e',{emissive:'#ff6a35',emissiveIntensity:.5}),cell,.1,-.1,.02)
 const eyes=[-1,1].map(side=>{const e=mesh(new THREE.SphereGeometry(.058,18,14),shell('#0c2226',{roughness:.1}),cell,side*.11,.07,.33);mesh(new THREE.SphereGeometry(.019,10,8),neon('#fff'),e,.015,.022,.05);return e})
 glow('#4fe6d2',1.5,cell,0,0,-.1,.4)
 const chart=panel(scene,zones[2],2.35,1.9,'#4fe6d2')
 const plot=(grow,s)=>(g,w,h)=>{
   const left=40,right=w-40,base=h-92,tall=h-240
   g.font=font(38);g.fillStyle='#fff';g.fillText('The first week',34,56)
   g.font=font(28,500);g.fillStyle='#8ffff0';g.beginPath();g.arc(46,94,8,0,7);g.fill();g.fillText('Ameba scan',64,102)
   g.fillStyle='#a8a4bb';g.beginPath();g.arc(268,94,8,0,7);g.fill();g.fillText('What the mirror shows',286,102)
   g.strokeStyle='#ffffff1c';g.lineWidth=2
   for(let i=0;i<7;i++){const x=left+i*(right-left)/6;g.beginPath();g.moveTo(x,140);g.lineTo(x,base);g.stroke();g.fillStyle='#9fb5b8';g.font=font(26,500);g.textAlign='center';g.fillText(i?String(i+1):'Day 1',clamp(x,72,right),base+36)}
   g.textAlign='left';g.lineWidth=6;g.setLineDash([12,12]);g.strokeStyle='#a8a4bb';g.beginPath();g.moveTo(left,base-14);g.lineTo(left+(right-left)*grow,base-18);g.stroke();g.setLineDash([])
   const at=u=>base-14-u**1.25*tall
   g.beginPath();for(let i=0;i<=60;i++){const u=i/60*grow;g.lineTo(left+u*(right-left),at(u))}
   g.strokeStyle='#5ff0d8';g.lineWidth=8;g.stroke()
   g.lineTo(left+grow*(right-left),base);g.lineTo(left,base);g.fillStyle='#4fe6d226';g.fill()
   for(let i=0;i<7;i++)if(i/6<=grow+.001){g.beginPath();g.arc(left+i/6*(right-left),at(i/6),10+(i/6>grow-.1?Math.sin(s*6)*2:0),0,7);g.fillStyle='#fff';g.fill()}
 }
 const mobile=phone(scene)
 const report=on=>g=>{
   cover(g,'#0f5a5c','#07161d')
   g.fillStyle='#fff';g.font=font(32);g.fillText('Your muscle',160,104)
   g.lineWidth=22;g.lineCap='round';g.strokeStyle='#ffffff1c';g.beginPath();g.arc(160,254,86,0,7);g.stroke()
   if(on){g.strokeStyle='#5ff0d8';g.beginPath();g.arc(160,254,86,-Math.PI/2,Math.PI*.75);g.stroke();g.lineWidth=14;g.strokeStyle='#fff';g.lineJoin='round';g.beginPath();g.moveTo(126,276);g.lineTo(160,232);g.lineTo(194,276);g.stroke()}
   g.fillStyle='#fff';g.font=font(28);g.fillText(on?'It’s changing':'Scanning',160,404)
   g.fillStyle='#b9e8e2';g.font=font(24,500);g.fillText(on?'Micro growth found':'Comparing scans',160,440)
   g.fillStyle=on?'#1fa79a':'#23474d';g.beginPath();g.roundRect(44,500,232,66,33);g.fill();g.fillStyle='#fff';g.font=font(26);g.fillText(on?'Keep going':'Please wait',160,542)
 }
 const done=check(mobile.group,.22);done.position.set(.52,1.02,.18)
 const toChart=stream(scene,'#5ff0d8',V(zones[1]+1,1.6,.3),V(zones[2]-1.1,1.6,.3)),toPhone=stream(scene,'#5ff0d8',V(zones[2]+1.1,1.6,.3),V(zones[3]-.4,1.6,.4))
 let shown=null,tick=0
 const path=new THREE.CatmullRomCurve3([V(-2.45,2.95,.5),V(-.15,2.75,.7),V(zones[2]+.75,2.8,.55),V(zones[3]-.55,2.75,.7)])
 return {camera:set.camera,fit:camera.fit,update(t,dt){
   const s=t%(STEP*4),end=1-ramp(s,15.2,16),scan=ramp(s,3.6,4.6)*end,grow=ramp(s,6,11.2)*end,graph=ramp(s,8.2,11.6)*end,win=ramp(s,12.3,12.9)*end
   camera.move(t,dt,Math.floor(s/STEP))
   const curl=.5-.5*Math.cos(t*2.6)
   athlete.root.position.y=.2+curl*.02
   athlete.head.rotation.set(.12-curl*.1,.1+Math.sin(t*.6)*.1,0)
   athlete.feel(1-win)
   active.arm.rotation.set(-.12,0,.2);active.fore.rotation.x=-.25-curl*1.95
   athlete.arms[0].arm.rotation.z=-.2;athlete.arms[0].fore.rotation.x=-.2
   bicep.scale.set(1+curl*.16,1.35-curl*.12,1+curl*.45);bicep.material.emissiveIntensity=.25+curl*.6;heat.material.opacity=.25+curl*.45
   beam.material.opacity=.05+scan*.12
   fibres.forEach((f,i)=>{const r=.94+grow*.28+curl*.03;f.scale.set(1,r,r);f.position.y=layout[i]*(1+grow*.03)})
   const x=Math.sin(t*1.9)*.82;scanner.position.x=sweep.position.x=x;scanner.scale.y=Math.max(.05,Math.sqrt(1-(x/1.08)**2))*Math.max(.001,scan);sweep.material.opacity=scan*.45
   for(let i=0;i<N;i++){
     const y=(Math.floor(i%4)-1.5)*.36,u=i*.618%1,k=pop((grow-i/N*.8)/.2)
     still.position.set((u-.5)*1.9*Math.sqrt(1-y*y)*.9,y+Math.sin(i*5)*.03,.14+Math.sin(t*2+i)*.02);still.scale.setScalar(Math.max(.001,k*(.8+Math.sin(t*3+i)*.2)));still.updateMatrix()
     sprouts.setMatrixAt(i,still.matrix)
   }
   sprouts.instanceMatrix.needsUpdate=true
   const p=soft.attributes.position
   for(let i=0;i<p.count;i++){
     const a=rest[i*3],b=rest[i*3+1],c=rest[i*3+2],n=1+.13*Math.sin(a*9+t*2.1)*Math.cos(b*8-t*1.6)+.07*Math.sin(c*10+a*6+t*2.7)
     p.setXYZ(i,a*n*1.12,b*n,c*n)
   }
   p.needsUpdate=true;soft.computeVertexNormals()
   path.getPoint((ramp(s,3.4,4.6)+ramp(s,7.6,8.8)+ramp(s,11.6,12.6))/3*end,cell.position);cell.position.y+=Math.sin(t*2)*.05+win*Math.abs(Math.sin(t*5))*.1
   cell.rotation.set(0,Math.sin(t*.9)*.25,Math.sin(t*1.3)*.1);eyes.forEach(e=>e.scale.y=t%3.7<.13?.1:1)
   if(!dt||tick++%3===0)chart.map.redraw(plot(graph,t))
   chart.group.rotation.y=-.06+Math.sin(t*.6)*.03
   toChart(t,scan);toPhone(t,ramp(s,11,11.8)*end)
   const state=win>.5;if(state!==shown){shown=state;mobile.map.redraw(report(state))}
   mobile.group.rotation.y=-.2+Math.sin(t*.8)*.04
   done.scale.setScalar(Math.max(.001,pop((s-13.2)/.6)*end))
 }}
}

const demos={pendant,muscle}
export const startDemo=(canvas,kind,options)=>mount(canvas,demos[kind],{poster:options.paused?14.4:0,...options})
