// The board: the track, its holes, the pegs on it and how they move. Classic first, then loop and hill.
// ---- board ----
let G=null,shown=[],raf=0,after=null,lift={},way=null;  // way: keep the board the same way round unless the space really changes
// the track for the loop and the hill: a centre line, with a lane each side of it
const segP=(a,b)=>{const c=Math.max(1,Math.hypot(b[0]-a[0],b[1]-a[1])/3|0);return Array.from({length:c+1},(_,i)=>[a[0]+(b[0]-a[0])*i/c,a[1]+(b[1]-a[1])*i/c])};
const arcP=(cx,cy,R,a0,a1)=>{const c=Math.max(2,Math.abs(a1-a0)*Math.PI/180*R/3|0);return Array.from({length:c+1},(_,i)=>{const a=(a0+(a1-a0)*i/c)*Math.PI/180;return [cx+R*Math.cos(a),cy+R*Math.sin(a)]})};
const loopP=(x0,y0,x1,y1,R,gap)=>{const m=(x0+x1)/2;return [...segP([m-gap/2,y1],[x0+R,y1]),...arcP(x0+R,y1-R,R,90,180),...segP([x0,y1-R],[x0,y0+R]),...arcP(x0+R,y0+R,R,180,270),...segP([x0+R,y0],[x1-R,y0]),...arcP(x1-R,y0+R,R,270,360),...segP([x1,y0+R],[x1,y1-R]),...arcP(x1-R,y1-R,R,0,90),...segP([x1-R,y1],[m+gap/2,y1])]};
const hillP=(x0,x1,yb,rise,gap,stub)=>{const sl=rise/(x1-x0);let p=segP([x0-stub,yb+stub*sl],[x0,yb]),y=yb;
  for(let i=0;i<4;i++){const [a,b]=i%2?[x1,x0]:[x0,x1];p.push(...segP([a,y],[b,y-rise]));y-=rise;if(i<3){p.push(...(i%2?arcP(b,y-gap/2,gap/2,90,270):arcP(b,y-gap/2,gap/2,90,-90)));y-=gap}}
  return [...p,...segP([x0,y],[x0-stub,y-stub*sl])]};
function track(raw){
  const p=[raw[0]];for(const q of raw)if(Math.hypot(q[0]-p[p.length-1][0],q[1]-p[p.length-1][1])>.01)p.push(q);
  const c=[0];for(let i=1;i<p.length;i++)c.push(c[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));const L=c[c.length-1];
  return {L,at(x,off=0){x=Math.max(0,Math.min(L,x));let lo=1,hi=c.length-1;while(lo<hi){const m=lo+hi>>1;c[m]<x?lo=m+1:hi=m}const a=p[lo-1],b=p[lo],l=c[lo]-c[lo-1],t=(x-c[lo-1])/l,tx=(b[0]-a[0])/l,ty=(b[1]-a[1])/l;return [a[0]+(b[0]-a[0])*t-ty*off,a[1]+(b[1]-a[1])*t+tx*off]}}}
