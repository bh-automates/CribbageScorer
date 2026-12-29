// The game as it stands, worked out from the list of taps: scores, pegs, hand, step, dealer, winner.
const view=()=>{
  const k=sides(),pz=pacerOn(),v={score:Array(k).fill(0),tot:Array(k).fill(0),pegs:LN().map(()=>[0,-1]),k:Array(k+(pz?1:0)).fill(0),pace:0,hand:1,step:S.log.length&&!S.log[0].s?1:0,end:5+S.n,out:0,champ:-1,snap:null};
  for(const e of S.log){
    if(e.o){v.out=e.o;continue}   // o:1 keep counting after a win, o:2 the count-out is finished
    if(e.h){v.hand++;v.step=1;if(pz&&e.z&&v.champ<0){v.pace=Math.min(GOAL,v.pace+e.z);v.k[2]++;v.pegs[2][v.k[2]%2]=v.pace;if(v.pace>=GOAL){v.champ=2;v.snap=[...v.score]}}continue}
    if(e.s){v.step=Math.min(v.end,v.step+1);continue}
    v.score[e.p]=Math.min(GOAL,v.score[e.p]+e.n);v.tot[e.p]+=e.n+(e.x||0);
    v.k[e.p]++;v.pegs[e.p][v.k[e.p]%2]=v.score[e.p];   // the back peg leapfrogs the front one
    if(v.champ<0&&v.score[e.p]>=GOAL){v.champ=e.p;v.snap=[...v.score]}
  }
  v.dealer=(S.first+v.hand-1)%S.n;
  v.won=v.out===1?-1:v.champ;   // while the hand is being counted out the game is still open; 2 with two players means the pacer got there first
  if(v.out)v.score=v.tot;       // counting out shows grand totals; the pegs stay at 121
  v.counter=v.step>4&&v.step<v.end?(v.dealer+v.step-4)%S.n:v.step===v.end?v.dealer:-1;
  return v};
const skunk=n=>n<61?'double skunk':n<91?'skunk':'';
const past=()=>S.games.filter(g=>(g.n||2)===S.n);
const wins=(p,v)=>past().filter(g=>g.w===p).length+(v&&v.won===p?1:0);
