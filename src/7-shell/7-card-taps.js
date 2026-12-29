// What each tap does on the card table.
let showPress=null,claimDigits='';
$('menu').addEventListener('click',e=>{const ab=e.target.closest('[data-area]');if(ab){if(ab.disabled)return;S[S.cards?'cin':'rin']=ab.dataset.area==='in';save();drawScreen();return drawMenuChoices()}
  const fb=e.target.closest('[data-face]');if(fb){S.cnight=fb.dataset.face==='night';save();drawScreen();return drawMenuChoices()}
  const b=e.target.closest('[data-mode],[data-seat],[data-cnt]');if(!b||b.disabled)return;const t=b.dataset,set=(id,v)=>{const c=$(id);if(c.checked!==v){c.checked=v;c.onchange({target:c})}};
  if(t.mode)set('dc',t.mode==='dig');else if(t.seat){if(S.cards)set('dcv',t.seat==='side');else{S.rside=t.seat==='side';save();drawScreen()}}else set('dcs',t.cnt==='self');drawMenuChoices()});
['fx','pc','sk'].forEach(id=>$(id).addEventListener('change',()=>setTimeout(drawMenuChoices,0)));
$('menu').addEventListener('click',e=>{if(e.target.closest('[data-shape],[data-theme]'))setTimeout(drawMenuChoices,0)});
const tapOnTable=e=>{if(e.target.closest('[data-real]'))return;e.stopPropagation();if(e.target.closest('.sh strong')&&S.log.length)return openScorecard(null,true);const c=e.target.closest('[data-card]');if(c){const [p,k]=c.dataset.card.split(':');return tapCard(+p,+k,c)}
  const b=e.target.closest('[data-cg]');if(!b||b.disabled)return;const [a,x]=b.dataset.cg.split(':'),g=S.cg;
  if(a==='tools'){toolsOpen=!toolsOpen;return cardsOn()?drawCardTable():drawRealCardsTable()}if(toolsOpen){toolsOpen=false;if(a!=='undo')cardsOn()?drawCardTable():drawRealCardsTable()}
  if(a==='rundo')return $('undo').click();if(a==='rnext')return $('next').click();if(a==='rrules')return $('rulesB').click();if(a==='race')return $('raceB').click();
  if(a==='menu')return openMenu();if(a==='full')return $('full').click();if(a==='undo')return undoCardMove();if(a==='card')return openScorecard();if(a==='again')return playAgain();
  if(a==='deal'){S.first=+x;S.log=[{s:1},{s:1}];dealHand();return gameChanged()}
  if(!g||gameIsOver())return;
  if(a==='send')fillCrib(+x);else if(a==='go')sayGo(+x);else if(a==='cut')turnStarter();else if(a==='chk')checkClaim();else if(a==='mug')checkClaim(+x);else if(a==='take')takeCount();else if(a==='next')nextCardHand();
  else if(a==='pad'){claimDigits='';$('cgPadT').textContent=`${playerName(+x)}: your count`;$('cgPadN').textContent='0';const d=$('cgPad');d.style.transform=`rotate(${seatRotation[+x]}deg)`;d.showModal()}};
$('tbl').addEventListener('click',tapOnTable);$('cgMid').addEventListener('click',tapOnTable);$('cgTools').addEventListener('click',tapOnTable);
document.addEventListener('click',e=>{if(toolsOpen&&!e.target.closest('#cgTools')){toolsOpen=false;if(cardsOn())drawCardTable();else if(tableOn())drawRealCardsTable()}},true);
// Show: a press brings up the small numbers; held for three seconds the cards turn over and stay until Show is tapped again.
// Passing the phone (side by side), a player's cards turn back down when their move ends; once they have held Show this game, a tap is enough next time.
$('tbl').addEventListener('pointerdown',e=>{const h=e.target.closest('[data-hold]');if(!h||h.disabled)return;e.preventDefault();const p=+h.dataset.hold;clearTimeout(showPress?.T);
  if(seatShowsCards[p]){seatShowsCards[p]=0;return drawCardTable()}
  seatShowsNumbers={[p]:1};$('seat'+p).classList.add('nums');
  const bz=ms=>{try{navigator.vibrate?.(ms)}catch(e){}},need=S.cg&&S.cg.ph==='crib'?1:3,step=k=>setTimeout(()=>{if(k<need){bz(20);showPress.T=step(k+1)}else{bz(60);seatShowsCards[p]=1;seatShowsNumbers={};showPress=null;drawCardTable()}},1000);showPress={p,T:step(1)}});
const releaseShow=()=>{if(!showPress&&!Object.keys(seatShowsNumbers).length)return;clearTimeout(showPress?.T);showPress=null;seatShowsNumbers={};document.querySelectorAll('.seat.nums').forEach(e=>e.classList.remove('nums'))};
addEventListener('pointerup',releaseShow);addEventListener('pointercancel',releaseShow);$('tbl').addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('resize',()=>{if(cardsOn())drawCardTable();else if(tableOn())drawRealCardsTable()});document.addEventListener('fullscreenchange',()=>{if(cardsOn())drawCardTable();else if(tableOn())drawRealCardsTable()});
$('cgPad').addEventListener('click',e=>{e.stopPropagation();if(e.target===$('cgPad'))return $('cgPad').close();const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;
  if(k==='ok'){$('cgPad').close();const g=S.cg;if(!g||g.ph!=='count')return;rememberForUndo();g.chk={x:+claimDigits||0};g.msg=`${shortName(whoCounts())} says ${g.chk.x}.`;if(S.cmug===false){cardUndoList.pop();return checkClaim()}save();return drawCardTable()}
  claimDigits=k==='b'?claimDigits.slice(0,-1):(claimDigits+k).slice(0,2);if(+claimDigits>29)claimDigits='29';$('cgPadN').textContent=claimDigits||'0'});
