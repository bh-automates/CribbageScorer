// The colours of the whole page, and the Menu's pickers for colours, themes and boards.
// the background drives text and panels, the shade drives the track: nothing is plain white
function applyLook(){
  const bg=pageBackground(),dark=brightnessOf(bg)<.19,on=dark?'#ffffff':'#12161c',r=document.documentElement.style,th=theme(),lane=themedTrack()?th.lane:greyAt(trackShade()),deep=brightnessOf(lane)<.16,pc=colourSet().colours;
  const per=Object.fromEntries(pc.flatMap((c,i)=>[['p'+i,c],['t'+i,brightnessOf(c)>.4?'#12161c':'#fff'],['s'+i,brightnessOf(c)>.8?'#12161c':'#fff'],['q'+i,dark?(brightnessOf(c)<.2?mixColours(c,'#ffffff',.35):c):(brightnessOf(c)>.3?mixColours(c,'#000000',.42):c)]]));
  const card=dark?(bg===BACKGROUNDS[0].colour?'#20252e':mixColours('#1a1e25',bg,.45)):'#eceef1';
  const t={bg,on,card,ink:dark?'#f3f4f6':'#12161c',line:mixColours(card,dark?'#ffffff':'#000000',dark?.24:.2),go:dark?'#178643':'#13763b',lane,...per,edge:themedTrack()?th.edge:mixColours(lane,deep?'#ffffff':'#000000',deep?.3:.45),cut:brightnessOf(lane)<.3?'#ffffff':'#07090c',hole:themedTrack()?th.hole:brightnessOf(lane)<.055?'#c3cad4':'#07090c'};
  for(const k in t)r.setProperty('--'+k,t[k]);r.colorScheme=dark?'dark':'light';
  pc.forEach((c,i)=>pageBody.classList.toggle('lite'+i,brightnessOf(c)>.6));pageBody.classList.toggle('scene',sceneryOn());
  const cur=S.pal==='own'||S.pal==='theme'?S.pal:Object.hasOwn(COLOUR_SETS,S.pal)?S.pal:'classic';
  $('pal').innerHTML=[...Object.entries(COLOUR_SETS),['theme',themeColourSet()],['own',{name:'Pick your own',colours:ownColours()}]].map(([id,p])=>`<button data-pal="${id}" aria-pressed="${id===cur}"><span>${p.colours.map(c=>`<i style="background:${c}"></i>`).join('')}</span>${p.name}</button>`).join('');
  $('ownBox').hidden=cur!=='own';$('ownBox').innerHTML=cur!=='own'?'':sideNumbers().map(p=>`<div class="ownr"><b>${safeText(S.n===4?'Team '+(p+1):playerName(p))}</b>${OWN_COLOURS.map((w,i)=>`<button data-own="${p},${i}" aria-label="${w.name}" aria-pressed="${ownColours()[p]===w.colour}" style="background:${w.colour}"></button>`).join('')}</div>`).join('');
  $('shp').checked=shapesOn();drawMenuBoard();
  const tb=h=>Object.entries(THEMES).filter(([,t])=>!!t.holiday===h).map(([id,t])=>`<button data-theme="${id}" aria-pressed="${id===themeId()}"><i style="background:linear-gradient(${id==='classic'?'#14171d,#14171d':t.sky.join(',')})"></i>${t.name}</button>`).join('');$('themes').innerHTML=tb(false);$('hols').innerHTML=tb(true);
  $('shapeSeg').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.shape===boardShape()));$('themeS').textContent=`${th.name}, ${boardShape()==='classic'?'classic board':boardShape()}`;
  $('shadeL').hidden=$('shade').hidden=themedTrack();
  const sb=$('sceneB');sb.setAttribute('aria-pressed',sceneryOn());sb.lastChild.textContent=th.sceneryName||'Scenery';sb.firstChild.style.cssText=`background:linear-gradient(${th.sky.join(',')});color:${brightnessOf(th.background)<.19?'#fff':'#12161c'}`;
  $('shade').value=trackShade();$('shadeS').textContent=trackShade()<30?'very dark':trackShade()<45?'dark gray':trackShade()<62?'gray':trackShade()<80?'light gray':'near white';
  const hit=BACKGROUNDS.find(l=>l.colour===bg),tick=h=>brightnessOf(h)<.19?'#fff':'#12161c';
  $('lookS').textContent=sceneryOn()?(th.sceneryName||'Scenery'):hit?hit.name:'Your color';
  $('looks').querySelectorAll('[data-bg]').forEach(b=>b.setAttribute('aria-pressed',!sceneryOn()&&b.dataset.bg===bg));
  const own=$('mine'),i=own.querySelector('i');own.setAttribute('aria-pressed',!hit&&!sceneryOn());i.style.cssText=hit||sceneryOn()?'background:conic-gradient(#e33,#fb3,#3b5,#2ad,#63d,#e33)':`background:${bg};color:${tick(bg)}`;
  $('mix').hidden=sceneryOn()||!!hit&&!mixingColour;$('mixN').textContent=hit?`Starting from ${hit.name}. Slide to change it.`:'Your own color. Slide to change it.';
  if(!slidingNow)sliderColour=slidersFromColour(bg);
  const [h,sa,l]=sliderColour,g=f=>`linear-gradient(90deg,${f.map(q=>colourFromSliders(...q)).join()})`;
  [['mixH',h,g([0,60,120,180,240,300,360].map(x=>[x,Math.max(sa,35),Math.max(l,55)]))],['mixS',sa,g([[h,0,l],[h,50,l],[h,100,l]])],['mixL',l,g([8,54,100].map(x=>[h,sa,x]))]].forEach(([id,x,t])=>{$(id).value=x;$(id).style.setProperty('--g',t)});
}
