// The colours of the whole page, and the Menu's pickers for colours, themes and boards.
// the background drives text and panels, the shade drives the track: nothing is plain white
function look(){
  const bg=bgOf(),dark=lum(bg)<.19,on=dark?'#ffffff':'#12161c',r=document.documentElement.style,th=theme(),lane=skin()?th.lane:grey(shade()),deep=lum(lane)<.16,pc=pal().c;
  const per=Object.fromEntries(pc.flatMap((c,i)=>[['p'+i,c],['t'+i,lum(c)>.4?'#12161c':'#fff'],['s'+i,lum(c)>.8?'#12161c':'#fff'],['q'+i,dark?(lum(c)<.2?mix(c,'#ffffff',.35):c):(lum(c)>.3?mix(c,'#000000',.42):c)]]));
  const card=dark?(bg===LOOKS[0][1]?'#20252e':mix('#1a1e25',bg,.45)):'#eceef1';
  const t={bg,on,card,ink:dark?'#f3f4f6':'#12161c',line:mix(card,dark?'#ffffff':'#000000',dark?.24:.2),go:dark?'#178643':'#13763b',lane,...per,edge:skin()?th.edge:mix(lane,deep?'#ffffff':'#000000',deep?.3:.45),cut:lum(lane)<.3?'#ffffff':'#07090c',hole:skin()?th.hole:lum(lane)<.055?'#c3cad4':'#07090c'};
  for(const k in t)r.setProperty('--'+k,t[k]);r.colorScheme=dark?'dark':'light';
  pc.forEach((c,i)=>B.classList.toggle('lite'+i,lum(c)>.6));B.classList.toggle('scene',scene());
  const cur=S.pal==='own'||S.pal==='theme'?S.pal:Object.hasOwn(PALS,S.pal)?S.pal:'classic';
  $('pal').innerHTML=[...Object.entries(PALS),['theme',tpal()],['own',{n:'Pick your own',c:own3()}]].map(([id,p])=>`<button data-pal="${id}" aria-pressed="${id===cur}"><span>${p.c.map(c=>`<i style="background:${c}"></i>`).join('')}</span>${p.n}</button>`).join('');
  $('ownBox').hidden=cur!=='own';$('ownBox').innerHTML=cur!=='own'?'':K().map(p=>`<div class="ownr"><b>${esc(S.n===4?'Team '+(p+1):name(p))}</b>${SWATCH.map((w,i)=>`<button data-own="${p},${i}" aria-label="${w[0]}" aria-pressed="${own3()[p]===w[1]}" style="background:${w[1]}"></button>`).join('')}</div>`).join('');
  $('shp').checked=safe();peek();
  const tb=h=>Object.entries(THEMES).filter(([,t])=>!!t.hol===h).map(([id,t])=>`<button data-theme="${id}" aria-pressed="${id===themeId()}"><i style="background:linear-gradient(${id==='classic'?'#14171d,#14171d':t.sky.join(',')})"></i>${t.n}</button>`).join('');$('themes').innerHTML=tb(false);$('hols').innerHTML=tb(true);
  $('shapeSeg').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.shape===shapeOf()));$('themeS').textContent=`${th.n}, ${shapeOf()==='classic'?'classic board':shapeOf()}`;
  $('shadeL').hidden=$('shade').hidden=skin();
  const sb=$('sceneB');sb.setAttribute('aria-pressed',scene());sb.lastChild.textContent=th.sc||'Scenery';sb.firstChild.style.cssText=`background:linear-gradient(${th.sky.join(',')});color:${lum(th.bg)<.19?'#fff':'#12161c'}`;
  $('shade').value=shade();$('shadeS').textContent=shade()<30?'very dark':shade()<45?'dark gray':shade()<62?'gray':shade()<80?'light gray':'near white';
  const hit=LOOKS.find(l=>l[1]===bg),tick=h=>lum(h)<.19?'#fff':'#12161c';
  $('lookS').textContent=scene()?(th.sc||'Scenery'):hit?hit[0]:'Your color';
  $('looks').querySelectorAll('[data-bg]').forEach(b=>b.setAttribute('aria-pressed',!scene()&&b.dataset.bg===bg));
  const own=$('mine'),i=own.querySelector('i');own.setAttribute('aria-pressed',!hit&&!scene());i.style.cssText=hit||scene()?'background:conic-gradient(#e33,#fb3,#3b5,#2ad,#63d,#e33)':`background:${bg};color:${tick(bg)}`;
  $('mix').hidden=scene()||!!hit&&!mixing;$('mixN').textContent=hit?`Starting from ${hit[0]}. Slide to change it.`:'Your own color. Slide to change it.';
  if(!sliding)hsl=toHsl(bg);
  const [h,sa,l]=hsl,g=f=>`linear-gradient(90deg,${f.map(q=>toHex(...q)).join()})`;
  [['mixH',h,g([0,60,120,180,240,300,360].map(x=>[x,Math.max(sa,35),Math.max(l,55)]))],['mixS',sa,g([[h,0,l],[h,50,l],[h,100,l]])],['mixL',l,g([8,54,100].map(x=>[h,sa,x]))]].forEach(([id,x,t])=>{$(id).value=x;$(id).style.setProperty('--g',t)});
}
