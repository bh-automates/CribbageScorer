// Digital cards: the deal, the crib, the cut, playing a card, go, counting, the next hand, and its own undo.
// ---- digital cards: one device lies on the table, each hand sits face down at its player's edge ----
let cardUndoList=[],peekingUntil={},lastCardTap=[0,''],seatRotation=[0,0,0],seatShowsNumbers={},waitingTap=0,panelPlace=null,seatShowsCards={},boardPlace=[0,0,0,0],toolsOpen=false,extraHeightFor='',extraSeatHeight=0,redrawingTaller=false,showPress=null,cgPadP=0,claimDigits='';
function dealHand(){
  const d=[...Array(52).keys()],r=new Uint32Array(52);crypto.getRandomValues(r);for(let i=51;i>0;i--){const j=r[i]%(i+1);[d[i],d[j]]=[d[j],d[i]]}
  const n=S.n,per=n===2?6:5,hands=[...Array(n)].map(()=>sortCards(d.splice(0,per)));
  S.cg={n,ph:'crib',hands,keep:[],crib:n===3?d.splice(0,1):[],deck:d,st:-1,sel:hands.map(()=>[]),sent:hands.map(()=>false),seq:[],cnt:0,turn:-1,pass:hands.map(()=>false),last:-1,rs:false,ci:0,msg:`Each pick ${cribCardsEach()===2?'2 cards':'1 card'} for the crib.`};
  cardUndoList=[];peekingUntil={};lastCardTap=[0,''];seatShowsCards={};save()}
const rememberForUndo=()=>{cardUndoList.push(JSON.stringify({c:S.cg,n:S.log.length}));if(cardUndoList.length>80)cardUndoList.shift()};
function undoCardMove(){const u=cardUndoList.pop();if(!u)return;const o=JSON.parse(u);S.cg=o.c;S.log.length=Math.min(S.log.length,o.n);peekingUntil={};gameChanged()}
const scoreForSeat=(p,n,k)=>{const sd=sideOf(p);if(gameIsOver()){(S.cg.pend=S.cg.pend||[]).push([sd,n,k]);return}addPoints(sd,n,k,$('ss'+p))};
function endPile(why){const g=S.cg;if(g.cnt<31&&g.last>=0){g.msg+=` ${why}: 1 for ${seatName(g.last)}.`;scoreForSeat(g.last,1,'play')}
  g.rs=true;g.pass=g.pass.map(()=>false);g.turn=nextToPlay(g.last);
  if(g.turn<0){g.ph='count';g.ci=0;g.turn=-1;g.msg+=' Now count the hands.';S.log.push({s:1})}return true}
function playCard(p,c){const g=S.cg;if(g.rs){g.seq=[];g.cnt=0;g.rs=false}
  if(g.cnt+cardValue(c)>31)return 'no';
  rememberForUndo();if(S.cside)seatShowsCards[p]=0;g.hands[p]=g.hands[p].filter(x=>x!==c);g.seq.push({p,c});g.cnt+=cardValue(c);g.last=p;
  const pts=peggingPoints(g.seq,g.cnt),n=pts.reduce((a,x)=>a+x[0],0);g.msg=`${seatName(p)} played ${cardText(c)} for ${g.cnt}.`+(n?` ${pts.map(x=>x[1]).join(' and ').replace(/^./,m=>m.toUpperCase())}: ${n} for ${seatName(p)}.`:'');
  if(n)scoreForSeat(p,n,'play');
  if(g.cnt===31){g.rs=true;g.pass=g.pass.map(()=>false);g.turn=nextToPlay(p);if(g.turn<0){g.ph='count';g.ci=0;g.msg+=' Now count the hands.';S.log.push({s:1})}}
  else{g.turn=nextToPlay(p);if(g.turn<0)endPile(g.hands.some(h=>h.length)?'Go':'Last card')}
  gameChanged()}
function sayGo(p){const g=S.cg;if(g.turn!==p||g.rs||canPlayACard(p))return;rememberForUndo();if(S.cside)seatShowsCards[p]=0;g.pass[p]=true;g.msg=`${seatName(p)} says go.`;g.turn=nextToPlay(p);if(g.turn<0)endPile('Go');gameChanged()}
function fillCrib(p){const g=S.cg;if(g.sent[p]||g.sel[p].length!==cribCardsEach())return;rememberForUndo();seatShowsCards[p]=0;g.hands[p]=g.hands[p].filter(c=>!g.sel[p].includes(c));g.crib.push(...g.sel[p]);g.sel[p]=[];g.sent[p]=true;
  if(g.sent.every(Boolean)){g.ph='cut';g.keep=g.hands.map(h=>[...h]);g.msg=`${seatName((gameNow().dealer+1)%g.n)} cuts: tap the deck.`;S.log.push({s:1})}else g.msg=`${seatName(p)} has filled the crib.`;gameChanged()}
