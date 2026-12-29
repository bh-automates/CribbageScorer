// The pad for bigger scores: 10 keys, every number, and the hand counter.
const openPad=p=>{if(gameNow().won>=0)return openWinSheet(false);padSide=p;$('more').className='c'+p;typedDigits='';startHandCounter(p);$('moreT').textContent=S.n===4?shortName(p)+' team':playerName(p);drawPad();$('more').showModal();fitWords();$({keys:'keys10',all:'grid',cards:'ranks'}[padFace()]).querySelector('button').focus()};
let padSide=0,typedDigits='';
let fiveCards=[],slotInUse=0,waitingForSuit=false,handOrCrib='hand',keptStarter={h:'',c:null};
const firstEmptySlot=()=>{const i=fiveCards.findIndex(c=>!c);return i<0?-1:i};
const dealKey=()=>S.games.length+':'+gameNow().hand;   // the starter is shared by every hand in a deal, so it is kept until the next one
function startHandCounter(p){const v=gameNow();fiveCards=[null,null,null,null,keptStarter.h===dealKey()?keptStarter.c:null];slotInUse=0;waitingForSuit=false;handOrCrib=guideOn()&&v.step===v.end&&p===sideOf(v.dealer)?'crib':'hand'}
const chooseSlot=i=>{slotInUse=i;waitingForSuit=false;drawPad()};
const enterRank=r=>{if(waitingForSuit){const g=firstEmptySlot();if(g>=0)slotInUse=g}if(slotInUse<0)return;fiveCards[slotInUse]={r,u:-1};waitingForSuit=true;keepStarter();drawPad()};
const enterSuit=u=>{const c=fiveCards[slotInUse];if(!c)return;c.u=u;keepStarter();const g=firstEmptySlot();if(g>=0)slotInUse=g;waitingForSuit=false;drawPad()};
const keepStarter=()=>{if(fiveCards[4])keptStarter={h:dealKey(),c:fiveCards[4]}};
function drawHandCounter(){
  const full=fiveCards.every(Boolean),t=handPoints(fiveCards,handOrCrib==='crib'),sum=t.reduce((a,x)=>a+x[0],0),cur=fiveCards[slotInUse],left=fiveCards.filter(c=>!c).length;
  $('slots').innerHTML=fiveCards.map((c,i)=>`<button data-slot="${i}" class="${[c?'full':'',c&&c.u%2===1?'red':'',i===slotInUse?'cur':'',i===4?'st':''].join(' ')}" aria-label="${i===4?'Starter':'Card '+(i+1)}${c?', '+RANKS[c.r]+(c.u>=0?' of '+SUIT_NAMES[c.u]:''):', empty'}">${c?RANKS[c.r]+(c.u>=0?SUIT_MARKS[c.u]:''):i===4?'Starter':'Card '+(i+1)}</button>`).join('');
  $('ranks').querySelectorAll('button').forEach(b=>{const r=+b.dataset.r,skip=waitingForSuit?-1:slotInUse;b.disabled=fiveCards.filter((c,i)=>c&&c.r===r&&i!==skip).length>3||(waitingForSuit&&!left)});
  $('suits').querySelectorAll('button').forEach(b=>{const u=+b.dataset.u;b.disabled=!cur||fiveCards.some((c,i)=>i!==slotInUse&&c&&c.r===cur.r&&c.u===u);b.className=(u%2?'red':'')+(cur&&cur.u===u?' on':'')});
  $('kind').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.h===handOrCrib));
  const noSuit=full&&fiveCards.some(c=>c.u<0);
  $('why').innerHTML=(t.length?t.map(([n,w])=>`<span>${w} <b>(${n})</b></span>`).join(''):full?'<span>No points in this one.</span>':'')+(!full?`<span>${t.length?'So far. ':''}${left===5?'Tap a card’s number. Add its suit to check for a flush and the matching Jack.':left+' to go'}</span>`:noSuit?'<span>Add suits to check for a flush or matching Jack.</span>':'');
  $('cadd').disabled=!full||!sum;$('cadd').textContent=full?sum?`Add ${sum}`:'Nothing to add':`${5-left} of 5 cards`}
// the number sheet has two faces, a 10-key pad and a list of every number; the last one used is remembered
const drawPad=()=>{const all=padFace()==='all',at=gameNow().score[padSide]||0,n=+typedDigits;
  $('tenkey').hidden=padFace()!=='keys';$('grid').hidden=!all;$('cards').hidden=padFace()!=='cards';$('faces').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===padFace()));if(padFace()==='cards')return drawHandCounter();
  $('typedN').textContent=typedDigits||'0';$('typedT').textContent=typedDigits?n+at>=GOAL&&!gameNow().out?'makes 121, and wins!':`makes ${at+n}`:`added to ${at}`;
  $('keys10').querySelectorAll('button').forEach(b=>{const k=b.dataset.d;b.disabled=k==='back'||k==='ok'?!typedDigits:+(typedDigits+k)<1||+(typedDigits+k)>29})};
const pressPadKey=k=>{const b=$('keys10').querySelector(`[data-d="${k}"]`);if(!b||b.disabled)return;
  if(k==='ok'){const n=+typedDigits;$('more').close();return add(padSide,n)}
  typedDigits=k==='back'?typedDigits.slice(0,-1):typedDigits+k;drawPad()};
