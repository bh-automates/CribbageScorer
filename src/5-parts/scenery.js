// What is behind the track: the backdrop, the pictures placed on it, the finish mark.
function scatter(W,H,small,gaps,inner,spots){
  // The same number of things on every screen size, each one placed only where it does not sit on top of another (a little overlap is allowed on the ground, for depth).
  const c=theme().place,hz=groundLine(),q=rnd(41+themeId().length*53+themeId().charCodeAt(0)),o=[],put=[],m=Math.min(W,H)*(small?.78:1),sk=c.inSky||[],u=c.oneOfAKind||[],g=c.onGround||[];
  const free=(x,y,rr,t)=>put.every(e=>Math.hypot(e[0]-x,e[1]-y)>(e[2]+rr)*t),add=(k,x,y,z,f)=>{o.push([k,x,y,z,f]);put.push([x,y,z*.42])};
  const place=(k,z,gen,t)=>{for(let a=0;a<18;a++){const e=gen();if(e&&free(e[0],e[1],z*.42,t)){add(k,e[0],e[1],z,e[2]);return}}};
  const done=()=>o.sort((a,b)=>a[4]-b[4]).map(e=>art(e[0],e[1],e[2],e[3])).join('');
  if(themeId()!=='classic')for(const e of spots||[])if(e.s>=11)put.push([e.x,e.y,e.s*.45]);
  sk.forEach((k,i)=>{let x,y,z;
    if(inner){z=Math.min(m*.3,(inner.y1-inner.y0)*.36)*(k==='moon'?.7:1);x=inner.x0+(inner.x1-inner.x0)*(k==='moon'?.86:(i+.5)/sk.length+(q()-.5)*.1);y=inner.y0+z*.52+q()*5}
    else{z=m*(k==='moon'?.2:.3);x=W*(k==='moon'?.84:(i+.5)/sk.length+(q()-.5)*.16);y=Math.min(hz?hz*H-z*.6:H*.3,z*.5+4+q()*H*.12)}
    if(free(x,y,z*.42,.9))add(k,x,y,z,0)});
  if(gaps&&!hz&&g.length){const pc=W<340?2:3,z=Math.max(18,Math.min(gaps.size*1.55,m*.26));
    for(let gi=0;gi<gaps.n;gi++)for(let j=0;j<pc;j++)place(g[(gi*pc+j)%g.length],z,()=>{const e=gaps.at(gi,.06+q()*.88);return [e[0],e[1],e[1]]},1.25);
    return done()}
  if(inner&&spreadOnLoop()){const iw=inner.x1-inner.x0,g0=hz*H,g1=inner.y1+6,zb=Math.min((inner.y1-inner.y0)*.5,iw*.2),nu=Math.min(u.length,2);
    if(c.middle){const z=zb*1.25,f=g0+(g1-g0)*.62;add(c.middle,inner.x0+iw*.44,f-z*.46,z,f)}
    for(let i=0;i<(c.middle?7:8);i++){const isU=i<nu,k=isU?u[i]:g[(i-nu)%g.length],d=isU?.85+q()*.15:q()*.7,z=zb*(.5+d*.5);
      place(k,z,()=>{const fx=isU?(i?.7+q()*.2:.1+q()*.2):.04+q()*.92;if(z>zb*.7&&Math.abs(fx-.5)<.1)return null;const f=g0+(g1-g0)*(.12+(isU?d:q()*.7)*.88);return [inner.x0+iw*fx,f-z*.46,f]},.92)}
    return done()}
  if(hz){for(let i=0;i<8;i++){const isU=i<u.length,k=isU?u[i]:g[(i-u.length)%g.length];if(small&&isU&&theme().centrePictures.includes(k))continue;
      const d0=isU?.25+q()*.3:q(),z=m*(.17+d0*.15)*(isU?1.25:1);place(k,z,()=>{const d=isU?d0:q(),f=Math.min(H+6,H*(hz+(1-hz)*(.15+d*.85)));return [W*(isU?.15+q()*.7:q()),f-z*.46,f]},.86)}
    return done()}
  for(let i=0;i<(inner?6:10)&&g.length;i++){const z=m*(.15+q()*.1);place(g[i%g.length],z,()=>{const x=inner?inner.x0+q()*(inner.x1-inner.x0):q()*W,y=inner?inner.y0+z*.4+q()*(inner.y1-inner.y0-z*.8):H*(.1+q()*.84);return [x,y,y+z/2]},1.1)}
  return done()}