function turnStarter(){const g=S.cg,D=gameNow().dealer;if(g.ph!=='cut')return;rememberForUndo();g.st=g.deck.pop();g.ph='play';g.turn=(D+1)%g.n;g.seq=[];g.cnt=0;g.rs=false;g.last=-1;g.msg=`Starter is ${cardText(g.st)}. ${seatName(g.turn)} plays first.`;
  if(cardRank(g.st)===11){g.msg=`Starter is ${cardText(g.st)}: 2 for ${seatName(D)}. ${seatName(g.turn)} plays first.`;scoreForSeat(D,2)}
  S.log.push({s:1});gameChanged()}
function checkClaim(q){const g=S.cg,k=g.chk;if(g.ph!=='count'||!k||k.open)return;const w=whoCounts(),n=handBeingCounted().n;rememberForUndo();k.open=true;
  if(q===undefined)g.msg=k.x===n?`Right: ${n}.`:k.x<n?`${seatName(w)} said ${k.x}. The app finds ${n}, so ${seatName(w)} takes ${n}.`:`${seatName(w)} said ${k.x}, but the app only finds ${n}.`;
  else{k.mug=q;const miss=n-k.x;if(miss>0){g.msg=`Muggins! ${seatName(w)} missed ${miss}, so ${seatName(q)} takes ${miss}.`;scoreForSeat(q,miss)}else g.msg=k.x===n?`No muggins: ${n} is right.`:`No muggins: ${seatName(w)} said ${k.x}, but the app only finds ${n}.`}
  gameChanged()}
function takeCount(){const g=S.cg;if(g.ph!=='count')return;const w=whoCounts(),{cr,n:full}=handBeingCounted(),n=pointsToTake(full);rememberForUndo();delete g.chk;g.msg=n?`${seatName(w)} takes ${n} for the ${cr?'crib':'hand'}.`:`Nothing in ${possessiveName(w)} ${cr?'crib':'hand'}.`;
  if(n)scoreForSeat(w,n,cr?'crib':'hands');
  g.ci++;if(g.ci>g.n)g.ph='done';S.log.push({s:1});gameChanged()}
function nextCardHand(){const g=S.cg;if(!g||g.ph!=='done'||gameIsOver())return;if(gameNow().out===1){rememberForUndo();S.log.push({o:2});return gameChanged()}const v=gameNow(),nx={h:1};if(pacerOn())nx.z=Math.min(9+Math.floor(Math.random()*6),GOAL-v.pace);S.log.push(nx);
  if(gameIsOver()){S.cg.msg=`${pacerName()} got there first.`;gameChanged();return}
  S.log.push({s:1});dealHand();gameChanged();if(nx.z)showBanner(2,`${pacerName()} moves ${nx.z}`,`Now on ${gameNow().pace}`);warnOfSkunk()}
function tapCard(p,c,el){const g=S.cg;if(!g||gameIsOver()||seatMustWait(p))return;const key=p+':'+c,now=Date.now(),up=lastCardTap[1]===key&&now-lastCardTap[0]<450;lastCardTap=up?[0,'']:[now,key];clearTimeout(waitingTap);const later=ms=>{peekingUntil[key]=Date.now()+ms;setTimeout(()=>{if(S.cg&&cardsOn())drawCardTable()},ms+50)};
  const act=g.ph==='crib'?!g.sent[p]:g.ph==='play'&&g.turn===p;
  if(up&&act){
    if(g.ph==='crib'){const s=g.sel[p],i=s.indexOf(c);if(i>=0){s.splice(i,1);delete peekingUntil[key]}else{if(s.length>=cribCardsEach())s.shift();s.push(c);later(1000)}save();drawCardTable();return}
    if(playCard(p,c)==='no'){S.cg.msg=`${cardText(c)} would pass 31.`;drawCardTable();const e=document.querySelector(`[data-card="${key}"]`);e?.classList.add('no')}return}
  if(g.ph==='count'||g.ph==='done')return;
  if(g.ph==='crib'&&g.sel[p].includes(c)){waitingTap=setTimeout(()=>{if(S.cg&&cardsOn()){later(1000);drawCardTable()}},330);return}
  later(1000);el.classList.add('pk')}
