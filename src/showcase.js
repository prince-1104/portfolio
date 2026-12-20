import * as THREE from 'three'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

// One WebGL context draws every project cover and the spaceship. Each view is
// rendered into a corner of the shared buffer, then copied to its own canvas.
let gl,environment
const views=new Set()
let frame=0,last=0,slow=16,quality=1.5,turn=0

function boot(){
 if(gl)return
 gl=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})
 gl.setPixelRatio(1)
 gl.setClearColor(0,0)
 gl.setScissorTest(true)
 gl.toneMapping=THREE.NeutralToneMapping
 gl.shadowMap.enabled=true
 gl.shadowMap.autoUpdate=false
 const pmrem=new THREE.PMREMGenerator(gl)
 environment=pmrem.fromScene(new RoomEnvironment(),.04).texture
 pmrem.dispose()
}
function draw(view,dt){
 const ratio=Math.min(devicePixelRatio,view.small?2:quality)
 const w=Math.round(view.width*ratio),h=Math.round(view.height*ratio)
 if(!w||!h)return
 const {canvas}=view
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const buffer=gl.domElement
 if(buffer.width<w||buffer.height<h)gl.setSize(Math.max(buffer.width,w),Math.max(buffer.height,h),false)
 view.time+=dt
 view.pointer.lerp(view.aim,1-Math.exp(-dt*5))
 view.update(view.time,dt,view.pointer)
 gl.setViewport(0,0,w,h)
 gl.setScissor(0,0,w,h)
 gl.shadowMap.needsUpdate=(view.count=(view.count||0)+1)%2===1||!dt
 gl.render(view.scene,view.camera)
 view.context.clearRect(0,0,w,h)
 view.context.drawImage(buffer,0,buffer.height-h,w,h,0,0,w,h)
}
function tick(now){
 frame=0
 const active=[...views].filter(v=>v.visible&&!v.paused)
 if(!active.length)return
 const gap=now-last
 last=now
 // Drop resolution on slow GPUs instead of dropping frames.
 if(gap<250){
   slow=slow*.96+gap*.04
   if(slow>36&&quality>1&&active.some(v=>!v.small)){quality-=.25;slow=16}
 }
 // Covers take turns when several share the screen, so each stays sharp and smooth.
 const covers=active.filter(v=>!v.small),lanes=Math.ceil(covers.length/2)
 turn++
 for(const view of active){
   view.owed=(view.owed||0)+Math.min(gap,60)/1000
   if(view.small?turn%2&&view.calm?.():covers.indexOf(view)%lanes!==turn%lanes)continue
   draw(view,view.owed)
   view.owed=0
 }
 wake()
}
function wake(){if(!frame)frame=requestAnimationFrame(tick)}

export async function mount(canvas,build,{paused=false,small=false,speed=1,poster=0,onTime}={}){
 await document.fonts.load('600 40px Inter').catch(()=>{})
 boot()
 const scene=new THREE.Scene()
 scene.environment=environment
 const view={canvas,context:canvas.getContext('2d'),scene,small,paused,visible:small,time:poster,pointer:new THREE.Vector2(),aim:new THREE.Vector2(),width:0,height:0}
 const {camera,update,fit,calm}=build(scene)
 view.calm=calm
 view.camera=camera
 view.update=(t,dt,p)=>{update(t*speed,dt,p);onTime?.(t)}
 const resize=new ResizeObserver(()=>{
   view.width=canvas.clientWidth;view.height=canvas.clientHeight
   if(!view.width||!view.height)return
   fit?.(view.width/view.height)
   draw(view,0)
 })
 const watch=new IntersectionObserver(([e])=>{view.visible=e.isIntersecting;if(view.visible)wake()})
 resize.observe(canvas)
 if(!small)watch.observe(canvas)
 const host=canvas.closest('.project')
 const aim=e=>{
   if(e.pointerType!=='mouse')return
   const box=host.getBoundingClientRect()
   view.aim.set((e.clientX-box.left)/box.width*2-1,1-(e.clientY-box.top)/box.height*2)
 }
 const rest=()=>view.aim.set(0,0)
 host?.addEventListener('pointermove',aim)
 host?.addEventListener('pointerleave',rest)
 views.add(view)
 wake()
 return {
   seek(time){view.time=time;draw(view,0)},
   pause(value){view.paused=value;if(!value)wake()},
   dispose(){
     views.delete(view)
     resize.disconnect();watch.disconnect()
     host?.removeEventListener('pointermove',aim)
     host?.removeEventListener('pointerleave',rest)
     scene.traverse(o=>{
       o.geometry?.dispose()
       if(o.isInstancedMesh||o.isLight)o.dispose?.()
       for(const m of [o.material].flat())if(m){m.map?.dispose();m.alphaMap?.dispose();m.dispose()}
     })
     scene.background?.dispose?.()
   }
 }
}

