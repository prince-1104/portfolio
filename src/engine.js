import * as THREE from 'three'

// A moving iridescent surface, shaded using the actual tube normals and
// view vector. The longitude of each seam is independent of the camera.
const vertex = `
varying vec3 vNormal, eye;
varying vec2 vUv;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  vNormal=normalize(normalMatrix*normal);
  eye=-p.xyz;
  vUv=uv;
  gl_Position=projectionMatrix*p;
}`
const fragment = `
varying vec3 vNormal,eye;
varying vec2 vUv;
uniform float time, band, light;
uniform vec3 primary,secondary,neon;
const float tau=6.2831853;
float pulse(float x,float sharp){return pow(.5+.5*cos(x*tau),sharp);}
void main(){
  vec3 n=normalize(vNormal),v=normalize(eye),r=reflect(-v,n);
  float fres=pow(1.-abs(dot(v,n)),2.6);
  float u=vUv.x, w=vUv.y;
  float a=atan(r.y,r.x);
  float flow=time*.043;
  float x=sin(a*2.+time*.25)+.85*r.z+.6*cos(tau*(u*3.+flow));
  float longitude=w+u*3.+.08*sin(tau*(u*4.-flow));
  float shift=.5+.5*cos(a+tau*u*2.+1.3*r.z+time*.43);
  vec3 color=mix(primary,secondary,shift);
  color=mix(color,neon, .62*pulse(u*3.+.1*w-flow,.85));
  vec3 ink=mix(vec3(.014,.012,.048),vec3(.11,.12,.23),light);
  vec3 col=ink+color*(.12+.18*shift);
  col+=mix(neon,color,.4)*pulse(x*.42,.9)*.62;
  col+=mix(color,vec3(1.),.5)*pulse(x*.42,40.)*.92;
  col+=color*pulse(r.z*.9+.45*sin(a+flow*4.),11.)*.31;
  col+=color*(pulse(longitude*9.+flow,12.)*.42+pulse(longitude*2.,8.)*.34);
  col+=mix(color,vec3(1.),.4)*pulse(longitude*3.+flow,95.)*.83;
  col*=.88+.12*cos(vUv.x*tau*380.);
  col+=fres*mix(color,vec3(1.),.47)*1.35;
  col+=vec3(1.,.91,1.)*pulse(r.y+.45*r.x,.0+160.)*.57;
  col+=pulse(u*3.-flow*3.,18.)*(.25+fres)*color;
  if(band>0.)col=mix(col,color*.95+vec3(.12)+fres*.42,band);
  gl_FragColor=vec4(col,1.);
}`

// The view through the ring: a drifting picture with a rippling, lit edge.
const portalFragment = `
varying vec2 vUv;
uniform sampler2D map;
uniform float time,ready,aspect,light;
uniform vec2 shift;
uniform vec3 primary,neon;
void main(){
  vec2 p=vUv*2.-1.;
  float r=length(p),a=atan(p.y,p.x);
  float edge=smoothstep(.55,1.,r);
  p*=1.+edge*(.07*sin(a*6.+time*1.3)+.05*sin(a*11.-time*1.9));
  p*=.93+.03*sin(time*.21);
  vec2 uv=vec2(.625+p.x*.5/aspect,.5+p.y*.5)+shift*vec2(.035,.05)+vec2(.012*sin(time*.17),0.);
  vec3 col=texture2D(map,clamp(uv,0.,1.)).rgb;
  col=mix(col*vec3(.8,.78,.98),col,light);
  col=mix(col,mix(primary,neon,.55)*(.55+.45*sin(a*3.-time*1.5)),edge*.75);
  col+=primary*pow(edge,3.)*.5;
  gl_FragColor=vec4(col,(1.-smoothstep(.86,1.,r))*ready);
}`

