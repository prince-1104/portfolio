// The spacecraft is decoration. Native cursors and touch gestures stay intact.
export function fly(pad,banner){

  const ship = document.createElement('div');
  ship.id = 'ship';
  ship.setAttribute('aria-hidden','true');
  ship.innerHTML = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="hull" x2="1" y2="0">
        <stop stop-color="#b8c9da"/><stop offset=".37" stop-color="#fff"/>
        <stop offset=".65" stop-color="#f8fdff"/><stop offset="1" stop-color="#8394b2"/>
      </linearGradient>
      <linearGradient id="fins" x2="1" y2=".4">
        <stop stop-color="#ffad29"/><stop offset=".46" stop-color="#ff6b24"/><stop offset="1" stop-color="#d83015"/>
      </linearGradient>
    </defs>
    <g stroke="#172033" stroke-width="3.2" stroke-linejoin="round">
      <g class="flame">
        <path d="M39 73Q37 84 50 98Q62 83 61 73Z" fill="#ff6b16" stroke="#c8480d" stroke-width="2"/>
        <path d="M44 73Q42 81 50 90Q58 81 56 73Z" fill="#ffe854" stroke="none"/>
        <path d="M48 74L50 84L53 74Z" fill="white" stroke="none"/>
      </g>
      <path d="M34 43 Q9 56 16 79 Q22 70 37 67 M66 43 Q91 56 84 79 Q78 70 63 67" fill="url(#fins)"/>
      <path d="M38 63L34 75H66L62 63" fill="#7a8aa1"/>
      <path d="M50 3 Q15 28 35 68 H65 Q85 28 50 3Z" fill="url(#hull)"/>
      <path d="M50 3Q40 10 34 23H66Q60 10 50 3Z" fill="url(#fins)"/>
      <circle cx="50" cy="45" r="17.6" fill="#ff9711"/>
      <circle cx="50" cy="45" r="14.6" fill="none" stroke="#ffcd58" stroke-width="1.6"/>
    </g>
    <g id="coin" fill="#fff" stroke="none">
      <path fill-rule="evenodd" d="M42 36h4v-3h2.7v3h2.2v-3h2.7v3.1c6.8.8 7.3 7 3.2 8.5 5.1 1.1 4.6 9.1-3.2 9.3V57h-2.7v-3h-2.2v3H46v-3h-4.5l.6-3.1H44V39h-2Zm6.5 3v4.4h2.2c5.4 0 5.5-4.4 0-4.4Zm0 7.1v4.8h2.7c6.1 0 6.2-4.8 0-4.8Z"/>
    </g>
  </svg>`;
  const drawing = ship.firstElementChild;
  const canvas = document.createElement('canvas');
  ship.append(canvas);
  document.body.append(ship);
  // The drawn ship stays as the fallback until the 3D one is ready.
  const flight={angle:42,bank:0,thrust:0};
  let rocket,gone=false;
  import('./rocket').then(m=>gone?null:m.startRocket(canvas,flight)).then(r=>{
    if(gone||!r){r?.dispose();return}
    rocket=r;
    ship.classList.add('solid');
  }).catch(()=>{});
  const coin = ship.querySelector('#coin');
  const bounds = () => pad.getBoundingClientRect();
  const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
  let x=bounds().left, y=bounds().top, angle=42, zoom=1;
  let target=null, last=0, frame=0, timer;
  const restingSize = () => innerWidth<=550 ? .67 : .88;

  function draw() {
    ship.style.transform = `translate3d(${x}px,${y}px,0) scale(${zoom})`;
    drawing.style.transform = `rotate(${angle}deg)`;
    flight.angle=angle;
    coin.setAttribute('transform',`rotate(${12-angle} 50 45)`);
  }
  function park() {
    target=null;
    const box=bounds();
    x=box.left; y=box.top; angle=42; zoom=restingSize();
    flight.bank=flight.thrust=0;
    draw();
  }
  function move(t) {
    frame=0;
    if(document.hidden || document.querySelector('dialog[open]')) { park();return; }
    const home=target ? null : bounds();
    const dx=(target?.x ?? home.left)-x, dy=(target?.y ?? home.top)-y;
    const distance = Math.hypot(dx,dy);
    const dt = clamp(t-last,1,40);
    last=t;
    const speed=1-Math.exp(-dt/(target?86:145));
    x+=dx*speed; y+=dy*speed;
    const heading = distance>8 ? Math.atan2(dy,dx)*180/Math.PI+90 : 42;
    const turn = ((heading-angle)%360+540)%360-180;
    angle+=turn*(1-Math.exp(-dt/76));
    flight.bank+=(clamp(turn*.016,-.95,.95)-flight.bank)*speed;
    flight.thrust+=(clamp(distance/160,0,1)-flight.thrust)*speed;
    const size=target ? .79 : restingSize();
    zoom+=(size-zoom)*speed;
    draw();
    if(distance>.25 || Math.abs(turn)>.4 || Math.abs(size-zoom)>.01) requestMove();
    else if(!target) park();
  }
  function requestMove() {
    if(!frame)frame=requestAnimationFrame(move);
  }
  function returnHome() {
    clearTimeout(timer);
    target=null;
    if(bounds().top<-35) park();
    else requestMove();
  }
  function follow(e) {
    if(document.querySelector('dialog[open]') || !e.isPrimary) return;
    const touch=e.pointerType==='touch';
    if(touch && !banner.contains(e.target))return;
    const offset = e.clientX<62 ? 37 : -37;
    const below = e.clientY<60;
    if(!target && y<-50){ x=e.clientX+offset; y=-20; }
    target={
      x:clamp(e.clientX+offset,25,innerWidth-25),
      y:clamp(e.clientY+(below?34:-34),25,innerHeight-25)
    };
    clearTimeout(timer);
    timer=setTimeout(returnHome,touch?780:1800);
    requestMove();
  }
  function align() {
    if(!target&&!frame)park();
  }
  document.addEventListener('pointermove',follow,{passive:true});
  banner.addEventListener('pointerdown',follow,{passive:true});
  const leave=e=>{if(e.pointerType!=='touch')returnHome()};
  document.documentElement.addEventListener('pointerleave',leave);
  window.addEventListener('blur',returnHome);
  window.addEventListener('scroll',align,{passive:true});
  window.addEventListener('resize',align);
  const sizeWatcher = new ResizeObserver(align);
  sizeWatcher.observe(banner);
  park();
  return ()=>{
    sizeWatcher.disconnect();clearTimeout(timer);cancelAnimationFrame(frame);
    document.removeEventListener('pointermove',follow);
    banner.removeEventListener('pointerdown',follow);
    document.documentElement.removeEventListener('pointerleave',leave);
    window.removeEventListener('blur',returnHome);
    window.removeEventListener('scroll',align);
    window.removeEventListener('resize',align);
    gone=true;rocket?.dispose();
    ship.remove();
  }
}
