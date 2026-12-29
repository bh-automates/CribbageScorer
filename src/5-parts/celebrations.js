// Banners, flying points, puffs, the counting-up score, the shake, confetti.
// ---- small celebrations ----
// a banner across the top of the board for a comeback or a change of lead; it never takes a tap
let alertT=0;
const alertMsg=(p,title,sub,ms=3600)=>{const a=$('alert');clearTimeout(alertT);a.className='c'+p;a.style.animationDuration=ms+'ms';a.innerHTML=`${esc(title)}<small>${esc(sub)}</small>`;void a.offsetWidth;a.classList.add('go');alertT=setTimeout(()=>{a.className='';a.textContent=''},ms)};
// big scores: the points fly from the button to the peg, the score counts up and pops, and the board shakes when the peg lands
function fly(from,p,n){
  if(effectsOff()||!drawnBoard)return;const a=(from&&from.offsetParent?from:$('o'+p)).getBoundingClientRect(),sv=$('svg').getBoundingClientRect();let x=sv.left+sv.width/2,y=sv.top+sv.height/2;
  if($('race').hidden){const q=$('l'+p).getPointAtLength(drawnBoard.placeOf[p](gameNow().score[p]));x=sv.left+q.x;y=sv.top+q.y}
  const f=document.createElement('div'),sx=a.left+a.width/2,sy=a.top+a.height/2,dx=x-sx,dy=y-sy;f.className='fly c'+p;f.textContent='+'+n;f.style.cssText=`left:${sx}px;top:${sy}px;font-size:${22+Math.min(n,24)}px`;B.append(f);
  const an=f.animate([{transform:'translate(-50%,-50%) scale(.6)',opacity:.3},{transform:`translate(calc(-50% + ${dx*.5}px),calc(-50% + ${dy*.5-34}px)) scale(1.2)`,opacity:1,offset:.45},{transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.45)`,opacity:.1}],{duration:620+Math.min(n,24)*12,easing:'ease-in-out'});
  an.onfinish=an.oncancel=()=>f.remove()}
const puff=p=>{if(effectsOff()||!sceneryOn()||!drawnBoard||!$('race').hidden)return;const sv=$('svg'),q=$('l'+p).getPointAtLength(drawnBoard.placeOf[p](gameNow().score[p])),ns='http://www.w3.org/2000/svg';
  for(let i=0;i<8;i++){const c=document.createElementNS(ns,'circle'),a=i*Math.PI/4+.3,d=16+i%3*7;c.setAttribute('cx',q.x);c.setAttribute('cy',q.y);c.setAttribute('r',2.2+i%2);c.setAttribute('fill',theme().puff);sv.append(c);
    const an=c.animate([{transform:'translate(0,0)',opacity:1},{transform:`translate(${Math.cos(a)*d}px,${Math.sin(a)*d-6}px)`,opacity:0}],{duration:520,easing:'ease-out'});an.onfinish=an.oncancel=()=>c.remove()}};
let cnt=0;
const countUp=(p,a,b)=>{cancelAnimationFrame(cnt);if(effectsOff()||a===b)return;const el=$('o'+p),t0=performance.now(),T=Math.min(700,220+(b-a)*28);el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');
  const f=t=>{const e=Math.min(1,Math.max(0,(t-t0)/T));el.textContent=Math.round(a+(b-a)*e);if(e<1)cnt=requestAnimationFrame(f)};f(t0)};
const shake=n=>{const c=n>=20?'sh2':n>=12?'sh1':'',sv=$('svg');if(!c||effectsOff()||!sv)return;sv.classList.remove('sh1','sh2');void sv.getBoundingClientRect();sv.classList.add(c);setTimeout(()=>sv.classList.remove(c),700)};
let flashT=0;
const flash=(p,text)=>{const f=$('flash');clearTimeout(flashT);f.className='c'+p;f.textContent=text;void f.offsetWidth;f.classList.add('go');flashT=setTimeout(()=>{f.className='';f.textContent=''},1300)};
function confetti(p){
  if(effectsOff())return;const d=document.createElement('div');d.id='party';d.setAttribute('aria-hidden','true');if(d.showPopover===undefined)return;d.popover='manual';
  const c=[`var(--p${p})`,'#fff',`var(--q${p})`,'#f5b915'];
  d.innerHTML=Array.from({length:54},(_,i)=>`<i style="left:${Math.random()*100}%;background:${c[i%4]};--x:${Math.random()*120-60}px;--r:${Math.random()*900-450}deg;--s:${1.1+Math.random()*.7}s;--d:${Math.random()*.35}s"></i>`).join('');
  document.querySelector('#party')?.remove();B.append(d);try{d.showPopover()}catch(e){}setTimeout(()=>d.remove(),2300)}
