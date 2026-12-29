// The sheet that opens when a game ends, or from the Menu: who won, and the scorecard.
// the scorecard: opens when a game ends, from the Menu during one, and for past games
function openScorecard(g,jump){
  const v=gameNow(),now=!g,won=now?v.won:g.w,score=now?v.snap||v.score:null;
  $('winSk').hidden=true;
  if(now&&won>=0){const low=Math.min(...score);if(skunkOn()&&low<91){$('winSk').hidden=false;$('winSk').innerHTML=skunkPicture(low<61?'wink':'sorry',false,low<61?2:1)}
    const rest=sideNumbers().filter(p=>p!==won),a=p=>{const s=skunkKind(score[p]);return s?`, a ${s}`:''};
    const pw=won===2&&pacerOn();
    $('winT').textContent=pw?`${pacerName()} wins!`:S.n===4?`${shortName(won)} team wins!`:`${playerName(won)} wins!`;
    $('winP').textContent=(pw?sideNumbers().map(p=>`${playerName(p)} ${score[p]}${a(p)}`).join('. ')+'. Nobody takes this one':S.n===3?rest.map(p=>`${playerName(p)} ${score[p]}${a(p)}`).join('. '):`121 to ${score[rest[0]]}${a(rest[0])}`)+(v.out===2?'. Counted out: '+sideNumbers().map(p=>`${shortName(p)} ${v.tot[p]}`).join(', ')+'. '+(()=>{const m=Math.max(...v.tot),top=sideNumbers().filter(p=>v.tot[p]===m);return top.length>1?'Level on total':`${shortName(top[0])} had the higher total`})():'')+'. Games won: '+sideNumbers().map(p=>`${shortName(p)}: ${gamesWon(p,v)}`).join(', ')}
  else if(now){$('winT').textContent='Scorecard';$('winP').textContent=S.log.length?`Hand ${v.hand}, so far`:'New game'}
  else if(g.pz){$('winT').textContent='The pacer won';$('winP').textContent=`You finished on ${[].concat(g.s).map(Number).join(' and ')}`}
  else{$('winT').textContent=`${S.n===4?shortName(g.w)+' team':playerName(g.w)} won`;$('winP').textContent=`121 to ${[].concat(g.s).map(Number).join(' and ')}`}
  $('card').innerHTML=now?scorecardMarkup(S.log,S.n,S.first):scorecardMarkup(g.log,g.n,g.first||0);
  $('winB').hidden=!(now&&won>=0);$('keep').hidden=!(now&&won>=0&&won===v.champ&&!v.out&&!(won===2&&pacerOn())&&!(cardsOn()&&S.cg?S.cg.ph==='done'&&!(S.cg.pend||[]).length:guideOn()&&v.step>=v.end));if(!$('win').open)$('win').showModal();$('win').scrollTop=0;if(jump)$('byHand')?.scrollIntoView()}
function openWinSheet(party=true){const v=gameNow();if(v.won<0||document.querySelector('dialog[open]'))return;openScorecard();if(party&&!v.out)confetti(v.won)}
