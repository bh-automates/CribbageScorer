// The story of a game for the scorecard: points by hand, where they came from, streaks, comebacks and the lead.
// ---- the story of a game, worked out from its log ----
function story(log,n,first){
  const k=n===3?3:2,ks=[...Array(k).keys()],outG=log.some(e=>e.o),row=h=>({pts:Array(k).fill(0),dealer:(first+h)%n,ent:ks.map(()=>[])}),rows=[row(0)],src=ks.map(()=>({play:0,hands:0,crib:0,other:0})),tot=Array(k).fill(0),end=5+n;
  let step=log.length&&!log[0].s?1:0,best=null,lead=-1,swaps=0,gap={n:0,p:0};
  for(const e of log){
    if(e.o)continue;if(e.h){rows.push(row(rows.length));step=1;continue}if(e.s){step=Math.min(end,step+1);continue}
    const kind=e.k||(step===3||step===4?'play':step>4&&step<end?'hands':step===end?'crib':'other');
    const en=e.n+(outG?e.x||0:0);tot[e.p]+=en;rows[rows.length-1].pts[e.p]+=en;src[e.p][kind]+=en;rows[rows.length-1].ent[e.p].push([e.k?{play:'Play',hands:'Hand',crib:'Crib'}[e.k]:step===3?'Cut':step===4?'Play':step>4&&step<end?'Hand':step===end?'Crib':'Entered',en]);
    if(!best||en>best.n)best={n:en,p:e.p,kind};
    const o=Math.max(...tot.filter((_,p)=>p!==e.p)),d=tot[e.p]-o;
    if(d>0){if(lead>=0&&lead!==e.p)swaps++;lead=e.p}if(d>gap.n)gap={n:d,p:e.p};
  }
  const win=rows.map(q=>{const m=Math.max(...q.pts);return m&&q.pts.filter(x=>x===m).length===1?q.pts.indexOf(m):-1});
  const run=(upto)=>{let c=0,p=-1;for(let i=upto;i>=0&&win[i]>=0&&(p<0||win[i]===p);i--){p=win[i];c++}return {p,c}};
  let streak={p:-1,c:0};win.forEach((_,i)=>{const z=run(i);if(z.c>streak.c)streak=z});
  return {rows,src,tot,best,swaps,gap,win,run,streak,ks}}
// a side that has closed the gap two hands in a row, by 10 or more in all, and is still behind
function comeback(){
  const t=story(S.log,S.n,S.first),R=t.rows.length-1;if(R<3)return null;
  const def=h=>{const c=t.ks.map(p=>t.rows.slice(0,h).reduce((a,q)=>a+q.pts[p],0)),m=Math.max(...c);return c.map(x=>m-x)},a=def(R-2),b=def(R-1),c=def(R);let best=null;
  for(const p of t.ks)if(a[p]>b[p]&&b[p]>c[p]&&c[p]>0&&a[p]-c[p]>=10&&(!best||a[p]-c[p]>best.d))best={p,d:a[p]-c[p],was:a[p],now:c[p]};
  return best}
// the last side to hold the lead outright
const lastLead=log=>{const tot=Array(sides()).fill(0);let l=-1;for(const e of log){if(e.s||e.h||e.o)continue;tot[e.p]+=e.n;const m=Math.max(...tot);if(tot.filter(x=>x===m).length===1)l=tot.indexOf(m)}return l};
// the side that took the most points in each of the last three or more finished hands
const hot3=()=>{const t=story(S.log,S.n,S.first),z=t.run(t.rows.length-2);return z.c>2?z:null};
