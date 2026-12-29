// What each tap, key and switch does on the main screen, the pad and the Menu.
$('cadd').onclick=()=>{const n=handPoints(five,mode==='crib').reduce((a,x)=>a+x[0],0);$('more').close();add(who,n,mode==='crib'?'crib':'hands')};
document.addEventListener('keydown',e=>{if(!$('more').open||padFace()!=='keys'||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key==='Enter'?(typed&&!e.target.closest('#faces,[data-x]')?'ok':''):e.key==='Backspace'?'back':/^[0-9]$/.test(e.key)?e.key:'';if(k){e.preventDefault();press(k)}});
document.addEventListener('click',e=>{
  if(e.target.tagName==='DIALOG'){e.target.close();return}
  const rw=e.target.closest('.hb [data-row]');if(rw){const d=$('hd'+rw.dataset.row),o=d.hidden;d.hidden=!o;d.parentNode.querySelector(`.hn[data-row="${rw.dataset.row}"]`).setAttribute('aria-expanded',o);return}
  const b=e.target.closest('button');if(!b)return;const t=b.dataset;
  if('x' in t)b.closest('dialog').close();
  else if(t.c){seats(+t.c);peek();$('pc').disabled=S.n!==2;$('dc').disabled=S.n===4;cgMenu()}
  else if(t.deal){S.first=+t.deal;S.log.push({s:1});change()}
  else if(t.who){if(e.target.closest('.sc')&&S.log.length)openCard(null,true);else menu(+t.who)}
  else if(b.id==='sceneB'){S.scene=true;save();look();drawBoard()}
  else if(t.bg){const was=sceneryOn();S.bg=t.bg;S.scene=false;save();look();if(was)drawBoard()}
  else if(t.pal){if(t.pal==='own'&&S.pal!=='own')S.own=[...colourSet().colours].map((c,i)=>OWN_COLOURS.some(w=>w.colour===c)?c:OWN_COLOURS[[0,5,2][i]].colour);S.pal=t.pal;delete S.shapes;save();look();draw();drawBoard()}
  else if(t.own){const [p,i]=t.own.split(',').map(Number),o=[...ownColours()],c=OWN_COLOURS[i].colour,j=o.indexOf(c);if(j>=0&&j!==p)o[j]=o[p];o[p]=c;S.own=o;save();look();draw();drawBoard()}
  else if(t.theme){S.theme=t.theme;S.shape=THEMES[t.theme].shape;S.scene=t.theme!=='classic';save();look();draw();drawBoard()}
  else if(t.shape){S.shape=t.shape;save();look();drawBoard()}
  else if('more' in t){if(!locked(+t.p,()=>more(+t.p)))more(+t.p)}
  else if(t.g)openCard(S.games[+t.g]);
  else if(t.f){S.pad=t.f;save();sheet()}
  else if(t.slot)pick(+t.slot);else if(t.r)rank(+t.r);else if(t.u)suit(+t.u);else if(t.h){mode=t.h;sheet()}
  else if(t.d)press(t.d);
  else if(t.n){if(t.p&&locked(+t.p,()=>add(+t.p,+t.n,'',b)))return;if(t.p)who=+t.p;$('more').close();add(who,+t.n,'',b)}
});
$('names').addEventListener('input',e=>{S.names[+e.target.dataset.name]=e.target.value;save();draw();movePegs(false,afterMove)});
// taking something back needs two taps: the first asks, the second (on either button) does it
$('undo').onclick=()=>{if($('undo').classList.contains('arm'))return undo();const l=S.log[S.log.length-1];if(!l)return;hideNudge();$('undo').classList.add('arm');
  $('nudgeT').textContent=l.h?'Go back to the last hand?':l.o?(l.o===1?'Stop counting out?':'Go back to counting?'):l.s?'Go back one step?':`Take back ${shortName(l.p)} +${l.n}?`;$('nudgeB').textContent='Yes, undo';$('nudge').hidden=false;fit();nudgeT=setTimeout(hideNudge,5000)};$('winU').onclick=undo;$('keep').onclick=()=>{$('win').close();const dig=cardsOn()&&S.cg;if(dig)cgSnap();S.log.push({o:1});if(dig){const pd=S.cg.pend||[];delete S.cg.pend;pd.forEach(([p,n,k])=>add(p,n,k))}change()};$('again').onclick=again;$('open').onclick=()=>menu();
$('next').onclick=()=>{const v=gameNow();if(v.won>=0)return again();const next=guideOn()&&v.step<v.end?{s:1}:v.out===1?{o:2}:{h:1},miss=missedCount(v);if(next.h&&pacerOn())next.z=Math.min(9+Math.floor(Math.random()*6),GOAL-v.pace);S.log.push(next);change();
  if(next.z){const w=gameNow(),rel=sideNumbers().map(p=>{const d=w.pace-w.score[p];return d?`${Math.abs(d)} ${d>0?'ahead of':'behind'} ${shortName(p)}`:`level with ${shortName(p)}`}).join(', ');if(w.won<0)showBanner(2,`${pacerName()} moves ${next.z}`,`Now on ${w.pace}: ${rel}`)}
  if(miss){$('nudgeT').textContent=miss;$('nudge').hidden=false;fit();nudgeT=setTimeout(hideNudge,7000)}
  if(next.h){const z=winningStreak(),c=comeback();if(z)flashWords(z.p,`${shortName(z.p)}: ${z.c} hands in a row!`);if(c)showBanner(c.p,`${shortName(c.p)} is closing in`,`${c.was} behind two hands ago, ${c.now} behind now`);warnOfSkunk()}};
$('nudgeB').onclick=e=>{e.stopPropagation();if(nudgeDo){const f=nudgeDo;hideNudge();f()}else undo()};
$('raceB').onclick=()=>showRaceView($('race').hidden);
$('board').addEventListener('click',e=>{if(!e.target.closest('button'))showRaceView($('race').hidden)});
$('fx').onchange=e=>{S.fx=e.target.checked;save()};
$('pc').onchange=e=>{S.pacer=e.target.checked;save();draw();drawBoard()};
$('dc').onchange=e=>{S.cards=e.target.checked;if(S.cards){S.cself=true;$('dcs').checked=true}else S.cg=null;cgU=[];cgMenu();save();look();draw();drawBoard()};
$('dcs').onchange=e=>{S.cself=e.target.checked;if(S.cg)delete S.cg.chk;cgMenu();save();draw()};
$('dcv').onchange=e=>{S.cside=e.target.checked;save();draw()};$('dcm').onchange=e=>{S.cmug=e.target.checked;save();draw()};
let skM=0;$('sk').onchange=e=>{S.skunk=e.target.checked;save();if(!S.skunk)hideSkunk();const h=$('skHi');clearTimeout(skM);h.innerHTML=skunkPicture(S.skunk?'open':'sorry',true,0);h.hidden=false;h.classList.remove('go');void h.offsetWidth;h.classList.add('go');skM=setTimeout(()=>{h.hidden=true},2400)};
$('shp').onchange=e=>{S.shapes=e.target.checked;save();look();draw();drawBoard()};
const rules=()=>{const v=gameNow(),i=v.step<5?v.step:v.step===v.end?6:5,all=[...document.querySelectorAll('#rules .in>details')];all.forEach((d,j)=>d.open=j===i);$('menu').close();$('rules').showModal();$('rules').scrollTop=0};
$('rulesB').onclick=rules;$('howto').onclick=rules;$('cardB').onclick=()=>{$('menu').close();openCard()};
$('gd').onchange=e=>{S.guide=e.target.checked;save();draw()};
const twice=(id,fn)=>$(id).onclick=()=>{if(arm===id){setArm('');fn()}else setArm(id);draw()};
twice('fresh',()=>{S.log=[];$('menu').close();change()});
twice('wipe',()=>{S.games=S.games.filter(g=>(g.n||2)!==S.n);save()});
look();
$('shade').oninput=e=>{S.shade=+e.target.value;save();look()};
$('mine').onclick=()=>{mixing=true;look();$('mix').scrollIntoView({block:'nearest'})};
$('menu').addEventListener('close',()=>{mixing=false;look()});
['mixH','mixS','mixL'].forEach((id,i)=>$(id).oninput=e=>{hsl[i]=+e.target.value;S.bg=colourFromSliders(...hsl);save();sliding=true;look();sliding=false});
// full screen is the same screen without the browser around it; hidden where the browser or app has none
const showFull=()=>{const on=!!document.fullscreenElement;$('full').innerHTML=on?FULL_SCREEN_ICONS.exit:FULL_SCREEN_ICONS.full;$('full').setAttribute('aria-label',on?'Exit full screen':'Full screen');$('full').hidden=!document.fullscreenEnabled};
$('full').onclick=()=>{try{const p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();p?.catch?.(()=>{$('full').hidden=true})}catch(e){$('full').hidden=true}};
document.addEventListener('fullscreenchange',showFull);showFull();
// phone held sideways: the header's buttons join the Next row
const low=matchMedia('(min-aspect-ratio:5/4) and (max-height:520px)');
const place=()=>{const L=low.matches;if(drawnBoard)draw();
  if(L){$('top').append($('status'),$('tools'));$('tools').prepend($('undo'),$('rulesB'))}
  else{$('hd').append($('status'),$('tools'));$('acts').prepend($('undo'));$('undo').after($('rulesB'))}boardIsWide=null};
low.addEventListener('change',place);place();
