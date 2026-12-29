// What each tap does on the card table.
$('menu').addEventListener('click',e=>{const ab=e.target.closest('[data-area]');if(ab){if(ab.disabled)return;S[S.cards?'cin':'rin']=ab.dataset.area==='in';save();draw();return cgMenu()}
  const fb=e.target.closest('[data-face]');if(fb){S.cnight=fb.dataset.face==='night';save();draw();return cgMenu()}
  const b=e.target.closest('[data-mode],[data-seat],[data-cnt]');if(!b||b.disabled)return;const t=b.dataset,set=(id,v)=>{const c=$(id);if(c.checked!==v){c.checked=v;c.onchange({target:c})}};
  if(t.mode)set('dc',t.mode==='dig');else if(t.seat){if(S.cards)set('dcv',t.seat==='side');else{S.rside=t.seat==='side';save();draw()}}else set('dcs',t.cnt==='self');cgMenu()});
['fx','pc','sk'].forEach(id=>$(id).addEventListener('change',()=>setTimeout(cgMenu,0)));
$('menu').addEventListener('click',e=>{if(e.target.closest('[data-shape],[data-theme]'))setTimeout(cgMenu,0)});
const cgClick=e=>{if(e.target.closest('[data-real]'))return;e.stopPropagation();if(e.target.closest('.sh strong')&&S.log.length)return openCard(null,true);const c=e.target.closest('[data-card]');if(c){const [p,k]=c.dataset.card.split(':');return cgCard(+p,+k,c)}
  const b=e.target.closest('[data-cg]');if(!b||b.disabled)return;const [a,x]=b.dataset.cg.split(':'),g=S.cg;
  if(a==='tools'){cgToolsOpen=!cgToolsOpen;return cardsOn()?cgRender():rtRender()}if(cgToolsOpen){cgToolsOpen=false;if(a!=='undo')cardsOn()?cgRender():rtRender()}
  if(a==='rundo')return $('undo').click();if(a==='rnext')return $('next').click();if(a==='rrules')return $('rulesB').click();if(a==='race')return $('raceB').click();
  if(a==='menu')return menu();if(a==='full')return $('full').click();if(a==='undo')return cgUndo();if(a==='card')return openCard();if(a==='again')return again();
  if(a==='deal'){S.first=+x;S.log=[{s:1},{s:1}];cgDeal();return change()}
  if(!g||gameIsOver())return;
  if(a==='send')cgSend(+x);else if(a==='go')cgGo(+x);else if(a==='cut')cgCut();else if(a==='chk')cgOpen();else if(a==='mug')cgOpen(+x);else if(a==='take')cgTake();else if(a==='next')cgNextHand();
  else if(a==='pad'){cgPadP=+x;cgPadV='';$('cgPadT').textContent=`${playerName(+x)}: your count`;$('cgPadN').textContent='0';const d=$('cgPad');d.style.transform=`rotate(${cgRot[+x]}deg)`;d.showModal()}};
$('tbl').addEventListener('click',cgClick);$('cgMid').addEventListener('click',cgClick);$('cgTools').addEventListener('click',cgClick);
document.addEventListener('click',e=>{if(cgToolsOpen&&!e.target.closest('#cgTools')){cgToolsOpen=false;if(cardsOn())cgRender();else if(tableOn())rtRender()}},true);
// Show: a press brings up the small numbers; held for three seconds the cards turn over and stay until Show is tapped again.
// Passing the phone (side by side), a player's cards turn back down when their move ends; once they have held Show this game, a tap is enough next time.
$('tbl').addEventListener('pointerdown',e=>{const h=e.target.closest('[data-hold]');if(!h||h.disabled)return;e.preventDefault();const p=+h.dataset.hold;clearTimeout(cgDown?.T);
  if(cgLatch[p]){cgLatch[p]=0;return cgRender()}
  cgHint={[p]:1};$('seat'+p).classList.add('nums');
  const bz=ms=>{try{navigator.vibrate?.(ms)}catch(e){}},need=S.cg&&S.cg.ph==='crib'?1:3,step=k=>setTimeout(()=>{if(k<need){bz(20);cgDown.T=step(k+1)}else{bz(60);cgLatch[p]=1;cgHint={};cgDown=null;cgRender()}},1000);cgDown={p,T:step(1)}});
const cgRelease=()=>{if(!cgDown&&!Object.keys(cgHint).length)return;clearTimeout(cgDown?.T);cgDown=null;cgHint={};document.querySelectorAll('.seat.nums').forEach(e=>e.classList.remove('nums'))};
addEventListener('pointerup',cgRelease);addEventListener('pointercancel',cgRelease);$('tbl').addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('resize',()=>{if(cardsOn())cgRender();else if(tableOn())rtRender()});document.addEventListener('fullscreenchange',()=>{if(cardsOn())cgRender();else if(tableOn())rtRender()});
$('cgPad').addEventListener('click',e=>{e.stopPropagation();if(e.target===$('cgPad'))return $('cgPad').close();const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;
  if(k==='ok'){$('cgPad').close();const g=S.cg;if(!g||g.ph!=='count')return;cgSnap();g.chk={x:+cgPadV||0};g.msg=`${shortName(whoCounts())} says ${g.chk.x}.`;if(S.cmug===false){cgU.pop();return cgOpen()}save();return cgRender()}
  cgPadV=k==='b'?cgPadV.slice(0,-1):(cgPadV+k).slice(0,2);if(+cgPadV>29)cgPadV='29';$('cgPadN').textContent=cgPadV||'0'});
