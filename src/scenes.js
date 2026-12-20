import {THREE,mount,studio,bot,bars,tag,paint,picture,glow,check,pedestal,mesh,box,shell,metal,neon,glass,clamp,ramp,between,pop} from './showcase'

const V=(x,y,z)=>new THREE.Vector3(x,y,z)
const still=new THREE.Object3D()
function place(group,i,x,y,z,height,rotation=0){
 still.position.set(x,y,z);still.rotation.set(0,0,rotation);still.scale.set(1,height,1);still.updateMatrix()
 group.setMatrixAt(i,still.matrix)
}
const font=(size,weight=600)=>weight+' '+size+'px Inter, Arial, sans-serif'

// Dialog: a caller speaks, the agent checks the calendar and confirms the slot.
function voice(scene,{metric}){
 const set=studio(scene,{from:'#7a3420',to:'#160d17',floor:'#2c1719',key:'#ffe6cf',rim:'#ff8a45'})
 const phone=new THREE.Group()
 phone.position.set(-2.75,1.35,.1);scene.add(phone)
 mesh(box(1.22,2.36,.17,.17),metal('#4a3a48'),phone)
 mesh(box(1.14,2.28,.175,.15),shell('#0d0912',{roughness:.08}),phone,0,0,.006)
 const call=state=>g=>{
   const sky=g.createLinearGradient(0,0,200,640);sky.addColorStop(0,'#5b2a25');sky.addColorStop(1,'#1b1020')
   g.beginPath();g.roundRect(0,0,320,640,38);g.fillStyle=sky;g.fill()
   g.fillStyle='#08060b';g.beginPath();g.roundRect(112,16,96,24,12);g.fill()
   const face=g.createLinearGradient(100,110,220,240);face.addColorStop(0,'#ffd9a3');face.addColorStop(1,'#ff7a3d')
   g.fillStyle=face;g.beginPath();g.arc(160,186,66,0,7);g.fill()
   g.fillStyle='#fff6ea';g.beginPath();g.arc(160,168,23,0,7);g.fill()
   g.beginPath();g.ellipse(160,226,42,28,0,Math.PI,0);g.fill()
   g.textAlign='center';g.fillStyle='#fff';g.font=font(34);g.fillText('Caller',160,306)
   g.fillStyle='#ffc79b';g.font=font(25,500);g.fillText(state,160,348)
   ;[['#ffffff2e',74],['#ff4d4d',160],['#ffffff2e',246]].forEach(([c,x])=>{g.fillStyle=c;g.beginPath();g.arc(x,532,34,0,7);g.fill()})
   g.strokeStyle='#fff';g.lineWidth=8;g.lineCap='round'
   g.beginPath();g.arc(160,548,20,Math.PI*1.18,Math.PI*1.82);g.stroke()
   g.lineWidth=5;g.beginPath();g.moveTo(74,518);g.lineTo(74,546);g.moveTo(235,532);g.lineTo(257,532);g.moveTo(246,521);g.lineTo(246,543);g.stroke()
 }
 const screen=paint(320,640,call('Speaking'))
 picture(screen,1.06,2.12,phone,0,0,.1)
 const ripples=[0,1,2].map(()=>{
   const m=mesh(new THREE.TorusGeometry(.8,.012,8,70),new THREE.MeshBasicMaterial({color:'#ffb067',transparent:true,toneMapped:false}),phone,0,.42,.14)
   return m
 })
 pedestal('#ff9a55',scene,2.6,0,.82)
 const agent=bot(scene,{color:'#ff7a3a',eye:'#ffc98a',kit:'headset',body:'#fff5ec'})
 agent.root.position.x=2.6;agent.root.rotation.y=-.3
 // Calendar
 const calendar=new THREE.Group()
 scene.add(calendar)
 mesh(box(1.5,1.32,.14,.12),shell('#fff3e6'),calendar)
 mesh(box(1.5,.36,.16,.12),shell('#ff6d35'),calendar,0,.49,.005)
 picture(paint(384,92,g=>{g.fillStyle='#fff';g.font=font(48);g.textAlign='center';g.textBaseline='middle';g.fillText('Tuesday',192,48)}),1.32,.316,calendar,0,.49,.1)
 for(const x of [-.4,.4])mesh(new THREE.TorusGeometry(.085,.025,10,28),metal('#ffe0c2'),calendar,x,.69,.02).rotation.y=Math.PI/2
 const slots=[]
 for(let i=0;i<12;i++)slots.push(mesh(box(.26,.2,.06,.04),shell(i===6?'#ffb489':'#f0d9c8'),calendar,-.48+i%4*.32,.14-Math.floor(i/4)*.28,.08))
 const booked=new THREE.Color('#2fd888'),free=new THREE.Color('#ffb489')
 const done=check(calendar,.27)
 done.position.set(.74,-.6,.16)
 const time=tag('3:00 PM',calendar,{height:.34,fill:'#12392cf2',edge:'#5affb4',color:'#d6ffea'})
 time.position.set(-.14,-.98,.2)
 const N=46,wave=bars(N,'#ffab61',scene,.06),warm=new THREE.Color('#ff8b45'),reply=new THREE.Color('#ffe3a1'),shade=new THREE.Color()
 const badge=tag(metric||'Live call',scene,{height:.36,color:'#ffe9cf',fill:'#2b1418e6',edge:'#ffb07a80',dot:'#69ffb2'})
 badge.position.set(0,.2,1.7)
 let state='Speaking'
 return {...set,update(t,dt,p){
   const s=t%10,speaking=between(s,0,3.4,.5),thinking=between(s,3.2,5,.4),answer=between(s,4.8,8.8,.5)
   set.move(t,p)
   const next=s<3.4?'Speaking':s<5?'On the line':'Listening'
   if(next!==state){state=next;screen.redraw(call(state))}
   phone.position.y=1.4+Math.sin(t*1.3)*.05
   phone.rotation.set(Math.sin(t*.9)*.03,.42+Math.sin(t*.6)*.05,.05+Math.sin(t*38)*.008*speaking)
   ripples.forEach((r,i)=>{const k=(t*.55+i/3)%1;r.scale.setScalar(.35+k*.75);r.material.opacity=(1-k)*.75*speaking})
   agent.pose(t,{look:[-.75+thinking*.35+p.x*.25,thinking*.8+p.y*.3],talk:answer,happy:s>7.2&&s<9.4,raise:[.3+answer*(1.1+Math.sin(t*3)*.25),.25+thinking*.5]})
   const level=speaking+answer,forward=speaking>answer
   for(let i=0;i<N;i++){
     const u=i/(N-1),x=-1.95+u*3.75,travel=forward?u*9-t*9:u*9+t*9
     const h=.07+level*Math.sin(u*Math.PI)**.6*(.16+.5*Math.abs(Math.sin(travel)*Math.cos(travel*.43+u*7)))
     place(wave,i,x,.92+Math.sin(u*Math.PI)*.1,.75+Math.sin(u*Math.PI)*.35,h)
     shade.lerpColors(warm,reply,ramp(Math.sin(travel*.5),-.4,1))
     wave.setColorAt(i,shade)
   }
   wave.instanceMatrix.needsUpdate=wave.instanceColor.needsUpdate=true
   const pick=ramp(s,4.2,4.8)*(1-ramp(s,9.3,9.9))
   calendar.position.set(-.05,2.18+Math.sin(t*1.1)*.05,-.45)
   calendar.rotation.set(-.06,.1+Math.sin(t*.7)*.12,0)
   calendar.scale.setScalar(.86+thinking*.08)
   slots[6].material.color.lerpColors(free,booked,pick)
   slots[6].position.z=.08+pick*.07
   done.scale.setScalar(Math.max(.001,pop((s-5.4)/.6)*(1-ramp(s,9.3,9.8))))
   time.scale.setScalar(Math.max(.001,pop((s-4.6)/.5)*(1-ramp(s,9.3,9.8))))
 }}
}