// Easing
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
export const ramp=(t,a,b)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
export const between=(t,a,b,edge=.35)=>ramp(t,a,a+edge)*(1-ramp(t,b-edge,b))
export const pop=x=>{x=clamp(x);return x?1+2.7*(x-1)**3+1.7*(x-1)**2:0}

// Materials and parts
export const shell=(color,more)=>new THREE.MeshPhysicalMaterial({color,roughness:.3,clearcoat:1,clearcoatRoughness:.1,...more})
export const metal=(color,more)=>new THREE.MeshPhysicalMaterial({color,metalness:.9,roughness:.26,clearcoat:.5,...more})
export const neon=(color,power=1)=>{const m=new THREE.MeshBasicMaterial({toneMapped:false});m.color.set(color).multiplyScalar(power);return m}
export const glass=(color,opacity=.3)=>new THREE.MeshPhysicalMaterial({color,transparent:true,opacity,roughness:.08,clearcoat:1,depthWrite:false})
export function mesh(geometry,material,parent,x=0,y=0,z=0){
 const m=new THREE.Mesh(geometry,material)
 m.position.set(x,y,z)
 geometry.boundingSphere||geometry.computeBoundingSphere()
 m.castShadow=!material.transparent&&!material.isMeshBasicMaterial&&geometry.boundingSphere.radius>.12
 m.receiveShadow=!!material.isMeshPhysicalMaterial
 parent.add(m)
 return m
}
export const box=(w,h,d,r=.08)=>new RoundedBoxGeometry(w,h,d,Math.max(w,h)<.4?2:Math.min(r,d/2)<.1?3:6,Math.min(r,w/2,h/2,d/2))

