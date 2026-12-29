// Points for a card as it is played.
// points for the card just played: fifteen, thirty-one, pairs and runs at the end of the pile
function cgPeg(seq,cnt){const rs=seq.map(x=>cR(x.c)),L=rs.length,out=[];
  if(cnt===15)out.push([2,'fifteen']);if(cnt===31)out.push([2,'thirty-one']);
  let k=1;while(k<L&&rs[L-1-k]===rs[L-1])k++;if(k>1)out.push([k*(k-1),k===2?'a pair':k===3?'three of a kind':'four of a kind']);
  for(let m=L;m>2;m--){const t=rs.slice(-m),u=new Set(t);if(u.size===m&&Math.max(...t)-Math.min(...t)===m-1){out.push([m,'a run of '+m]);break}}
  return out}
