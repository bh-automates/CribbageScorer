// The main screen: each player's panel, the top line, the guide's step, the Menu's lists.
// ---- panels, steps and sheets ----
let frameDrawnFor='';
function drawFrame(){
  pageBody.dataset.n=S.n;pageBody.dataset.k=sideCount();const sk=S.n+S.pal+shapesOn()+ownColours();if(frameDrawnFor===sk)return;frameDrawnFor=sk;
  const three=S.n===3,quick=three?[1,2,3]:[1,2,3,4,5];
  const low=three?4:6;$('grid').innerHTML=Array.from({length:30-low},(_,i)=>`<button data-n="${i+low}">${i+low}</button>`).join('');
  $('pls').innerHTML=sideNumbers().map(p=>`<section class="pl" id="pl${p}"><button class="who" data-who="${p}"><span class="nm" id="h${p}"></span><span class="sub" id="s${p}"></span><span class="sc" id="o${p}"></span></button><div class="keys">${quick.map(n=>`<button data-p="${p}" data-n="${n}">+${n}</button>`).join('')}<button class="pad" data-p="${p}" data-more>${PAD_ICON}${three?4:6}+</button></div></section>`).join('');
  const C=sideColourNames();
  $('names').innerHTML=[...Array(S.n).keys()].map(i=>`<label class="c${sideOf(i)}" for="n${i}">${S.n===4?`${i+1}. ${C[sideOf(i)]} team`:`${S.n===3?i+1+'. ':''}${C[i]} pegs`}<input id="n${i}" data-name="${i}" maxlength="12" autocomplete="off" value="${safeText(S.names[i])}"></label>`).join('');
  $('pick').innerHTML=[...Array(S.n).keys()].map(i=>`<button data-deal="${i}" style="background:var(--p${sideOf(i)});color:var(--t${sideOf(i)})"></button>`).join('');
}
// long names shrink to fit their button rather than being cut off
const fitWords=()=>{for(const b of [$('next'),$('nudgeT'),$('moreT'),$('crib').querySelector('b'),...$('pick').children,...document.querySelectorAll('.nm b:not(.d),.nm b.d span')]){if(!b)continue;b.style.fontSize='';let z=parseFloat(getComputedStyle(b).fontSize);while(b.clientWidth&&z>10&&(b.scrollWidth>b.clientWidth||b.scrollHeight>b.clientHeight+1))b.style.fontSize=(z-=1)+'px'}};
function drawScreen(){showCardTable();
  cancelAnimationFrame(countUpFrame);drawFrame();if(!S.log.length)keptStarter={h:'',c:null};
  const v=gameNow(),last=S.log[S.log.length-1],done=v.won>=0,pick=!S.log.length;
  $('handN').textContent=pick?'New game':v.out===1?'Counting out':'Hand '+v.hand;$('crib').hidden=pick;$('crib').className='c'+sideOf(v.dealer);$('crib').innerHTML=`${CARDS_ICON}<b>${safeText(possessiveName(v.dealer))}<i> crib</i></b>`;
    const hs=done?null:winningStreak();
  for(const p of sideNumbers()){
    const w=gamesWon(p,v),go=v.out?(p===v.champ?'Won at 121':'Counting out'):v.score[p]>=GOAL?'Winner':`${GOAL-v.score[p]} to go`;
    $('h'+p).innerHTML=(S.n===4?[p,p+2]:[p]).map(i=>!pick&&i===v.dealer?`<b class="d">${shapeIcon(p)}<span>${safeText(playerName(i))}</span>${CARDS_ICON}</b>`:`<b>${shapeIcon(p)}${safeText(playerName(i))}</b>`).join('');
    $('o'+p).textContent=v.score[p];$('s'+p).textContent=go+(hs&&hs.p===p?`\n${hs.c} in a row`:w?`\n${w} won`:'');
    const pl=$('pl'+p);pl.classList.toggle('deal',!pick&&p===sideOf(v.dealer));pl.classList.toggle('rest',!!scoringLock(p,v));pl.classList.toggle('now',!done&&!pick&&guideOn()&&!scoringLock(p,v)&&sideNumbers().filter(q=>!scoringLock(q,v)).length===1);
    pl.querySelectorAll('.keys button').forEach(b=>{b.disabled=done;b.setAttribute('aria-label',b.dataset.n?`${sideName(p)} plus ${b.dataset.n}`:`${sideName(p)}, ${S.n===3?4:6} points or more`)});
    pl.querySelector('.who').setAttribute('aria-label',`${sideName(p)}, ${v.score[p]}, ${go}${!pick&&p===sideOf(v.dealer)?', has the crib':''}. Change name`);
  }
  // steps
  const [tt,tp]=done?[v.won===2&&pacerOn()?`${pacerName()} wins`:`${sideName(v.won)} ${S.n===4?'win':'wins'}`,'First to 121. Play again when you’re ready.']:guideOn()||pick?guideWords(v):v.out===1?[`${shortName(v.champ)} won at 121`,'Add the rest of this hand, then tap Final totals.']:standingWords(v);
  const off=!guideOn()&&!pick;pageBody.classList.toggle('off',off);pageBody.classList.toggle('picking',pick);pageBody.classList.toggle('over',done);$('bar').hidden=$('rulesB').hidden=off;
  $('nowL').hidden=off||done;$('nowL').textContent=pick?'Before you start':v.out===1?`Counting out, step ${v.step} of ${v.end}`:`Now, step ${v.step} of ${v.end}`;$('then').hidden=off||done||pick;$('then').textContent=thenWords(v);
  const key=S.games.length+':'+v.hand+':'+v.step;if(stepOnScreen&&key!==stepOnScreen&&!off&&!done){const y=$('say');y.classList.remove('in');void y.offsetWidth;y.classList.add('in')}stepOnScreen=key;
  $('stepT').textContent=tt;$('stepP').textContent=tp;
  $('bar').innerHTML=Array.from({length:v.end},(_,i)=>`<div class="${i+1<v.step?'on':i+1===v.step?'cur':''}"><i></i><span>${stepName(i+1,v.end)}</span></div>`).join('');
  $('pick').hidden=!pick;$('undo').hidden=$('next').hidden=pick;
  $('pick').querySelectorAll('button').forEach((b,i)=>b.textContent=S.n===2&&!low.matches?playerName(i)+' deals':playerName(i));
  if(!pick){$('undoT').textContent=last.h?'Undo hand':last.s||last.o?'Back':`Undo +${last.n+(last.x||0)}`;$('undo').setAttribute('aria-label',last.h?'Undo next hand':last.s||last.o?'Back':`Undo ${shortName(last.p)} +${last.n}`)}
  $('next').textContent=done?'Play again':v.out===1&&!(guideOn()&&v.step<v.end)?'Final totals':guideOn()?nextButtonWords(v):'Next hand';
  showDistanceToGo(v);if($('menu').open)drawMenuBoard();
  fitWords();drawRaceView();if(tableOn()&&!cardsOn())drawRealCardsTable();
  // menu
  document.querySelectorAll('#seg button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.c===S.n));
  $('segN').textContent=arm[0]==='c'?`This starts a new game. Tap ${arm[1]} players again to confirm.`:['Tap a name to change it.','Enter names in order around the table, going left.','Go around the table to the left. Partners sit across from each other.'][S.n-2];
  const pg=finishedGames();
  $('gamesS').textContent=pg.length?sideNumbers().map(p=>`${shortName(p)}: ${gamesWon(p)}`).join(', '):`none yet with ${S.n}`;
  $('games').innerHTML=pg.length?`<div id="gameL">${pg.map((x,i)=>{const l=[].concat(x.s).map(Number);return `<button data-g="${S.games.indexOf(x)}"${x.log?'':' disabled'}><span>${i+1}. ${safeText(sideName(x.w))}${S.n!==3&&skunkKind(l[0])?', '+skunkKind(l[0]):''}</span><small>121 to ${l.join(' and ')}${x.log?' ›':''}</small></button>`}).reverse().join('')}</div>`:'<p>Finished games will be listed here.</p>';
  $('fresh').textContent=arm==='fresh'?'Tap to restart':'Restart game';
  $('wipe').textContent=arm==='wipe'?'Tap to clear':'Clear wins';
  $('fresh').disabled=pick;$('wipe').disabled=!S.games.length;
}