export function paint(w,h,fn){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const g=canvas.getContext('2d')
 fn(g,w,h)
 const map=new THREE.CanvasTexture(canvas)
 map.colorSpace=THREE.SRGBColorSpace
 map.anisotropy=8
 map.redraw=next=>{g.clearRect(0,0,w,h);next(g,w,h);map.needsUpdate=true}
 return map
}
export function picture(map,w,h,parent,x=0,y=0,z=0){
 return mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map,transparent:true,toneMapped:false,depthWrite:false}),parent,x,y,z)
}
// Text on a rounded plate, sized in world units.
export function tag(text,parent,{height=.4,color='#fff',fill='#0b0a16d9',edge='#ffffff40',dot}={}){
 const px=96,font='600 46px Inter, Arial, sans-serif'
 const probe=document.createElement('canvas').getContext('2d')
 probe.font=font
 const lead=dot?44:0,w=Math.ceil(probe.measureText(text).width+68+lead)
 const map=paint(w,px,g=>{
   g.beginPath();g.roundRect(2,2,w-4,px-4,46);g.fillStyle=fill;g.fill()
   g.lineWidth=3;g.strokeStyle=edge;g.stroke()
   if(dot){g.beginPath();g.arc(48,px/2,11,0,7);g.fillStyle=dot;g.fill()}
   g.font=font;g.fillStyle=color;g.textBaseline='middle';g.fillText(text,34+lead,px/2+3)
 })
 const m=picture(map,w/px*height,height,parent)
 m.renderOrder=5
 return m
}
export function glow(color,size,parent,x=0,y=0,z=0,opacity=.6){
 const map=paint(128,128,g=>{
   const r=g.createRadialGradient(64,64,0,64,64,64)
   r.addColorStop(0,'#fff');r.addColorStop(.25,'#ffffff80');r.addColorStop(.6,'#ffffff1c');r.addColorStop(1,'#fff0')
   g.fillStyle=r;g.fillRect(0,0,128,128)
 })
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map,color,opacity,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}))
 s.scale.setScalar(size)
 s.position.set(x,y,z)
 parent.add(s)
 return s
}
export function check(parent,size=.3,color='#35e08c'){
 const group=new THREE.Group()
 const disc=mesh(new THREE.CylinderGeometry(size,size,size*.36,40),shell(color,{emissive:color,emissiveIntensity:.35}),group)
 disc.rotation.x=Math.PI/2
 const tick=new THREE.CatmullRomCurve3([[-.46,.02],[-.14,-.3],[.46,.34]].map(([x,y])=>new THREE.Vector3(x*size,y*size,size*.22)),false,'catmullrom',.02)
 mesh(new THREE.TubeGeometry(tick,24,size*.1,10),neon('#fff'),group)
 parent.add(group)
 return group
}
export function pedestal(color,parent,x=0,z=0,r=.8){
 const group=new THREE.Group()
 group.position.set(x,0,z)
 mesh(new THREE.CylinderGeometry(r,r*1.07,.16,64),metal('#25223a'),group,0,.08)
 const rim=mesh(new THREE.TorusGeometry(r*.94,.022,10,80),neon(color,1.3),group,0,.165)
 rim.rotation.x=Math.PI/2
 glow(color,r*3,group,0,.1,0,.4)
 parent.add(group)
 return group
}
// Lighting, floor, backdrop and a camera that always keeps the full width in view.
export function studio(scene,{from,to,floor,key='#fff',rim,height=1.5,aimY=1.15,distance=9.6}){
 scene.background=paint(512,264,(g,w,h)=>{
   g.fillStyle=to;g.fillRect(0,0,w,h)
   const r=g.createRadialGradient(w*.5,h*.48,0,w*.5,h*.48,w*.56)
   r.addColorStop(0,from);r.addColorStop(1,to)
   g.fillStyle=r;g.fillRect(0,0,w,h)
 })
 scene.environmentIntensity=.55
 const sun=new THREE.DirectionalLight(key,2.5)
 sun.position.set(-3.5,6.5,5)
 sun.castShadow=true
 sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-5.5,right:5.5,top:4.5,bottom:-3.5,far:16})
 sun.shadow.radius=5
 sun.shadow.normalBias=.03
 const back=new THREE.DirectionalLight(rim,3)
 back.position.set(3,3.5,-5)
 const fill=new THREE.PointLight(rim,14,9)
 fill.position.set(0,.8,3.2)
 scene.add(sun,back,fill)
 const ground=mesh(new THREE.CircleGeometry(14,64),new THREE.MeshStandardMaterial({color:floor,roughness:.78,transparent:true,alphaMap:paint(256,256,g=>{
   const r=g.createRadialGradient(128,128,0,128,128,128)
   r.addColorStop(0,'#fff');r.addColorStop(.22,'#ddd');r.addColorStop(.5,'#000')
   g.fillStyle=r;g.fillRect(0,0,256,256)
 })}),scene)
 ground.rotation.x=-Math.PI/2
 ground.receiveShadow=true
 ground.renderOrder=-2
 for(let i=0;i<3;i++){
   const ring=mesh(new THREE.TorusGeometry(2.2+i*1.5,.009,6,140),new THREE.MeshBasicMaterial({color:rim,transparent:true,opacity:.34-i*.09,toneMapped:false}),scene,0,.01)
   ring.rotation.x=Math.PI/2
 }
 const dust=new Float32Array(130*3)
 for(let i=0;i<130;i++){dust[i*3]=(i*.618%1-.5)*13;dust[i*3+1]=(i*.755%1)*4.5;dust[i*3+2]=(i*.57%1)*6-4.5}
 const motes=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(dust,3)),
   new THREE.PointsMaterial({color:rim,size:.035,transparent:true,opacity:.75,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}))
 scene.add(motes)
 const camera=new THREE.PerspectiveCamera(28,1.94,.1,60)
 let reach=distance
 return {camera,fit(aspect){camera.aspect=aspect;reach=distance*Math.max(1,1.9/aspect);camera.updateProjectionMatrix()},
   move(t,p){
     const turn=Math.sin(t*.33)*.07+p.x*.2
     camera.position.set(Math.sin(turn)*reach,height+aimY*.55+Math.sin(t*.27)*.1+p.y*.45,Math.cos(turn)*reach)
     camera.lookAt(0,aimY,0)
     motes.rotation.y=t*.025
     motes.position.y=Math.sin(t*.3)*.14
   }}
}