// RFP Intelligence: a lens reads both documents, and the cited dates land in one answer.
function search(scene){
 const set=studio(scene,{from:'#25559f',to:'#090f20',floor:'#111d39',key:'#e8f2ff',rim:'#5fb0ff'})
 const board=new THREE.Group()
 board.position.set(-2.22,1.42,.1);board.rotation.set(-.08,.2,0);scene.add(board)
 const W=1.5,H=1.98
 const sheet=(title,lines,accent)=>paint(480,634,g=>{
   g.fillStyle='#f7faff';g.beginPath();g.roundRect(0,0,480,634,26);g.fill()
   g.fillStyle=accent;g.beginPath();g.roundRect(34,36,62,62,14);g.fill()
   g.fillStyle='#14213d';g.font=font(44,700);g.fillText(title,114,82)
   g.fillStyle='#c6d2e6'
   for(const [y,w] of [[140,412],[172,370],[204,396],[236,250],[420,405],[452,380],[484,412],[516,300],[560,350]]){g.beginPath();g.roundRect(34,y,w,13,7);g.fill()}
   g.fillStyle='#14213d';g.font=font(40);lines.forEach((s,i)=>g.fillText(s,40,316+i*50))
 })
 const pages=[[-.86,'Original bid',['Bids due','12 June'],'#6ba5ff'],[.86,'Addendum 2',['Extended to','19 June'],'#ffbd5c']].map(([x,title,lines,c],i)=>{
   const group=new THREE.Group()
   group.position.x=x;board.add(group)
   for(let k=3;k>0;k--){const under=mesh(box(W,H,.035,.017),shell('#b9cdf0'),group,k*.05,-k*.045,-k*.09);under.rotation.z=-k*.018}
   mesh(box(W,H,.05,.02),shell('#eef4ff'),group)
   const map=sheet(title,lines,c)
   picture(map,W*.985,H*.985,group,0,0,.03)
   const mark=mesh(new THREE.PlaneGeometry(1.24,.38),new THREE.MeshBasicMaterial({color:i?'#ffc04a':'#79b4ff',transparent:true,opacity:.5,depthWrite:false,toneMapped:false}),group,0,-.11,.036)
   return {group,map,mark,x}
 })
 // The lens shows a magnified crop of the sheet underneath it.
 const lens=new THREE.Group()
 board.add(lens)
 const R=.43,zoom=1.5
 const crops=pages.map(p=>{
   const map=p.map.clone();map.needsUpdate=true
   map.repeat.set(2*R/W/zoom,2*R/H/zoom)
   return map
 })
 const view=mesh(new THREE.CircleGeometry(R,56),new THREE.MeshBasicMaterial({map:crops[0],toneMapped:false}),lens,0,0,.005)
 mesh(new THREE.TorusGeometry(R,.052,18,72),metal('#dcecff'),lens)
 const inner=mesh(new THREE.TorusGeometry(R*.9,.012,10,72),neon('#78d0ff',1.3),lens,0,0,.02)
 const shine=mesh(new THREE.TorusGeometry(R*.72,.02,8,40,.9),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.7}),lens,0,0,.03);shine.rotation.z=1.7
 const handle=mesh(new THREE.CapsuleGeometry(.07,.42,10,24),shell('#2f74e8'),lens,.52,-.52);handle.rotation.z=Math.PI/4
 glow('#59b4ff',1.8,lens,0,0,-.04,.4)
 const guide=bot(scene,{color:'#3a86ff',eye:'#8fe0ff'})
 guide.root.position.set(.62,0,-.35);guide.root.scale.setScalar(.9)
 pedestal('#58aaff',scene,.62,-.35,.66)
 // Answer card and twenty extracted fields
 const card=new THREE.Group()
 scene.add(card)
 mesh(box(2.02,1.42,.12,.14),shell('#153a78',{roughness:.18}),card)
 mesh(box(2.08,1.48,.09,.15),shell('#6fb4ff',{emissive:'#2c77d8',emissiveIntensity:.5}),card,0,0,-.03)
 const answer=picture(paint(576,400,g=>{
   g.fillStyle='#a9d4ff';g.font=font(36,500);g.fillText('Submission deadline',38,76)
   g.fillStyle='#fff';g.font=font(84,700);g.fillText('19 June',36,172)
   g.fillStyle='#ffffff1f';g.beginPath();g.roundRect(34,220,400,68,18);g.roundRect(34,304,400,68,18);g.fill()
   g.font=font(31);g.fillStyle='#ffd184';g.fillText('Addendum 2, page 1',56,265)
   g.fillStyle='#b9dcff';g.fillText('Original bid, page 7',56,349)
 }),1.98,1.375,card,0,0,.07)
 const ok=check(card,.25);ok.position.set(.78,.42,.14)
 const fields=bars(20,'#2a4a80',scene,0,box(.155,.155,.09,.04)),lit=new THREE.Color('#4ff0b0'),dim=new THREE.Color('#2a4a80')
 const cell=new THREE.Color()
 const label=tag('20 fields extracted',scene,{height:.36,color:'#e2f1ff',fill:'#0a1a38e6',edge:'#7cc0ff80',dot:'#4ff0b0'})
 // Clauses travelling into the answer
 const clips=pages.map((p,i)=>{
   const m=mesh(box(.62,.17,.06,.05),shell(i?'#ffb93d':'#62a6ff',{emissive:i?'#ff9d1c':'#2f80ff',emissiveIntensity:.6}),scene)
   glow(i?'#ffb84a':'#62a6ff',1.1,m,0,0,0,.5)
   const from=V(p.x,-.11,.1).applyEuler(board.rotation).add(board.position),to=V(2.2,1.75+(i?.1:-.25),.4)
   return {m,path:new THREE.QuadraticBezierCurve3(from,V((from.x+to.x)/2,3.35,1.5),to)}
 })
 // A quiet cloud of passages behind the documents
 const cloud=[]
 for(let i=0;i<220;i++){const a=i*2.4,r=1+i%9*.2;cloud.push(Math.cos(a)*r*1.9,1.9+Math.sin(a)*r*.75,-3.2+Math.sin(i*1.9)*.9)}
 const points=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(cloud,3)),new THREE.PointsMaterial({color:'#7cc4ff',size:.06,transparent:true,opacity:.55,depthWrite:false,toneMapped:false}))
 scene.add(points)
 return {...set,update(t,dt,p){
   const s=t%11
   set.move(t,p)
   board.position.y=1.42+Math.sin(t*.9)*.035
   pages.forEach((q,i)=>{
     const on=ramp(s,1.5+i*2.2,2.1+i*2.2)*(1-ramp(s,9.9,10.6))
     q.mark.scale.x=Math.max(.001,on);q.mark.position.x=-.62*(1-on)
     q.group.position.z=on*.07;q.group.rotation.y=Math.sin(t*.7+i)*.018
   })
   const hop=ramp(s,2.4,3.2),out=ramp(s,4.9,5.7)*(1-ramp(s,10,10.9))
   const read=Math.sin(t*1.7)
   lens.position.set(-.86+hop*1.72*(1-ramp(s,10,10.9))+read*.17+out*.12,.42-.5*(ramp(s,.5,1.5)*(1-hop)+ramp(s,3.2,3.9)*(1-out))+Math.sin(hop*Math.PI)*.3-out*.75,.34)
   const on=lens.position.x<0?0:1,q=pages[on],map=crops[on]
   view.material.map=map
   map.offset.set(clamp((lens.position.x-q.x)/W+.5-map.repeat.x/2,0,1-map.repeat.x),clamp(lens.position.y/H+.5-map.repeat.y/2,0,1-map.repeat.y))
   inner.material.color.set('#78d0ff').multiplyScalar(1.1+Math.sin(t*4)*.25)
   clips.forEach(({m,path},i)=>{
     const k=ramp(s,4.5+i*.45,6+i*.45)
     m.visible=k>0&&k<1
     path.getPoint(k,m.position);m.rotation.set(0,k*Math.PI*2,Math.sin(k*Math.PI)*.4);m.scale.setScalar(.7+Math.sin(k*Math.PI)*.6)
   })
   const shown=pop((s-5.8)/.7)*(1-ramp(s,10.3,10.9))
   card.position.set(2.72,1.62+Math.sin(t*1.15)*.05,.1)
   card.rotation.set(-.04,-.24+Math.sin(t*.8)*.05,0)
   card.scale.setScalar(.9+shown*.1)
   answer.material.opacity=.12+clamp(shown)*.88
   ok.scale.setScalar(Math.max(.001,pop((s-6.5)/.6)*(1-ramp(s,10.3,10.9))))
   for(let i=0;i<20;i++){
     const k=ramp(s,6+i*.09,6.3+i*.09)*(1-ramp(s,10.3,10.9))
     fields.setColorAt(i,cell.lerpColors(dim,lit,k).multiplyScalar(1+k*.5))
     place(fields,i,1.83+i%10*.2,.66-Math.floor(i/10)*.2,.75+Math.sin(k*Math.PI)*.22,1)
   }
   fields.instanceMatrix.needsUpdate=fields.instanceColor.needsUpdate=true
   label.position.set(2.6,.2,1)
   points.rotation.z=Math.sin(t*.12)*.12
   guide.pose(t,{look:[s<5?-.9:.85,s<5?-.15:.1],happy:s>6.7&&s<10,raise:s<5?[1.45+read*.12,.25]:[.25,1.35]})
 }}
}

