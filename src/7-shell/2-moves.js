// What changes the game: points, undo, play again, a new number of players. Every change saves, redraws and moves the pegs.
let armedButton='',armTimer=0;
const armButton=id=>{clearTimeout(armTimer);armedButton=id;if(id)armTimer=setTimeout(()=>{armedButton='';drawScreen()},4000)};
const gameChanged=land=>{hideMessage();save();drawScreen();movePegs(true,()=>{land?.();openWinSheet()})};
const addPoints=(p,n,k,from)=>{const v=gameNow();if(v.won>=0)return;const e={p,n:v.out?n:Math.min(n,GOAL-v.score[p])},was=lastLeader(S.log);if(n>e.n)e.x=n-e.n;if(k)e.k=k;const line=!v.out&&skunkOn()&&[91,61].find(n=>v.score[p]<n&&v.score[p]+e.n>=n&&v.score[p]+e.n<GOAL);S.log.push(e);gameChanged(()=>{shakeBoard(e.n);puffAtPeg(p);if(line)showSkunk(p,line,'','open',true,2800);else warnOfSkunk()});
  const w=gameNow();flyPoints(from,p,e.n);countUpScore(p,v.score[p],w.score[p]);
  if(sceneryOn()&&theme().monsterPegs&&!effectsOff())for(const i of [0,1]){const m=$('g'+p+i);if(m){m.classList.remove('chomp');void m.getBoundingClientRect();m.classList.add('chomp');setTimeout(()=>m.classList.remove('chomp'),1800)}}
  if(n>=12&&w.won<0)flashWords(p,`${shortName(p)} +${n}!`);
  if(line)showBanner(p,`${shortName(p)} is past the ${line===61?'double skunk':'skunk'} line`,`Safe with ${w.score[p]}`);
  const now=lastLeader(S.log);if(was>=0&&now!==was&&w.won<0&&!w.out&&w.hand>1)showBanner(now,`${shortName(now)} takes the lead`,`${w.score[now]} to ${Math.max(...w.score.filter((_,i)=>i!==now))}`);
  $('live').textContent=`${sideName(p)} ${w.score[p]}`};
const takeBackLastTap=()=>{$('win').close();if(cardsOn()&&S.cg)return undoCardMove();S.log.pop();gameChanged()};
const playAgain=()=>{const v=gameNow();$('win').close();if(v.won<0)return;const fin=v.snap||v.score,rest=fin.filter((_,p)=>p!==v.won);
  const pw=v.won===2&&pacerOn();S.games.push(pw?{w:2,pz:1,n:2,s:[...fin],first:S.first,log:S.log}:{w:v.won,n:S.n,s:S.n===3?rest:rest[0],first:S.first,log:S.log});S.games.slice(0,-30).forEach(g=>{delete g.log});  // keep the details of the last 30 games
  S.first=pw?1-S.first:S.n===2?1-v.won:0;S.log=[];gameChanged()};
const changePlayers=c=>{if(c===S.n)return;if(S.log.length&&armedButton!=='c'+c){armButton('c'+c);return drawScreen()}armButton('');S.n=c;S.first=0;S.log=[];gameChanged()};
