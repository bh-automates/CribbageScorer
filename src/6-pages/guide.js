// The guide's words for each step, and the small bar that asks or explains.
function guideWords(v){
  const n=S.n,D=playerName(v.dealer),L=playerName((v.dealer+1)%n),Ds=possessiveName(v.dealer),s=v.step,two=n===2;
  if(s===0)return ['Who deals first?',two&&finishedGames().length?`${playerName(S.first)} lost the last game, so usually deals first.`:'Each of you cuts a card. Lowest deals, and ace is low. Then tap who deals.'];
  if(s===1)return ['Deal',two?`${D} deals 6 cards each, one at a time, starting with ${L}.`:n===3?`${D} deals 5 cards each, starting with ${L}, then 1 card face down for the crib.`:`${D} deals 5 cards each, one at a time, starting with ${L}.`];
  if(s===2)return ['Fill the crib',`Keep 4 cards. Each of you puts ${two?2:1} face down in ${Ds} crib.`];
  if(s===3)return ['Turn the starter',`${L} cuts and ${D} flips the top card. If it’s a Jack, ${D} gets 2.`];
  if(s===4)return ['Play the cards',two?`${L} goes first. Take turns, up to 31, and score as you play.`:n===3?`${L} goes first, then ${playerName((v.dealer+2)%n)}, then ${D}. Up to 31, scoring as you play.`:`${L} goes first, then around to the left. Up to 31, scoring as you play.`];
  const team=n===4?` Points go to ${shortName(sideOf(v.counter))}.`:'';
  if(s===v.end)return ['Count the crib',`Crib plus the starter, all for ${n===4?shortName(sideOf(v.dealer)):D}. Then ${L} deals.`];
  return [`Count ${possessiveName(v.counter)} hand`,(s===5?`${L} counts first`:v.counter===v.dealer?`Dealer counts ${two?'second':'last'}`:`${playerName(v.counter)} is next`)+': 4 cards plus the starter.'+team]}
// guide off: the middle says how the game stands instead of what to do
function standingWords(v){
  const top=Math.max(...v.score),lead=sideNumbers().filter(p=>v.score[p]===top),next=Math.max(...v.score.filter(x=>x<top),0),L=playerName((v.dealer+1)%S.n);
  return [lead.length>1?lead.length===sideCount()?`Tied at ${top}`:`${lead.map(shortName).join(' and ')} tied at ${top}`:`${shortName(lead[0])} leads by ${top-next}`,`${L} plays first and counts first.`]}
// the button names what you are finishing; what comes after it is small print underneath
const nextButtonWords=v=>v.step>=v.end?'Next hand':['','Done dealing','Crib is filled','Starter is turned','Done playing'][v.step]||'Done counting';
const thenWords=v=>{const s=v.step,n=S.n;return 'Then: '+(s>=v.end?v.out===1?'who had the higher total':`${playerName((v.dealer+1)%n)} deals`:s<4?['','fill the crib','turn the starter','play the cards'][s]:s===v.end-1?'count the crib':`count ${possessiveName((v.dealer+s-3)%n)} hand`)};
const stepName=(i,end)=>i===1?'Deal':i===2||i===end?'Crib':i===3?'Cut':i===4?'Play':'Count';
let messageTimer=0,stepOnScreen='';
const hideMessage=()=>{hideSkunk();clearTimeout(messageTimer);messageAction=null;$('nudge').hidden=true;$('nudgeB').hidden=false;$('nudgeB').textContent='Back';$('undo').classList.remove('arm')};
let unlockedStep='',messageAction=null;
const askIfLocked=(p,go)=>{const v=gameNow(),l=scoringLock(p,v);if(!l)return false;hideMessage();
  $('nudgeT').textContent=l[0];$('nudgeB').hidden=!l[1];$('nudgeB').textContent=l[1];messageAction=l[2]?()=>{unlockedStep=stepKey(v)+':'+p;drawScreen();go()}:()=>$('next').click();
  $('nudge').hidden=false;fitWords();messageTimer=setTimeout(hideMessage,6000);return true};