// CallPulse: a playhead scans two speakers and flags what a reviewer should hear.
function audio(scene){
 const set=studio(scene,{from:'#147a63',to:'#061518',floor:'#0c2927',key:'#e6fff5',rim:'#3ff0b8'})
 const N=58,left=-3.95,width=7.9
 const lanes=[bars(N,'#46efb4',scene,.085),bars(N,'#5cc6ff',scene,.085)]
 const zones=[{a:.1,b:.25,name:'Long pause',color:'#8fb7ff'},{a:.64,b:.78,name:'Overlap',color:'#ffa24d'},{a:.84,b:.97,name:'Noise',color:'#ff6f91'}]
 const flags=zones.map(z=>{
   const group=new THREE.Group()
   group.position.set(left+(z.a+z.b)/2*width,0,.95);scene.add(group)
   mesh(new THREE.CylinderGeometry(.016,.016,1.25,10),neon(z.color,1.2),group,0,.72)
   const gem=mesh(new THREE.OctahedronGeometry(.13),shell(z.color,{emissive:z.color,emissiveIntensity:.7}),group,0,1.42)
   glow(z.color,.9,group,0,1.42,0,.6)
   tag(z.name,group,{height:.35,color:'#fff',fill:'#061a1aeb',edge:z.color}).position.y=1.78
   const pad=mesh(new THREE.PlaneGeometry((z.b-z.a)*width,1.15),new THREE.MeshBasicMaterial({color:z.color,transparent:true,opacity:.2,depthWrite:false,toneMapped:false}),scene,group.position.x,.018,.95)
   pad.rotation.x=-Math.PI/2
   return {group,gem,pad,z}
 })
 const head=new THREE.Group();scene.add(head)
 mesh(box(.035,1.55,1.35,.015),glass('#b8ffe6',.28),head,0,.8,.95)
 mesh(new THREE.CylinderGeometry(.02,.02,1.6,12),neon('#c9ffec',1.4),head,0,.8,1.63)
 mesh(new THREE.SphereGeometry(.085,24,18),neon('#eafff8',1.3),head,0,1.62,1.63)
 glow('#5effc6',1.7,head,0,.8,1.5,.5)
 pedestal('#3ff0b8',scene,-.55,-.75,.95)
 const listener=bot(scene,{color:'#12b98a',eye:'#7dffd2',kit:'headphones',body:'#effff9'})
 listener.root.position.set(-.55,0,-.75);listener.root.scale.setScalar(1.24)
 const rings=[0,1,2,3].map(i=>mesh(new THREE.TorusGeometry(1,.014,8,90),new THREE.MeshBasicMaterial({color:'#6bffd0',transparent:true,toneMapped:false,depthWrite:false}),scene,-.55,2.02,-1.2))
 const base=[new THREE.Color('#37e6a6'),new THREE.Color('#4db8ff')],mute=new THREE.Color('#35635f'),hue=new THREE.Color(),tint=new THREE.Color()
 return {...set,update(t,dt,p){
   const s=t%11,u=clamp(s/9.2),fade=1-ramp(s,10.1,10.9)
   set.move(t,p)
   head.position.x=left+u*width
   head.visible=fade>.02
   for(let lane=0;lane<2;lane++){
     for(let i=0;i<N;i++){
       const at=i/(N-1),zone=zones.find(z=>at>=z.a&&at<=z.b),passed=ramp(u,at-.01,at+.015)*fade,near=Math.exp(-(((at-u)*13)**2))*fade
       const turn=Math.sin(at*15+lane*Math.PI+.5)>0?1:.16
       let h=.1+turn*(.26+.62*Math.abs(Math.sin(i*1.13+lane*2)*Math.cos(i*.37+lane)))
       if(zone===zones[0])h=.085
       if(zone===zones[1])h=.5+.42*Math.abs(Math.sin(i*1.9+lane))
       if(zone===zones[2])h=.2+.38*Math.abs(Math.sin(i*7.7+Math.floor(t*11)*2.1+lane))
       h*=1+near*.45+Math.sin(t*5+i*.8)*.07
       place(lanes[lane],i,left+at*width,h/2+.03,lane?.7:1.2,h)
       tint.copy(base[lane])
       if(zone)tint.lerp(hue.set(zone.color),.85)
       hue.copy(mute).lerp(tint,.3+passed*.7)
       lanes[lane].setColorAt(i,hue.multiplyScalar(1+near*.8))
     }
     lanes[lane].instanceMatrix.needsUpdate=lanes[lane].instanceColor.needsUpdate=true
   }
   flags.forEach(({group,gem,pad,z},i)=>{
     const k=pop((u-(z.a+z.b)/2)/.05)*fade
     group.scale.setScalar(Math.max(.001,k));gem.rotation.y=t*2+i
     pad.material.opacity=.07+clamp(k)*.2
   })
   rings.forEach((r,i)=>{const k=(t*.38+i/4)%1;r.scale.setScalar(.75+k*1.5);r.material.opacity=(1-k)**2*.55})
   const alert=flags.some(({z})=>u>(z.a+z.b)/2&&u<z.b+.03)
   listener.pose(t,{look:[(u*2-1)*.95+p.x*.2,-.3+p.y*.2],happy:s>9.3,raise:alert?[.3,2.5]:[.35+Math.sin(t*5)*.15,.35-Math.sin(t*5)*.15],lift:Math.abs(Math.sin(t*2.5))*.035})
 }}
}