function createPath(shape,at,segments=280){
  const points=[]
  for(let j=0;j<segments;j++)points.push(at(j/segments*Math.PI*2))
  return new THREE.CatmullRomCurve3(points,shape!=='Helix','catmullrom',.5)
}
const V=(x,y,z)=>new THREE.Vector3(x,y,z)
export function startEngine(canvas,shape,theme,light,paused,small=false,background=''){
 const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:location.search.includes('render=1')})
 renderer.setPixelRatio(Math.min(devicePixelRatio,small?1.1:1.7))
 const scene=new THREE.Scene(),group=new THREE.Group(),stars=new THREE.Group()
 const camera=new THREE.PerspectiveCamera(36,1,.1,50)
 camera.position.z=9.35
 scene.add(group,stars)
 const c=hex=>new THREE.Color(hex).convertLinearToSRGB()
 const uni={time:{value:0},primary:{value:c(theme.accent)},secondary:{value:c(theme.secondAccent)},neon:{value:c(theme.glow)},light:{value:+light}}
 const tau=Math.PI*2
 let seed=17
 const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 const sparks=[]
 const dot=document.createElement('canvas')
 dot.width=dot.height=64
 const ink=dot.getContext('2d'),halo=ink.createRadialGradient(32,32,0,32,32,32)
 halo.addColorStop(0,'#fff');halo.addColorStop(.18,'#ffffffb0');halo.addColorStop(.5,'#ffffff24');halo.addColorStop(1,'#fff0')
 ink.fillStyle=halo;ink.fillRect(0,0,64,64)
 const flare=new THREE.CanvasTexture(dot)
 function tube(curve,radius,band=0){
   const geometry=new THREE.TubeGeometry(curve,small?176:384,radius,radius>.12?64:12,curve.closed)
   const material=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:{...uni,band:{value:band}}})
   group.add(new THREE.Mesh(geometry,material))
 }
 function filament(curve,color,opacity,animated=false){
   const geo=new THREE.BufferGeometry().setFromPoints(curve.getPoints(360))
   const material=new THREE.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:light?THREE.NormalBlending:THREE.AdditiveBlending})
   group.add(new THREE.Line(geo,material))
   if(animated){
     const trail=new THREE.BufferGeometry()
     const p=new Float32Array(50*3),fade=new Float32Array(50*3)
     for(let j=0;j<50;j++)fade.fill((j/49)**2,j*3,j*3+3)
     trail.setAttribute('position',new THREE.BufferAttribute(p,3))
     trail.setAttribute('color',new THREE.BufferAttribute(fade,3))
     const line=new THREE.Line(trail,new THREE.LineBasicMaterial({color,vertexColors:true,transparent:true,opacity:.95,depthWrite:false,blending:THREE.AdditiveBlending}))
     line.frustumCulled=false
     group.add(line)
     const head=new THREE.Sprite(new THREE.SpriteMaterial({map:flare,color,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}))
     head.scale.setScalar(.26)
     group.add(head)
     sparks.push({p,trail,curve,head,offset:rand(),speed:.04+rand()*.09})
   }
 }
 let portal
 const primary=theme.accent,blue=theme.secondAccent
 if(shape==='Hyperloop'){
   // A twisted bundle that folds over itself in space.
   function point(t,offset=0,phase=0){
     const bend=4*t+.3*Math.sin(t*2)
     const radius=2.02+.05*Math.cos(3*t)+offset*Math.cos(bend+phase)
     return V(radius*Math.cos(t),radius*Math.sin(t),.2*Math.sin(2*t+.45)+offset*Math.sin(bend+phase))
   }
   tube(createPath(shape,t=>point(t)),.22)
   for(let k=0;k<5;k++)tube(createPath(shape,t=>point(t,.3+k*.015,k*tau/5)),k===1?.085:.042,k%2*.36)
   for(let k=0;k<58;k++){
     const off=.36+rand()**2*.4,offset=rand()*tau
     filament(createPath(shape,t=>point(t,off,offset)),k%3?primary:blue,.11+rand()*.32,k%5===0)
   }
   for(let k=0;k<3;k++){
     const d=2.8+.13*k
     filament(createPath(shape,t=>V(Math.cos(t)*d,Math.sin(t)*d,.36*Math.sin(2*t+k*.08))),k===0?primary:blue,.32,k===0)
   }
   if(background){
     const map=new THREE.Texture()
     const view={...uni,map:{value:map},ready:{value:0},aspect:{value:2},shift:{value:new THREE.Vector2()}}
     portal=new THREE.Mesh(new THREE.CircleGeometry(1.92,96),new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:portalFragment,uniforms:view,depthWrite:false,blending:THREE.CustomBlending,blendSrcAlpha:THREE.OneFactor}))
     // Blended but not flagged transparent, so it is drawn before the ring and never covers it.
     portal.renderOrder=-1
     scene.add(portal)
     const image=new Image()
     if(/^https:/.test(background))image.crossOrigin='anonymous'
     image.onload=()=>{map.image=image;map.needsUpdate=true;view.aspect.value=image.width/image.height;portal.userData.loaded=true;if(paused){view.ready.value=1;paint()}}
     image.src=background
   }
 }else if(shape==='Orbit'){
   for(let i=0;i<3;i++){
     const path=(t,offset=0)=>V((2.05+offset)*Math.cos(t),(2.05+offset)*Math.sin(t),0).applyAxisAngle(V(1,0,0),1.05).applyAxisAngle(V(0,0,1),i*tau/3)
     tube(createPath(shape,t=>path(t)),.162)
     for(let k=0;k<11;k++)filament(createPath(shape,t=>path(t,.19+k*.042)),k%3?primary:blue,.4,k%4===0)
   }
   group.add(new THREE.Mesh(new THREE.SphereGeometry(.7,72,48),new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:{...uni,band:{value:0}}})))
 }else{
   const h=(t,i,r=1)=>V(r*Math.cos(t*2+i),4.9*(t/tau-.5),r*Math.sin(t*2+i))
   for(const side of [0,Math.PI]){
     tube(createPath(shape,t=>h(t,side)),.124)
     for(let i=0;i<10;i++)filament(createPath(shape,t=>h(t,side,1.15+i*.035)),i%2?primary:blue,.6)
   }
   for(let i=0;i<=54;i++){
     let t=i/55*tau
     const line=new THREE.LineCurve3(h(t,0),h(t,Math.PI))
     filament(line,i%3?primary:blue,.64)
   }
 }
 const dust=[],dense=small?400:1850
 for(let j=0;j<dense;j++){
   const t=rand()*tau,r=1.85+rand()**2*2.1
   dust.push(r*Math.cos(t),r*Math.sin(t),1.2*Math.sin(t*2)+rand()*1.45-.7)
 }
 const cloud=new THREE.BufferGeometry()
 cloud.setAttribute('position',new THREE.Float32BufferAttribute(dust,3))
 stars.add(new THREE.Points(cloud,new THREE.PointsMaterial({color:primary,map:flare,transparent:true,opacity:.9,size:.05,blending:light?THREE.NormalBlending:THREE.AdditiveBlending,depthWrite:false})))
 const pointer=new THREE.Vector2(),current=new THREE.Vector2()
 function track(e){
   const box=canvas.getBoundingClientRect()
   pointer.x=THREE.MathUtils.clamp((e.clientX-box.left)/box.width-.5,-.8,.8)
   pointer.y=THREE.MathUtils.clamp((e.clientY-box.top)/box.height-.5,-.8,.8)
 }
 let last=0,elapsed=0,frame=0,visible=false
 const paint=()=>{
   const t=elapsed
   uni.time.value=t
   current.lerp(pointer,.065)
   group.rotation.set(-.26+.15*Math.sin(t*.26)+current.y*.42, .79+.15*Math.sin(t*.41)+current.x*.46, -.56+.13*Math.sin(t*.23))
   if(shape==='Hyperloop'){
     group.rotation.set(-.2+.07*Math.sin(t*.26)+current.y*.34,.36+.12*Math.sin(t*.31)+current.x*.42,-t*.11)
     if(portal){
       portal.rotation.set(group.rotation.x,group.rotation.y,0)
       const {ready,shift}=portal.material.uniforms
       shift.value.copy(current)
       if(portal.userData.loaded)ready.value+=(1-ready.value)*.05
     }
   }
   if(shape==='Orbit'){group.rotation.y=t*.27+current.x*.6;group.rotation.x=.19+current.y*.6}
   if(shape==='Helix'){group.rotation.set(.06,t*.48+.5,-.48)}
   group.position.y=.06*Math.sin(t*.8)
   if(portal)portal.position.y=group.position.y
   stars.rotation.copy(group.rotation)
   stars.rotation.z+=t*.038
   for(const s of sparks){
     for(let j=0;j<s.p.length/3;j++){
       s.curve.getPoint((s.offset+t*s.speed+j*.0016)%1,s.head.position).toArray(s.p,j*3)
     }
     s.trail.attributes.position.needsUpdate=true
   }
   renderer.render(scene,camera)
 }
 function animate(now){
   if(!visible||paused)return
   frame=requestAnimationFrame(animate)
   if(small&&now-last<30)return
   elapsed+=Math.min(66,Math.max(0,now-last))*.001*theme.speed
   last=now
   paint()
 }
 const resize=new ResizeObserver(()=>{
    const {clientWidth:w,clientHeight:h}=canvas
    if(w&&h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.position.z=9.45/Math.min(1,w/h);camera.updateProjectionMatrix();paint()}
 })
 const viewport=new IntersectionObserver(([e])=>{
    visible=e.isIntersecting
    cancelAnimationFrame(frame)
    if(visible)animate(performance.now())
 })
 resize.observe(canvas);viewport.observe(canvas)
 if(!paused&&!small)window.addEventListener('pointermove',track,{passive:true})
 paint()
 return ()=>{
   cancelAnimationFrame(frame)
   window.removeEventListener('pointermove',track)
   viewport.disconnect();resize.disconnect()
   scene.traverse(obj=>{obj.geometry?.dispose();obj.material?.dispose()})
   flare.dispose()
   portal?.material.uniforms.map.value.dispose()
   renderer.dispose()
 }
}
