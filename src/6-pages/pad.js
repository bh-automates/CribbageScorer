// The pad for bigger scores: 10 keys, every number, and the hand counter.
const more=p=>{if(gameNow().won>=0)return finish(false);who=p;$('more').className='c'+p;typed='';deal5(p);$('moreT').textContent=S.n===4?shortName(p)+' team':playerName(p);sheet();$('more').showModal();fit();$({keys:'keys10',all:'grid',cards:'ranks'}[padFace()]).querySelector('button').focus()};
let who=0,typed='';
let five=[],at5=0,wait=false,mode='hand',starter={h:'',c:null};
const gap5=()=>{const i=five.findIndex(c=>!c);return i<0?-1:i};
const tagH=()=>S.games.length+':'+gameNow().hand;   // the starter is shared by every hand in a deal, so it is kept until the next one
function deal5(p){const v=gameNow();five=[null,null,null,null,starter.h===tagH()?starter.c:null];at5=0;wait=false;mode=guideOn()&&v.step===v.end&&p===sideOf(v.dealer)?'crib':'hand'}
const pick=i=>{at5=i;wait=false;sheet()};
const rank=r=>{if(wait){const g=gap5();if(g>=0)at5=g}if(at5<0)return;five[at5]={r,u:-1};wait=true;keepSt();sheet()};
const suit=u=>{const c=five[at5];if(!c)return;c.u=u;keepSt();const g=gap5();if(g>=0)at5=g;wait=false;sheet()};
const keepSt=()=>{if(five[4])starter={h:tagH(),c:five[4]}};
function hand(){
  const full=five.every(Boolean),t=handPoints(five,mode==='crib'),sum=t.reduce((a,x)=>a+x[0],0),cur=five[at5],left=five.filter(c=>!c).length;
  $('slots').innerHTML=five.map((c,i)=>`<button data-slot="${i}" class="${[c?'full':'',c&&c.u%2===1?'red':'',i===at5?'cur':'',i===4?'st':''].join(' ')}" aria-label="${i===4?'Starter':'Card '+(i+1)}${c?', '+RANKS[c.r]+(c.u>=0?' of '+SUIT_NAMES[c.u]:''):', empty'}">${c?RANKS[c.r]+(c.u>=0?SUIT_MARKS[c.u]:''):i===4?'Starter':'Card '+(i+1)}</button>`).join('');
  $('ranks').querySelectorAll('button').forEach(b=>{const r=+b.dataset.r,skip=wait?-1:at5;b.disabled=five.filter((c,i)=>c&&c.r===r&&i!==skip).length>3||(wait&&!left)});
  $('suits').querySelectorAll('button').forEach(b=>{const u=+b.dataset.u;b.disabled=!cur||five.some((c,i)=>i!==at5&&c&&c.r===cur.r&&c.u===u);b.className=(u%2?'red':'')+(cur&&cur.u===u?' on':'')});
  $('kind').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.h===mode));
  const noSuit=full&&five.some(c=>c.u<0);
  $('why').innerHTML=(t.length?t.map(([n,w])=>`<span>${w} <b>(${n})</b></span>`).join(''):full?'<span>No points in this one.</span>':'')+(!full?`<span>${t.length?'So far. ':''}${left===5?'Tap a card’s number. Add its suit to check for a flush and the matching Jack.':left+' to go'}</span>`:noSuit?'<span>Add suits to check for a flush or matching Jack.</span>':'');
  $('cadd').disabled=!full||!sum;$('cadd').textContent=full?sum?`Add ${sum}`:'Nothing to add':`${5-left} of 5 cards`}
// the number sheet has two faces, a 10-key pad and a list of every number; the last one used is remembered
const sheet=()=>{const all=padFace()==='all',at=gameNow().score[who]||0,n=+typed;
  $('tenkey').hidden=padFace()!=='keys';$('grid').hidden=!all;$('cards').hidden=padFace()!=='cards';$('faces').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===padFace()));if(padFace()==='cards')return hand();
  $('typedN').textContent=typed||'0';$('typedT').textContent=typed?n+at>=GOAL&&!gameNow().out?'makes 121, and wins!':`makes ${at+n}`:`added to ${at}`;
  $('keys10').querySelectorAll('button').forEach(b=>{const k=b.dataset.d;b.disabled=k==='back'||k==='ok'?!typed:+(typed+k)<1||+(typed+k)>29})};
const press=k=>{const b=$('keys10').querySelector(`[data-d="${k}"]`);if(!b||b.disabled)return;
  if(k==='ok'){const n=+typed;$('more').close();return add(who,n)}
  typed=k==='back'?typed.slice(0,-1):typed+k;sheet()};
