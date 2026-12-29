// The guide: which side can score in each step, and a count that was stepped past with no points.
// stepping past a count with no points for that player gets a quiet check, never a stop
const missed=v=>{if(!guided()||v.step<5||v.won>=0)return '';const p=sideOf(v.counter);for(let i=S.log.length-1;i>=0;i--){const e=S.log[i];if(e.s||e.h||e.o)break;if(e.p===p)return ''}return v.step===v.end?`${poss(v.dealer)} crib: no points?`:`${poss(v.counter)} hand: no points?`};
// with the guide on, a side can only score in a step where it can earn points; a locked key explains itself and offers the way on
const stepKey=v=>S.games.length+':'+v.hand+':'+v.step;
const lock=(p,v)=>{if(!guided()||v.won>=0)return null;const s=v.step,D=sideOf(v.dealer);
  if(!S.log.length)return ['Tap who deals first',''];
  if(s===1||s===2)return ['No points in this step',doneText(v)];
  if(s===3&&p!==D)return [`Cut: only ${brief(D)} can score`,doneText(v)];
  if(s>4&&p!==sideOf(v.counter)&&freed!==stepKey(v)+':'+p)return [s===v.end?`This is ${poss(v.dealer)} crib`:`This is ${poss(v.counter)} hand`,'Add anyway',1];
  return null};