// The robot crew. Every project gets the same character with its own kit.
export function bot(parent,{color,body='#f5f2fb',eye=color,kit}){
 const root=new THREE.Group(),head=new THREE.Group(),torso=new THREE.Group()
 const skin=shell(body),trim=shell(color),dark=shell('#141222',{roughness:.12}),light=neon(eye,1.35)
 parent.add(root);root.add(torso,head)
 torso.position.y=.62
 const profile=[[0,-.46],[.17,-.44],[.33,-.3],[.42,-.06],[.4,.16],[.28,.32],[.13,.37],[0,.37]].map(p=>new THREE.Vector2(...p))
 mesh(new THREE.LatheGeometry(new THREE.SplineCurve(profile).getPoints(40),48),skin,torso)
 const belt=mesh(new THREE.TorusGeometry(.413,.03,12,64),trim,torso,0,.03);belt.rotation.x=Math.PI/2
 const heart=mesh(new THREE.SphereGeometry(.085,24,16),light,torso,0,.17,.36);heart.scale.z=.5
 glow(eye,.55,torso,0,.17,.45,.5)
 const jet=glow(color,.9,root,0,.08,0,.6)
 mesh(new THREE.CylinderGeometry(.1,.13,.16,24),dark,root,0,1.03)
 head.position.y=1.43
 mesh(box(1.12,.84,.84,.36),skin,head)
 mesh(box(.92,.58,.2,.25),dark,head,0,-.01,.36)
 const lid=mesh(new THREE.TorusGeometry(.2,.014,8,40,Math.PI*.7),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.32}),head,-.2,.02,.467)
 lid.rotation.z=1.65
 const eyes=[-1,1].map(side=>{
   const group=new THREE.Group()
   group.position.set(side*.21,.04,.475)
   const open=mesh(new THREE.CapsuleGeometry(.062,.09,8,20),light,group);open.scale.z=.3
   const smile=mesh(new THREE.TorusGeometry(.078,.026,10,28,Math.PI),light,group,0,-.03)
   glow(eye,.42,group,0,0,.02,.42)
   head.add(group)
   return {group,open,smile}
 })
 const mouth=mesh(new THREE.CapsuleGeometry(.032,.1,6,14),light,head,0,-.165,.475)
 mouth.rotation.z=Math.PI/2;mouth.scale.z=.35
 const big=kit==='headphones'
 for(const side of [-1,1]){
   const pod=mesh(new THREE.CylinderGeometry(big?.31:.17,big?.31:.19,big?.22:.14,40),trim,head,side*(big?.66:.6),0);pod.rotation.z=Math.PI/2
   const ring=mesh(new THREE.TorusGeometry(big?.2:.1,.022,10,40),light,head,side*(big?.78:.675),0);ring.rotation.y=Math.PI/2
 }
 if(kit){
   const band=mesh(new THREE.TorusGeometry(.64,big?.065:.04,14,60,Math.PI),big?trim:dark,head,0,.02);band.scale.y=big?.92:.8
 }else{
   mesh(new THREE.CylinderGeometry(.018,.024,.2,12),dark,head,0,.5)
   mesh(new THREE.SphereGeometry(.07,24,16),light,head,0,.63)
   glow(eye,.5,head,0,.63,0,.6)
 }
 if(kit==='headset'){
   const boom=new THREE.QuadraticBezierCurve3(new THREE.Vector3(.62,-.08,.06),new THREE.Vector3(.66,-.4,.4),new THREE.Vector3(.24,-.34,.56))
   mesh(new THREE.TubeGeometry(boom,30,.021,10),dark,head)
   mesh(new THREE.SphereGeometry(.062,20,16),trim,head,.24,-.34,.56)
 }
 const arms=[-1,1].map(side=>{
   const arm=new THREE.Group()
   arm.position.set(side*.42,.84,0)
   mesh(new THREE.SphereGeometry(.1,24,16),trim,arm)
   mesh(new THREE.CapsuleGeometry(.062,.22,8,18),skin,arm,0,-.2)
   mesh(new THREE.SphereGeometry(.098,24,18),trim,arm,0,-.41)
   root.add(arm)
   return arm
 })
 const seed=parent.children.length*1.7
 let x=0,y=0
 return {root,head,arms,heart,
  // look: gaze, talk: 0-1 speech level, happy: smiling eyes, raise: arm angles
  pose(t,{look=[0,0],talk=0,happy=false,raise=[.25,.25],lift=0}={}){
   const beat=t+seed
   x+=(look[0]-x)*.09;y+=(look[1]-y)*.09
   const hover=Math.sin(beat*1.7)*.055
   root.position.y=.26+hover+lift
   torso.rotation.z=Math.sin(beat*1.1)*.03
   head.rotation.set(-y*.4+Math.sin(beat*1.3)*.025,x*.6,Math.sin(beat*.8)*.04-x*.06)
   head.position.y=1.43+Math.sin(beat*1.7-.6)*.018
   const blink=beat%3.9<.13?.08:1
   for(const e of eyes){
     e.open.visible=!happy;e.smile.visible=happy
     e.open.scale.y=blink
     e.group.position.x=Math.sign(e.group.position.x)*.21+x*.045
     e.group.position.y=.04+y*.05
   }
   const speech=talk*(.45+.55*Math.abs(Math.sin(t*13)*Math.cos(t*7.3)))
   mouth.scale.set(1+speech*3,1-speech*.25,.35)
   arms.forEach((arm,i)=>{const s=i?1:-1;arm.rotation.z+=(s*(raise[i]+Math.sin(beat*1.7+i)*.05)-arm.rotation.z)*.12})
   jet.material.opacity=.5+Math.sin(beat*19)*.08-hover
   heart.scale.setScalar(1+Math.sin(beat*3.2)*.08);heart.scale.z*=.5
  }}
}
export function bars(count,color,parent,width=.075,geometry=new THREE.CapsuleGeometry(width/2,1-width,4,10)){
 const m=new THREE.InstancedMesh(geometry,shell('#fff',{roughness:.22}),count)
 m.castShadow=true
 m.frustumCulled=false
 const base=new THREE.Color(color)
 for(let i=0;i<count;i++)m.setColorAt(i,base)
 parent.add(m)
 return m
}
export {THREE}