function build(){
  const box=$('board'),W=box.clientWidth,H=box.clientHeight;if(W<50||H<50)return;
  if(boardShape()!=='classic')return buildT(box,W,H);
  const ps=trackNumbers(),k=ps.length,flat=way=W>H*(way===null?1.15:way?.92:1.35),A=flat?W:H,Bd=flat?H:W,top=flat?9:0,col=(Bd-top)/4;
  const d=Math.min(col*(k===3?.107:.15),22),lane=d*1.6,wide=(k-1)*d,deep=d+6+2*wide,m=Math.max(deep+lane/2+5,2.3*(A-lane-8)/37.1+lane/2+4);  // room for the turns, and for the start holes
  const span=A-2*m,g=span/32.5,r=Math.min(g*.3,lane*.27),drop=Math.min(g*3.1,m-lane*.62-3),stub=g*2.3;
  const P=(a,b)=>flat?[a,b]:[b,H-a],f=q=>q.map(x=>x.toFixed(2)).join(' ');
  const off=i=>i*g+Math.floor(i/5)*g*.7,mid=c=>top+col*(c+.5),shift=(p,c)=>(c%2?-1:1)*(p*2-(k-1))*d;
  const X=(p,c)=>mid(c)+shift(p,c);
  const turn=(p,c)=>{const w=X(p,c+1)-X(p,c),dep=deep-(shift(p,c)+wide);return {w,dep,R:Math.min(dep,w/2)}};
  const at=n=>{const c=Math.floor((n-1)/30),i=(n-1)%30;return {c,a:c%2?A-m-off(i):m+off(i)}};
  const paths=ps.map(p=>{let D='M'+f(P(m-stub,X(p,0)));
    for(let c=0;c<4;c++){const s=c%2?-1:1,end=c%2?m:A-m;D+='L'+f(P(end,X(p,c)));
      if(c<3){const {dep,R}=turn(p,c),b0=X(p,c),b1=X(p,c+1),e=end+s*dep;
        D+='L'+f(P(e-s*R,b0))+'Q'+f(P(e,b0))+' '+f(P(e,b0+R))+'L'+f(P(e,b1-R))+'Q'+f(P(e,b1))+' '+f(P(e-s*R,b1))+'L'+f(P(end,b1))}}
    return D+'L'+f(P(m-drop,mid(3)))});
  const holes=ps.flatMap(p=>[P(m-2.3*g,X(p,0)),P(m-1.3*g,X(p,0)),...Array.from({length:120},(_,j)=>{const q=at(j+1);return P(q.a,X(p,q.c))})]);
  const fin=P(m-drop,mid(3)),tag=wide+lane/2;let T='';
  for(let n=10;n<=120;n+=10){if(flat&&n===70&&g<10)continue;const q=at(n),u=P(q.a,mid(q.c)-tag-(flat?9:13));T+=`<text x="${u[0]}" y="${u[1]+4.5}" text-anchor="middle">${n}</text>`}
  const mark=(c,words)=>{const s=c%2?1:-1,a=(c%2?A-m:m)+s*g*.62,u=P(a,mid(c)-tag-3),w=P(a,mid(c)+tag+3);
    const q=P(c%2?A-m-(flat?0:g*.6):m+(flat?0:g*.6),mid(c)-tag-(flat?9:(col-2*tag)/2));
    return `<path d="M${f(u)}L${f(w)}" stroke="var(--bg)" stroke-width="6"/><path d="M${f(u)}L${f(w)}" stroke="var(--on)" stroke-width="3.4"/><path d="M${f(P(a,mid(c)-tag))}L${f(P(a,mid(c)+tag))}" stroke="var(--cut)" stroke-width="3.4"/>`+(flat?`<text x="${q[0]}" y="${q[1]+4.5}" text-anchor="${c%2?'end':'start'}">${words.join(' ')}</text>`:words.map((t,i)=>`<text x="${q[0]}" y="${q[1]+4.5+(i-(c%2?0:words.length-1))*14}" text-anchor="middle">${t}</text>`).join(''))};
  T+=mark(2,['double','skunk'])+mark(3,['skunk'])+endMark(fin,P(m-g*.75,mid(3)-tag),P(m-g*.75,mid(3)+tag));
  const gapH=col-2*tag-2,under=scenery(W,H,[],null,{n:3,size:gapH,at:(c,f)=>P(m+f*(A-2*m),top+col*(c+1))});
  const pr=Math.max(7.5,Math.min(lane*.64,15));
  const peg=(p,i)=>sceneryOn()&&theme().monsterPegs&&!(p===2&&pacerOn())?`<g id="g${p}${i}"><rect x="${-pr+1.5}" y="${-pr+2.5}" width="${pr*2}" height="${pr*2}" rx="3" fill="#0006"/>${chomper(p,pr)}<text id="x${p}${i}" style="display:none"></text></g>`:p===2&&pacerOn()?`<g id="g${p}${i}"><circle cx="1.5" cy="2.5" r="${pr+2.5}" fill="#0006"/>${pToken(pr+1)}<text id="x${p}${i}"></text></g>`:`<g id="g${p}${i}"><circle cx="1.5" cy="2.5" r="${pr+1.5}" fill="#0006"/>${SHAPE(p,pr,`fill="var(--p${p})" stroke="var(--s${p})" stroke-width="2.5"`)}${shapesOn()?'':`<circle r="${pr+1.6}" fill="none" stroke="#12161c" stroke-width="1"/>`}<text id="x${p}${i}" y="${pr*(shapesOn()&&p===2?.62:.4)}" text-anchor="middle" style="font-size:${pr*1.2}px;font-weight:700;fill:var(--t${p})"></text></g>`;
  $('svg')?.remove();box.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 ${W} ${H}" role="img" id="svg">${under}
  <g fill="none" stroke-linejoin="round" stroke-linecap="round">${paths.map((D,p)=>`<path d="${D}" stroke="var(--edge)" stroke-width="${lane+2.5}"/><path id="l${p}" d="${D}" stroke="var(--lane)" stroke-width="${lane}"/>`).join('')}${paths.map((D,p)=>`<path id="t${p}" d="${D}" stroke="var(--p${p})" stroke-width="${lane}"/>`).join('')}</g>
  <circle cx="${fin[0]}" cy="${fin[1]}" r="${Math.max(lane*.62,9)-1}" fill="var(--hole)" stroke="var(--on)" stroke-width="2"/><circle cx="${fin[0]}" cy="${fin[1]}" r="${Math.max(r*1.4,3)}" fill="var(--lane)"/>
  <path id="holes" d="${holes.map(h=>`M${(h[0]-r).toFixed(2)} ${h[1].toFixed(2)}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`).join('')}" fill="var(--hole)"/>
  ${T}${ps.map(p=>peg(p,0)+peg(p,1)).join('')}${pacerOn()?PZT:''}</svg>`);
  // distance along each lane for every hole, with the turns measured from the drawn path
  const lenAt=ps.map(p=>{
    const total=$('l'+p).getTotalLength(),tail=Math.hypot(drop,shift(p,3)),raw=[0,1,2].map(c=>{const {w,dep,R}=turn(p,c);return 2*(dep-R)+(w-2*R)+2*R*1.6232});
    const fix=(total-stub-tail-4*span)/(raw[0]+raw[1]+raw[2]);
    return n=>{if(n>=GOAL)return total;if(n<1)return stub-(n<0?2.3:1.3)*g;const c=Math.floor((n-1)/30);return stub+c*span+raw.slice(0,c).reduce((a,b)=>a+b*fix,0)+off((n-1)%30)}});
  G={lenAt,k,pr,W,H};box.geo=n=>ps.map(p=>{const q=$('l'+p).getPointAtLength(lenAt[p](n)),h=holes[p*122+n+1];return Math.hypot(q.x-h[0],q.y-h[1])});
  if(sceneryOn()&&theme().monsterPegs)$('t'+ps[0]).before($('holes'));
  hero(gameNow());move(false,after);
}
function buildT(box,W,H){
  const ps=trackNumbers(),k=ps.length,kind=boardShape(),f=q=>q[0].toFixed(1)+' '+q[1].toFixed(1);way=W>H*(way===null?1.15:way?.92:1.35);
  let tr,d,spots=[],txt=null,pos=null,gg=0,gaps=null,inner=null;
  if(kind==='loop'){
    d=Math.max(4,Math.min(Math.min(W,H)*(k===3?.024:.031),k===3?11:14));const lane=d*1.6,tag=(k-1)*d+lane/2,pad=tag+5,R=Math.max(tag+lane,Math.min(W,H)*.2);
    tr=track(loopP(pad,pad,W-pad,H-pad,R,Math.max(lane*2.8,36)));
    const ix=pad+tag+24,iy=pad+tag+20,iw=W-2*ix,ih=H-2*iy,tx=sceneryOn()&&theme().showsDistance,wall=sceneryOn()&&(theme().place.inSky||[]).length>1,s0=Math.max(0,Math.min(ih*(tx?.6:wall?.56:.7),iw*.3)),cy=H/2-(tx?9:0);
    const hz=sceneryOn()&&groundLine(),foot=hz?Math.min(iy+ih+6,Math.max(cy+s0*.48,hz*H+s0*.12)):cy+s0*.48;
    spots=[{x:W/2,y:foot-s0*.48,s:s0},{x:W/2-iw*.33,y:foot-s0*.31,s:s0*.62},{x:W/2+iw*.33,y:foot-s0*.31,s:s0*.62}];txt={x:W/2,y:(iy+ih-1).toFixed(0)};inner={x0:ix,y0:iy,x1:W-ix,y1:H-iy};if(spreadOnLoop())spots=[];
  }else{
    const fitd=gp=>Math.max(3.2,Math.min(gp*.3/((k-1)+.8),k===3?10:13));d=fitd((H-40)/3.3);
    const lane=d*1.6,tag=(k-1)*d+lane/2,yb=H-tag-19,span=yb-(15+tag),rise=span*.07,gap=(span-4*rise)/3,e=gap/2+tag+5,x0=Math.max(e,3.1*(W-2*e)/32.5+7),row=Math.hypot(W-2*x0,rise),g=row/32.5,stub=2.7*g,turn=Math.PI*gap/2;
    tr=track(hillP(x0,W-x0,yb,rise,gap,stub));
    pos=n=>n>=GOAL?tr.L:n<1?stub-(n<0?2.3:1.3)*g:stub+Math.floor((n-1)/30)*(row+turn)+((n-1)%30)*g+Math.floor(((n-1)%30)/5)*.7*g;gg=g;
    gaps={n:3,size:gap-2*tag,at:(i,f)=>{const a=tr.at(stub+i*(row+turn)+f*row),b=tr.at(stub+(i+1)*(row+turn)+(1-f)*row);return [(a[0]+b[0])/2,(a[1]+b[1])/2]}};
  }
  const lane=d*1.6,tag=(k-1)*d+lane/2,g=gg||tr.L/140.9,lead=3.2*g,tail=2.6*g;pos=pos||(n=>n>=1?lead+(n-1)*g+Math.floor((n-1)/5)*.7*g:lead-(n<0?2.3:1.3)*g);
  const o=p=>(p*2-(k-1))*d,offAt=(p,x)=>o(p)*Math.max(0,Math.min(1,(tr.L-x)/(tail*.85)));
  const N=Math.ceil(tr.L/3),lanes=ps.map(p=>{const pts=[],cum=[0];for(let i=0;i<=N;i++){const x=tr.L*i/N;pts.push(tr.at(x,offAt(p,x)));if(i)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]))}return {D:'M'+pts.map(f).join('L'),cum}});
  const holes=ps.flatMap(p=>Array.from({length:122},(_,j)=>tr.at(pos(j-1),o(p)))),r=Math.min(g*.3,lane*.27),pr=Math.max(7.5,Math.min(lane*.64,15)),fin=tr.at(tr.L);
  const lab=(x,ex)=>{const a=tr.at(x,tag+ex),b=tr.at(x,-tag-ex),c0=tr.at(x),da=Math.hypot(a[0]-W/2,a[1]-H/2),db=Math.hypot(b[0]-W/2,b[1]-H/2),q=kind==='loop'?(da<db?a:b):(a[1]>b[1]?a:b),nx=q[0]-c0[0],ny=q[1]-c0[1];return {q,anc:Math.abs(nx)>Math.abs(ny)*1.2?(nx>0?'start':'end'):'middle'}};
  const word=(x,t,sz)=>{let l=lab(x,10);if(l.anc!=='middle')l=lab(x,5);return `<text x="${l.q[0].toFixed(1)}" y="${(l.q[1]+4.5).toFixed(1)}" text-anchor="${l.anc}"${sz?` style="font-size:${sz}px"`:''}>${t}</text>`};
  let T='';for(let n=10;n<=120;n+=10)T+=word(pos(n),n,g<7||kind==='hill'&&k===3?11:0);
  const mark=(n,t)=>{const x=pos(n)-g*(kind==='hill'?.62:.85),u=tr.at(x,tag+3),w=tr.at(x,-tag-3);
    return `<path d="M${f(u)}L${f(w)}" stroke="var(--bg)" stroke-width="6"/><path d="M${f(u)}L${f(w)}" stroke="var(--on)" stroke-width="3.4"/><path d="M${f(tr.at(x,tag))}L${f(tr.at(x,-tag))}" stroke="var(--cut)" stroke-width="3.4"/>`+(g<6.5?'':word(pos(n)+g*(lab(pos(n)+g*1.4,5).anc==='middle'?3.9:1.4),t,11))};
  T+=mark(61,'double skunk')+mark(91,'skunk');
  T+=endMark(fin,tr.at(pos(120)+g*.75,tag),tr.at(pos(120)+g*.75,-tag));
  const peg=(p,i)=>sceneryOn()&&theme().monsterPegs&&!(p===2&&pacerOn())?`<g id="g${p}${i}"><rect x="${-pr+1.5}" y="${-pr+2.5}" width="${pr*2}" height="${pr*2}" rx="3" fill="#0006"/>${chomper(p,pr)}<text id="x${p}${i}" style="display:none"></text></g>`:p===2&&pacerOn()?`<g id="g${p}${i}"><circle cx="1.5" cy="2.5" r="${pr+2.5}" fill="#0006"/>${pToken(pr+1)}<text id="x${p}${i}"></text></g>`:`<g id="g${p}${i}"><circle cx="1.5" cy="2.5" r="${pr+1.5}" fill="#0006"/>${SHAPE(p,pr,`fill="var(--p${p})" stroke="var(--s${p})" stroke-width="2.5"`)}${shapesOn()?'':`<circle r="${pr+1.6}" fill="none" stroke="#12161c" stroke-width="1"/>`}<text id="x${p}${i}" y="${pr*(shapesOn()&&p===2?.62:.4)}" text-anchor="middle" style="font-size:${pr*1.2}px;font-weight:700;fill:var(--t${p})"></text></g>`;
  $('svg')?.remove();box.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 ${W} ${H}" role="img" id="svg">${scenery(W,H,spots,txt,gaps,inner)}
  <g fill="none" stroke-linejoin="round" stroke-linecap="round">${lanes.map((l,p)=>`<path d="${l.D}" stroke="var(--edge)" stroke-width="${lane+2.5}"/><path id="l${p}" d="${l.D}" stroke="var(--lane)" stroke-width="${lane}"/>`).join('')}${lanes.map((l,p)=>`<path id="t${p}" d="${l.D}" stroke="var(--p${p})" stroke-width="${lane}"/>`).join('')}</g>
  <circle cx="${fin[0]}" cy="${fin[1]}" r="${Math.max(lane*.62,9)-1}" fill="var(--hole)" stroke="var(--on)" stroke-width="2"/><circle cx="${fin[0]}" cy="${fin[1]}" r="${Math.max(r*1.4,3)}" fill="var(--lane)"/>
  <path id="holes" d="${holes.map(h=>`M${(h[0]-r).toFixed(2)} ${h[1].toFixed(2)}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`).join('')}" fill="var(--hole)"/>
  ${T}${ps.map(p=>peg(p,0)+peg(p,1)).join('')}${pacerOn()?PZT:''}</svg>`);
  const lenAt=lanes.map(l=>n=>{if(n>=GOAL)return l.cum[N];const x=pos(n)/tr.L*N,i=Math.floor(x);return l.cum[i]+(l.cum[Math.min(N,i+1)]-l.cum[i])*(x-i)});
  G={lenAt,k,pr,W,H,inner};box.geo=n=>ps.map(p=>{const q=$('l'+p).getPointAtLength(lenAt[p](n)),h=holes[p*122+n+1];return Math.hypot(q.x-h[0],q.y-h[1])});
  if(sceneryOn()&&theme().monsterPegs)$('t'+ps[0]).before($('holes'));
  hero(gameNow());move(false,after);
}
function paint(v){
  for(const p of v.pegs.keys()){
    const line=$('l'+p),lead=v.k[p]%2;
    $('t'+p).setAttribute('stroke-dasharray',Math.max(...shown[p])+' 99999');
    for(const i of [0,1]){const q=line.getPointAtLength(shown[p][i]);$('g'+p+i).setAttribute('transform',`translate(${q.x} ${q.y}) scale(${(i===lead?1:.5)*(lift[p+''+i]||1)})`);$('g'+p+i).classList.toggle('bk',i!==lead);$('x'+p+i).textContent=i===lead&&!(p===2&&pacerOn())?pegLetter(p):''}
    const a=$('g'+p+lead),b=$('g'+p+(1-lead));if(b.compareDocumentPosition(a)&2)b.after(a);
  }
  // the pacer's score rides beside its token, on the side away from the players' lanes
  const tg=$('pzT');if(tg&&pacerOn()&&v.pegs[2]){const ln=$('l2'),L=ln.getTotalLength(),x=shown[2][v.k[2]%2],q=ln.getPointAtLength(x),a=ln.getPointAtLength(Math.max(0,x-3)),b=ln.getPointAtLength(Math.min(L,x+3)),l=Math.hypot(b.x-a.x,b.y-a.y)||1,nx=-(b.y-a.y)/l,ny=(b.x-a.x)/l;
    const o=$('l1').getPointAtLength(x/L*$('l1').getTotalLength()),t=String(v.pace),w=11+t.length*7.4,D=G.pr+13,sg=(q.x+nx*D-o.x)**2+(q.y+ny*D-o.y)**2>=(q.x-nx*D-o.x)**2+(q.y-ny*D-o.y)**2?1:-1;
    const cx=Math.max(w/2+2,Math.min(G.W-w/2-2,q.x+sg*nx*(D+(Math.abs(nx)>.5?w/2-9:0)))),cy=Math.max(11,Math.min(G.H-11,q.y+sg*ny*D));
    tg.setAttribute('transform',`translate(${cx.toFixed(1)} ${cy.toFixed(1)})`);tg.firstChild.setAttribute('x',-w/2);tg.firstChild.setAttribute('width',w);tg.lastChild.textContent=t;tg.setAttribute('aria-label',`${pacerName()} on ${t}`)}
}
function move(anim,then){
  cancelAnimationFrame(raf);after=then;if(!G)return;
  if(G.k!==trackNumbers().length){way=null;return build()}
  const end=()=>{after=null;then?.()};
  lift={};const v=gameNow(),to=v.pegs.map((q,p)=>q.map(G.lenAt[p]));
  $('svg').setAttribute('aria-label',sideNumbers().map(p=>`${sideName(p)} at ${v.score[p]}`).join(', ')+', first to 121');
  if(!anim||shown.length!==to.length||matchMedia('(prefers-reduced-motion:reduce)').matches){shown=to;paint(v);end();return}
  // a peg that scores runs up to the old front peg, then hops one hole at a time; anything else (undo) just slides
  const tracks=to.map((q,p)=>q.map((x,i)=>{const at=shown[p][i],n=v.pegs[p][i],was=v.pegs[p][1-i];if(Math.abs(x-at)<.5)return null;
    if(i!==v.k[p]%2||x<at||n<=was)return {T:Math.min(700,300+Math.abs(x-at)*1.5),f:e=>[at+(x-at)*(e<.5?2*e*e:1-(2-2*e)**2/2),1]};
    const L=G.lenAt[p],from=Math.max(at,L(was)),stops=[from];for(let h=was+1;h<=n;h++)if(L(h)>from+.5)stops.push(L(h));
    const run=from>at+.5?260:0,hop=Math.max(42,Math.min(150,1150/(stops.length-1))),T=run+hop*(stops.length-1);
    return {T,f:e=>{const t=e*T;if(t<run)return [at+(from-at)*t/run,1];const u=(t-run)/hop,j=Math.min(stops.length-2,Math.floor(u)),w=Math.min(1,u-j);return [stops[j]+(stops[j+1]-stops[j])*w,1+.32*Math.sin(Math.PI*w)]}}}));
  let t0;
  const step=t=>{t0??=t;let busy=false;lift={};
    tracks.forEach((q,p)=>q.forEach((k,i)=>{if(!k)return;const e=Math.min(1,(t-t0)/k.T);if(e<1)busy=true;const [x,z]=k.f(e);shown[p][i]=e<1?x:to[p][i];if(e<1&&z!==1)lift[p+''+i]=z}));paint(v);
    if(busy)raf=requestAnimationFrame(step);else end()};
  raf=requestAnimationFrame(step);
}
const hero=v=>{if($('heroT'))$('heroT').textContent=v.won>=0?'Finished':v.out?'Counting out':`${GOAL-Math.max(...v.score)} to the finish line`};