const rnd=x=>()=>(x=x*16807%2147483647)/2147483647;
function backdrop(W,H){
  const t=theme(),id=themeId(),q=rnd(7+id.length*31),n=(a,b=0)=>(b+q()*a).toFixed(0);
  const dots=(c,col,r,ym=1)=>`<g fill="${col}">${Array.from({length:c},()=>`<circle cx="${n(W)}" cy="${n(H*ym)}" r="${(r*(.6+q()*.8)).toFixed(1)}" opacity="${(.35+q()*.6).toFixed(2)}"/>`).join('')}</g>`;
  const ridge=(y,amp,c,col)=>{let D=`M0 ${H}V${y.toFixed(0)}`;for(let i=1;i<=c;i++)D+=`L${(W*(i-.5)/c).toFixed(0)} ${(y-amp*(.45+q()*.55)).toFixed(0)}L${(W*i/c).toFixed(0)} ${(y-amp*q()*.3).toFixed(0)}`;return `<path d="${D}V${H}Z" fill="${col}"/>`};
  const pines=(c,col,sc)=>Array.from({length:c},()=>[+n(W),+n(H*.8,H*.25),sc*(.7+q()*.7)]).sort((a,b)=>a[1]-b[1]).map(([x,y,z])=>`<path d="M${x} ${y-22*z}l${7*z} ${13*z}h${-3*z}l${5*z} ${9*z}H${x-9*z}l${5*z} ${-9*z}h${-3*z}Z" fill="${col}"/>`).join('');
  let o=`<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.sky[0]}"/><stop offset="1" stop-color="${t.sky[1]}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#sk)"/>`;
  const draw=BACKDROPS[id];if(draw)o+=draw({W,H,q,n,dots,ridge,pines});   // each theme's own drawing is in backdrops.js
  return o}
const art=(k,x,y,z)=>`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(z/100).toFixed(3)})">${PICTURES[k]}</g>`;
// spots: where there is free space for props on this board shape; the first is the biggest
const scenery=(W,H,spots,txt,gaps,inner)=>{if(!sceneryOn())return '';const ps=theme().centrePictures;return `<g id="under">${backdrop(W,H)}${scatter(W,H,!!txt,gaps,inner,spots)}${(themeId()==='classic'?[]:spots).map((q,i)=>q.s<11?'':art(ps[i%ps.length],q.x,q.y,q.s)).join('')}${txt&&theme().showsDistance?`<text id="heroT" x="${txt.x}" y="${txt.y}" text-anchor="middle" style="font-size:15px;font-weight:700;fill:#f3f4f6"></text>`:''}</g>`};
const endMark=(fin,u,w)=>{if(!sceneryOn())return '';const mark=theme().finish,F=q=>q[0].toFixed(1)+' '+q[1].toFixed(1);
  if(mark==='flag')return `<path d="M${F(fin)}v-24" stroke="var(--on)" stroke-width="2.5" stroke-linecap="round"/><path d="M${fin[0].toFixed(1)} ${(fin[1]-24).toFixed(1)}l15 5-15 6Z" fill="#e23b3b"/>`;
  if(mark==='line')return `<path d="M${F(u)}L${F(w)}" stroke="#fff" stroke-width="7"/><path d="M${F(u)}L${F(w)}" stroke="#12161c" stroke-width="3.5" stroke-dasharray="3.5 3.5" transform="translate(-1.75 0)"/><path d="M${F(u)}L${F(w)}" stroke="#12161c" stroke-width="3.5" stroke-dasharray="3.5 3.5" stroke-dashoffset="3.5" transform="translate(1.75 0)"/>`;
  return ''};
