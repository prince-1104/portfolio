import {THREE,mount,mesh,shell,metal,paint,glow} from './showcase'

const symbol='M42 36h4v-3h2.7v3h2.2v-3h2.7v3.1c6.8.8 7.3 7 3.2 8.5 5.1 1.1 4.6 9.1-3.2 9.3V57h-2.7v-3h-2.2v3H46v-3h-4.5l.6-3.1H44V39h-2Zm6.5 3v4.4h2.2c5.4 0 5.5-4.4 0-4.4Zm0 7.1v4.8h2.7c6.1 0 6.2-4.8 0-4.8Z'

// flight = {angle, bank, thrust}, updated by the pointer-following code.
export const startRocket=(canvas,flight)=>mount(canvas,scene=>{
 scene.environmentIntensity=.8
 const sun=new THREE.DirectionalLight('#fff6ea',2.6);sun.position.set(-2,3,4)
 const rim=new THREE.DirectionalLight('#a98bff',4);rim.position.set(3,1,-3)
 scene.add(sun,rim)
 const ship=new THREE.Group(),body=new THREE.Group()
 scene.add(ship);ship.add(body)
 const hull=shell('#f7f9ff'),orange=shell('#ff6a1f'),steel=metal('#8f9cb8')
 const radius=y=>.62*Math.sqrt(Math.max(0,1-((y+.18)/1.28)**2))
 const slice=(a,b,grow=0)=>Array.from({length:32},(_,i)=>{const y=a+(b-a)*i/31;return new THREE.Vector2(radius(y)+(y<1.09?grow:0),y)})
 mesh(new THREE.LatheGeometry(slice(-.86,.62),64),hull,body)
 mesh(new THREE.LatheGeometry(slice(.6,1.1,.012),64),orange,body)
 for(const y of [.6,-.78])mesh(new THREE.TorusGeometry(radius(y)+.008,.026,12,64),steel,body,0,y).rotation.x=Math.PI/2
 mesh(new THREE.CylinderGeometry(.33,.44,.24,40),steel,body,0,-.95)
 const outline=new THREE.Shape()
 outline.moveTo(0,.34);outline.bezierCurveTo(.42,.2,.66,-.2,.56,-.82);outline.bezierCurveTo(.42,-.62,.22,-.52,0,-.5)
 const fin=new THREE.ExtrudeGeometry(outline,{depth:.07,bevelEnabled:true,bevelThickness:.04,bevelSize:.04,bevelSegments:5,curveSegments:24})
 fin.translate(0,0,-.035)
 for(let i=0;i<4;i++){
   const arm=new THREE.Group();arm.rotation.y=i*Math.PI/2;body.add(arm)
   mesh(fin,orange,arm,.43,-.42)
 }
 const coin=paint(256,256,g=>{
   const r=g.createLinearGradient(40,20,210,240);r.addColorStop(0,'#ffd469');r.addColorStop(.5,'#ff9f1c');r.addColorStop(1,'#ef7a08')
   g.fillStyle=r;g.fillRect(0,0,256,256)
   g.translate(128,128);g.scale(7.2,7.2);g.translate(-50,-45);g.fillStyle='#fff';g.fill(new Path2D(symbol),'evenodd')
 })
 const gold=metal('#ffc043',{roughness:.2}),faces=[]
 for(const side of [1,-1]){
   const port=new THREE.Group();port.position.set(0,.02,side*.6);port.rotation.y=side>0?0:Math.PI;body.add(port)
   mesh(new THREE.TorusGeometry(.36,.06,18,64),gold,port)
   faces.push(mesh(new THREE.CircleGeometry(.35,56),new THREE.MeshPhysicalMaterial({map:coin,metalness:.25,roughness:.25,clearcoat:1}),port,0,0,.02))
 }
 // Exhaust: soft shells whose brightness falls away along the plume.
 const plume=(color,r,length)=>{
   const geometry=new THREE.ConeGeometry(r,length,32,16,true);geometry.rotateX(Math.PI);geometry.translate(0,-length/2,0)
   const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{color:{value:new THREE.Color(color)},time:{value:0},size:{value:length}},
     vertexShader:'uniform float time,size;varying float k;void main(){k=-position.y/size;vec3 p=position;p.x+=sin(time*31.+k*9.)*.07*k;p.z+=cos(time*27.+k*8.)*.07*k;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
     fragmentShader:'uniform vec3 color;varying float k;void main(){gl_FragColor=vec4(color,pow(1.-k,1.35)*.9);}'})
   return mesh(geometry,material,body,0,-1.04)
 }
 const flames=[plume('#ff5a14',.36,1.5),plume('#ffb02e',.25,1.05),plume('#fff3c4',.14,.62)]
 const heat=glow('#ff7a24',1.9,body,0,-1.35,-.1,.6)
 const camera=new THREE.OrthographicCamera(-2.7,2.7,2.7,-2.7,.1,20);camera.position.z=8
 return {camera,calm:()=>flight.thrust<.02,update(t){
   const {angle,bank,thrust}=flight
   ship.rotation.set(.22,0,-angle*Math.PI/180)
   body.rotation.y=Math.sin(t*1.4)*.38+bank
   for(const f of faces)f.rotation.z=(angle-12)*Math.PI/180*(f===faces[0]?1:-1)
   flames.forEach((f,i)=>{f.material.uniforms.time.value=t;f.scale.set(1,.62+thrust*.5+Math.sin(t*(34+i*9))*.07,1)})
   heat.material.opacity=.4+thrust*.35+Math.sin(t*29)*.06
 }}
},{small:true})
