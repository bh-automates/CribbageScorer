// Digital cards: what a card is worth, whose turn it is, who counts next.
const cR=c=>c%13+1,cU=c=>c/13|0,cV=c=>Math.min(10,cR(c)),cTxt=c=>RANKS[cR(c)]+'♠♥♣♦'[cU(c)],cSort=a=>a.sort((x,y)=>cR(x)-cR(y)||x-y);
const cgNm=p=>S.n===4?name(p):brief(p),cgTm=p=>brief(p)+(S.n===4?' team':''),cgNeed=()=>S.n===2?2:1,cgOver=()=>view().won>=0;
const cgNextTurn=after=>{const g=S.cg;for(let i=1;i<=g.n;i++){const q=(after+i)%g.n;if(g.hands[q].length&&!g.pass[q])return q}return -1};
const cgCan=p=>S.cg.hands[p].some(c=>S.cg.cnt+cV(c)<=31);
// counting: each hand from the dealer's left, the dealer's hand, then the crib
const cgWho=()=>{const g=S.cg,D=view().dealer;return g.ci<g.n?(D+1+g.ci)%g.n:D};
const cgTally=()=>{const g=S.cg,cr=g.ci>=g.n,cs=cSort([...(cr?g.crib:g.keep[cgWho()])]),o=c=>({r:cR(c),u:cU(c)}),t=tally([...cs.map(o),o(g.st)],cr);return {cs,cr,t,n:t.reduce((a,x)=>a+x[0],0)}};
const cgTakeN=n=>{const k=S.cg.chk;return k&&k.mug!==undefined?Math.min(k.x,n):n};
// seats around the phone: sideways, players sit at the ends (and the long edge for a third); upright, at top and bottom (and the left side)
// in side-by-side play (the phone is passed around) only the player whose move it is can look at or touch their cards
const cgActive=()=>{const g=S.cg;if(!S.cside||!g)return -1;if(g.ph==='play')return g.turn;if(g.ph==='crib'){const D=view().dealer;for(let i=1;i<=g.n;i++){const q=(D+i)%g.n;if(!g.sent[q])return q}}return -1};
const cgLocked=p=>{const a=cgActive();return a>=0&&a!==p};
