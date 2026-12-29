// Points in a hand or a crib.
// ---- hand counter: five cards (four in hand or crib, then the starter), each {r:1-13,u:suit 0-3 or -1} ----
// every way the cards score, as [points, what]
function tally(cs,crib){
  const out=[],have=cs.filter(Boolean),val=c=>Math.min(10,c.r),R=c=>RANKS[c.r];
  for(let m=1;m<1<<have.length;m++){const g=have.filter((_,i)=>m>>i&1);if(g.length>1&&g.reduce((a,c)=>a+val(c),0)===15)out.push([2,g.sort((a,b)=>a.r-b.r).map(R).join('+')+' = 15'])}
  const n=Array(15).fill(0);have.forEach(c=>n[c.r]++);
  n.forEach((x,i)=>{if(x>1)out.push([x*(x-1),(x===2?'Pair of ':x===3?'Three ':'Four ')+({1:'Aces',11:'Jacks',12:'Queens',13:'Kings'}[i]||RANKS[i]+'s')])});
  for(let i=1;i<14;){let j=i,w=1;while(n[j]){w*=n[j];j++}if(j-i>2)out.push([(j-i)*w,'Run '+RANKS.slice(i,j).join(' ')+(w>1?' ×'+w:'')]);i=j+1}
  const h=cs.slice(0,4),st=cs[4];
  if(h.every(c=>c&&c.u>=0&&c.u===h[0].u)){if(st&&st.u===h[0].u)out.push([5,'Flush']);else if(!crib)out.push([4,'Flush'])}
  if(st&&st.u>=0&&h.some(c=>c&&c.r===11&&c.u===st.u))out.push([1,'Jack matches starter']);
  return out}
