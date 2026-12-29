// What each tap, key and switch does on the main screen, the pad and the Menu.
$('cadd').onclick=()=>{const n=handPoints(fiveCards,handOrCrib==='crib').reduce((a,x)=>a+x[0],0);$('more').close();addPoints(padSide,n,handOrCrib==='crib'?'crib':'hands')};
document.addEventListener('keydown',e=>{if(!$('more').open||padFace()!=='keys'||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key==='Enter'?(typedDigits&&!e.target.closest('#faces,[data-x]')?'ok':''):e.key==='Backspace'?'back':/^[0-9]$/.test(e.key)?e.key:'';if(k){e.preventDefault();pressPadKey(k)}});
document.addEventListener('click',e=>{
  if(e.target.tagName==='DIALOG'){e.target.close();return}
  const rw=e.target.closest('.hb [data-row]');if(rw){const d=$('hd'+rw.dataset.row),o=d.hidden;d.hidden=!o;d.parentNode.querySelector(`.hn[data-row="${rw.dataset.row}"]`).setAttribute('aria-expanded',o);return}
  const b=e.target.closest('button');if(!b)return;const t=b.dataset;
  if('x' in t)b.closest('dialog').close();
  else if(t.c){changePlayers(+t.c);drawMenuBoard();$('pc').disabled=S.n!==2;$('dc').disabled=S.n===4;drawMenuChoices()}
  else if(t.deal){S.first=+t.deal;S.log.push({s:1});gameChanged()}
  else if(t.who){if(e.target.closest('.sc')&&S.log.length)openScorecard(null,true);else openMenu(+t.who)}
  else if(b.id==='sceneB'){S.scene=true;save();applyLook();drawBoard()}
  else if(t.bg){const was=sceneryOn();S.bg=t.bg;S.scene=false;save();applyLook();if(was)drawBoard()}
  else if(t.pal){if(t.pal==='own'&&S.pal!=='own')S.own=[...colourSet().colours].map((c,i)=>OWN_COLOURS.some(w=>w.colour===c)?c:OWN_COLOURS[[0,5,2][i]].colour);S.pal=t.pal;delete S.shapes;save();applyLook();drawScreen();drawBoard()}
  else if(t.own){const [p,i]=t.own.split(',').map(Number),o=[...ownColours()],c=OWN_COLOURS[i].colour,j=o.indexOf(c);if(j>=0&&j!==p)o[j]=o[p];o[p]=c;S.own=o;save();applyLook();drawScreen();drawBoard()}
  else if(t.theme){S.theme=t.theme;S.shape=THEMES[t.theme].shape;S.scene=t.theme!=='classic';save();applyLook();drawScreen();drawBoard()}
  else if(t.shape){S.shape=t.shape;save();applyLook();drawBoard()}
  else if('more' in t){if(!askIfLocked(+t.p,()=>openPad(+t.p)))openPad(+t.p)}
  else if(t.g)openScorecard(S.games[+t.g]);
  else if(t.f){S.pad=t.f;save();drawPad()}
  else if(t.slot)chooseSlot(+t.slot);else if(t.r)enterRank(+t.r);else if(t.u)enterSuit(+t.u);else if(t.h){handOrCrib=t.h;drawPad()}
  else if(t.d)pressPadKey(t.d);
  else if(t.n){if(t.p&&askIfLocked(+t.p,()=>addPoints(+t.p,+t.n,'',b)))return;if(t.p)padSide=+t.p;$('more').close();addPoints(padSide,+t.n,'',b)}
});
$('names').addEventListener('input',e=>{S.names[+e.target.dataset.name]=e.target.value;save();drawScreen();movePegs(false,afterMove)});
// taking something back needs two taps: the first asks, the second (on either button) does it
$('undo').onclick=()=>{if($('undo').classList.contains('arm'))return takeBackLastTap();const l=S.log[S.log.length-1];if(!l)return;hideMessage();$('undo').classList.add('arm');
  $('nudgeT').textContent=l.h?'Go back to the last hand?':l.o?(l.o===1?'Stop counting out?':'Go back to counting?'):l.s?'Go back one step?':`Take back ${shortName(l.p)} +${l.n}?`;$('nudgeB').textContent='Yes, undo';$('nudge').hidden=false;fitWords();messageTimer=setTimeout(hideMessage,5000)};$('winU').onclick=takeBackLastTap;$('keep').onclick=()=>{$('win').close();const dig=cardsOn()&&S.cg;if(dig)rememberForUndo();S.log.push({o:1});if(dig){const pd=S.cg.pend||[];delete S.cg.pend;pd.forEach(([p,n,k])=>addPoints(p,n,k))}gameChanged()};$('again').onclick=playAgain;$('open').onclick=()=>openMenu();
$('next').onclick=()=>{const v=gameNow();if(v.won>=0)return playAgain();const next=guideOn()&&v.step<v.end?{s:1}:v.out===1?{o:2}:{h:1},miss=missedCount(v);if(next.h&&pacerOn())next.z=Math.min(9+Math.floor(Math.random()*6),GOAL-v.pace);S.log.push(next);gameChanged();
  if(next.z){const w=gameNow(),rel=sideNumbers().map(p=>{const d=w.pace-w.score[p];return d?`${Math.abs(d)} ${d>0?'ahead of':'behind'} ${shortName(p)}`:`level with ${shortName(p)}`}).join(', ');if(w.won<0)showBanner(2,`${pacerName()} moves ${next.z}`,`Now on ${w.pace}: ${rel}`)}
  if(miss){$('nudgeT').textContent=miss;$('nudge').hidden=false;fitWords();messageTimer=setTimeout(hideMessage,7000)}
  if(next.h){const z=winningStreak(),c=comeback();if(z)flashWords(z.p,`${shortName(z.p)}: ${z.c} hands in a row!`);if(c)showBanner(c.p,`${shortName(c.p)} is closing in`,`${c.was} behind two hands ago, ${c.now} behind now`);warnOfSkunk()}};
$('nudgeB').onclick=e=>{e.stopPropagation();if(messageAction){const f=messageAction;hideMessage();f()}else takeBackLastTap()};
$('raceB').onclick=()=>showRaceView($('race').hidden);
$('board').addEventListener('click',e=>{if(!e.target.closest('button'))showRaceView($('race').hidden)});
$('fx').onchange=e=>{S.fx=e.target.checked;save()};
$('pc').onchange=e=>{S.pacer=e.target.checked;save();drawScreen();drawBoard()};
$('dc').onchange=e=>{S.cards=e.target.checked;if(S.cards){S.cself=true;$('dcs').checked=true}else S.cg=null;cardUndoList=[];drawMenuChoices();save();applyLook();drawScreen();drawBoard()};
$('dcs').onchange=e=>{S.cself=e.target.checked;if(S.cg)delete S.cg.chk;drawMenuChoices();save();drawScreen()};
$('dcv').onchange=e=>{S.cside=e.target.checked;save();drawScreen()};$('dcm').onchange=e=>{S.cmug=e.target.checked;save();drawScreen()};
let skunkHelloTimer=0;$('sk').onchange=e=>{S.skunk=e.target.checked;save();if(!S.skunk)hideSkunk();const h=$('skHi');clearTimeout(skunkHelloTimer);h.innerHTML=skunkPicture(S.skunk?'open':'sorry',true,0);h.hidden=false;h.classList.remove('go');void h.offsetWidth;h.classList.add('go');skunkHelloTimer=setTimeout(()=>{h.hidden=true},2400)};
$('shp').onchange=e=>{S.shapes=e.target.checked;save();applyLook();drawScreen();drawBoard()};
const openRules=()=>{const v=gameNow(),i=v.step<5?v.step:v.step===v.end?6:5,all=[...document.querySelectorAll('#rules .in>details')];all.forEach((d,j)=>d.open=j===i);$('menu').close();$('rules').showModal();$('rules').scrollTop=0};
$('rulesB').onclick=openRules;$('howto').onclick=openRules;$('cardB').onclick=()=>{$('menu').close();openScorecard()};
$('gd').onchange=e=>{S.guide=e.target.checked;save();drawScreen()};
const needsTwoTaps=(id,fn)=>$(id).onclick=()=>{if(armedButton===id){armButton('');fn()}else armButton(id);drawScreen()};
needsTwoTaps('fresh',()=>{S.log=[];$('menu').close();gameChanged()});
needsTwoTaps('wipe',()=>{S.games=S.games.filter(g=>(g.n||2)!==S.n);save()});
applyLook();
$('shade').oninput=e=>{S.shade=+e.target.value;save();applyLook()};
$('mine').onclick=()=>{mixingColour=true;applyLook();$('mix').scrollIntoView({block:'nearest'})};
$('menu').addEventListener('close',()=>{mixingColour=false;applyLook()});
['mixH','mixS','mixL'].forEach((id,i)=>$(id).oninput=e=>{sliderColour[i]=+e.target.value;S.bg=colourFromSliders(...sliderColour);save();slidingNow=true;applyLook();slidingNow=false});
// full screen is the same screen without the browser around it; hidden where the browser or app has none
const drawFullScreenButton=()=>{const on=!!document.fullscreenElement;$('full').innerHTML=on?FULL_SCREEN_ICONS.exit:FULL_SCREEN_ICONS.full;$('full').setAttribute('aria-label',on?'Exit full screen':'Full screen');$('full').hidden=!document.fullscreenEnabled};
$('full').onclick=()=>{try{const p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();p?.catch?.(()=>{$('full').hidden=true})}catch(e){$('full').hidden=true}};
document.addEventListener('fullscreenchange',drawFullScreenButton);drawFullScreenButton();
// phone held sideways: the header's buttons join the Next row
const heldSideways=matchMedia('(min-aspect-ratio:5/4) and (max-height:520px)');
const placeHeaderButtons=()=>{const L=heldSideways.matches;if(drawnBoard)drawScreen();
  if(L){$('top').append($('status'),$('tools'));$('tools').prepend($('undo'),$('rulesB'))}
  else{$('hd').append($('status'),$('tools'));$('acts').prepend($('undo'));$('undo').after($('rulesB'))}boardIsWide=null};
heldSideways.addEventListener('change',placeHeaderButtons);placeHeaderButtons();