// AI Orchestrator: work goes out, results come back, and an empty quota reroutes the next task.
function agents(scene){
 const set=studio(scene,{from:'#4e2f92',to:'#0e0b20',floor:'#1d1538',key:'#fff0e6',rim:'#a37bff'})
 pedestal('#ff9a6b',scene,0,-.1,1)
 const sun=new THREE.Group();scene.add(sun)
 const coral=shell('#ff7d4f',{emissive:'#ff4f20',emissiveIntensity:.16}),cream=shell('#fff0dc')
 const rays=Array.from({length:12},(_,i)=>{
   const arm=new THREE.Group();arm.rotation.z=i*Math.PI/6;sun.add(arm)
   const ray=mesh(new THREE.CapsuleGeometry(.105,.34,10,24),coral,arm,0,.7)
   return ray
 })
 const face=mesh(new THREE.SphereGeometry(.56,56,40),coral,sun);face.scale.z=.72
 const plate=mesh(new THREE.SphereGeometry(.43,48,36),cream,sun,0,0,.16);plate.scale.z=.64
 const ink=shell('#4a1c20',{roughness:.1})
 const eyes=[-1,1].map(side=>{
   const eye=mesh(new THREE.SphereGeometry(.064,24,18),ink,sun,side*.145,.05,.41);eye.scale.z=.5
   mesh(new THREE.SphereGeometry(.02,12,10),neon('#fff'),eye,.02,.025,.06)
   const cheek=mesh(new THREE.CircleGeometry(.06,24),new THREE.MeshBasicMaterial({color:'#ff9478',transparent:true,opacity:.6}),sun,side*.245,-.07,.425);cheek.rotation.y=side*.35
   return eye
 })
 const grin=mesh(new THREE.TorusGeometry(.09,.018,10,30,Math.PI),ink,sun,0,-.065,.432);grin.rotation.z=Math.PI
 glow('#ff8f5c',4.2,sun,0,0,-.7,.5)
 const halos=[1.22,1.4].map((r,i)=>{
   const group=new THREE.Group();sun.add(group)
   mesh(new THREE.TorusGeometry(r,.014,10,120),metal(i?'#b99bff':'#ffc29b',{emissive:i?'#8c60ff':'#ff8a50',emissiveIntensity:.6}),group)
   const bead=mesh(new THREE.SphereGeometry(.065,20,16),neon(i?'#d2bfff':'#ffdcb8',1.2),group,r);glow(i?'#a37bff':'#ff9a66',.6,bead,0,0,0,.7)
   return group
 })
 const name=tag('Claude Code',scene,{height:.34,color:'#ffe9dc',fill:'#2a1430eb',edge:'#ffab8480'})
 name.position.set(0,.3,1.35)
 const crew=[[-2.85,'Cursor','#4fc3ff'],[2.85,'Antigravity','#ff7fc8']].map(([x,title,color],n)=>{
   pedestal(color,scene,x,.1,.78)
   const unit=bot(scene,{color,eye:color,body:'#f4f0ff'})
   unit.root.position.set(x,0,.1);unit.root.rotation.y=x<0?.35:-.35
   tag(title,scene,{height:.34,fill:'#150f2ceb',edge:color}).position.set(x,.2,1.3)
   const meter=bars(14,color,scene,0,box(.15,.07,.11,.03))
   for(let i=0;i<14;i++){
     const a=Math.PI*(.02+i/13*.96)
     still.position.set(x+Math.cos(a)*.98,.06,.1+Math.sin(a)*.98);still.rotation.set(0,Math.PI/2-a,0);still.scale.setScalar(1);still.updateMatrix()
     meter.setMatrixAt(i,still.matrix)
   }
   const side=Math.sign(x),path=new THREE.QuadraticBezierCurve3(V(side*.5,1.75,.35),V(side*1.6,3.05,.9),V(side*2.4,1.3,.75))
   const wire=mesh(new THREE.TubeGeometry(path,60,.016,8),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.4,toneMapped:false}),scene)
   const result=check(scene,.23)
   return {unit,meter,path,wire,result,x,color:new THREE.Color(color)}
 })
 const cargo=new THREE.Group();scene.add(cargo)
 mesh(box(.42,.42,.42,.09),glass('#cdb6ff',.42),cargo)
 const core=mesh(box(.21,.21,.21,.05),neon('#fff1d6',1.15),cargo);glow('#c9a6ff',1.2,cargo,0,0,0,.65)
 const spent=new THREE.Color('#3b3155'),empty=new THREE.Color('#ff4f5e'),level=new THREE.Color()
 // [start, worker, quota before, quota after]
 const jobs=[[.4,0,.75,.35],[4.4,0,.35,0],[8.4,1,.9,.55]]
 return {...set,update(t,dt,p){
   const s=t%12.6
   set.move(t,p)
   const job=jobs.findLast(j=>s>=j[0])||jobs[0],k=s-job[0],w=crew[job[1]]
   const send=ramp(k,0,1.1),work=between(k,1.1,2.6,.25),back=ramp(k,2.6,3.6)
   cargo.visible=k>=0&&send<1
   w.path.getPoint(send,cargo.position);cargo.rotation.set(t*1.8,t*2.2,0);cargo.scale.setScalar(.75+Math.sin(send*Math.PI)*.45)
   core.rotation.y=-t*3
   crew.forEach((c,i)=>{
     const busy=c===w,out=i===0&&s>6.9&&s<12.2
     let quota=i?.9:.75
     for(const j of jobs)if(j[1]===i&&s>=j[0])quota=j[2]+(j[3]-j[2])*ramp(s,j[0]+1.1,j[0]+2.6)
     quota+=((i?.9:.75)-quota)*ramp(s,12.1,12.6)
     for(let n=0;n<14;n++){
       const full=n/14<quota
       level.copy(full?c.color:out?empty:spent).multiplyScalar(full?1.6:out?1.2+Math.sin(t*6)*.5:1)
       c.meter.setColorAt(n,level)
     }
     c.meter.instanceColor.needsUpdate=true
     c.result.visible=busy&&back>0&&back<1
     if(c.result.visible){c.path.getPoint(1-back,c.result.position);c.result.rotation.y=back*Math.PI*2;c.result.scale.setScalar(.8+Math.sin(back*Math.PI)*.5)}
     c.wire.material.opacity=.22+(busy?.5*(send<1||back>0&&back<1?1:0):0)
     const inward=i?-1:1
     c.unit.pose(t,{look:out?[0,-.9]:busy&&work>.3?[inward*.25,-.7]:[inward*.7+p.x*.2,.25+p.y*.2],happy:busy&&back>.05&&!out,
       raise:busy&&work>.1?[1+Math.sin(t*15)*.3,1-Math.sin(t*15)*.3]:busy&&back>0?[1.9,1.9]:[.25,.25],lift:out?-.07:0})
   })
   const gaze=w.x<0?-1:1,joy=ramp(k,3.5,3.7)*(1-ramp(k,3.9,4.2))
   sun.position.set(0,1.78+Math.sin(t*1.5)*.06+joy*.14,0)
   sun.scale.setScalar(.9+joy*.07)
   sun.rotation.y+=(gaze*.34+p.x*.3-sun.rotation.y)*.06
   sun.rotation.x=-p.y*.2
   sun.rotation.z=Math.sin(t*.9)*.05
   rays.forEach((r,i)=>{const beat=Math.sin(t*2.6-i*Math.PI/3);r.scale.y=1+beat*.13+joy*.2;r.position.y=.7+beat*.03+joy*.04})
   eyes.forEach(e=>e.scale.y=t%4.3<.13?.1:1.15)
   halos[0].rotation.set(1.25,Math.sin(t*.5)*.25,t*.8);halos[1].rotation.set(1.5,-.35+Math.sin(t*.4)*.2,-t*.6)
 }}
}

const builders={voice,search,audio,agents}
export const startScene=(canvas,kind,project,options)=>mount(canvas,scene=>builders[kind](scene,project),{poster:7,...options})
