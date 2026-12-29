// Who is playing: names, sides and teams.
const own=w=>w+(/s$/i.test(w)?'’':'’s');
const name=i=>String(S.names[i]).trim()||'Player '+(i+1),poss=i=>own(name(i));
const sides=()=>S.n===3?3:2,K=()=>[...Array(sides()).keys()],sideOf=i=>S.n===4?i%2:i;
const side=p=>S.n===4?`${name(p)} & ${name(p+2)}`:name(p),brief=p=>S.n===4?COLN()[p]:name(p);
const letter=p=>S.n===4?'RB'[p]:/^Player \d$/.test(name(p))?name(p).slice(-1):Array.from(name(p))[0].toUpperCase();
