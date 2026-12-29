// The game and settings kept on the device: a new game, reading a saved one safely, saving.
const KEY='cribbage-board-v1';   // where the game is kept on a device
// log entries: {p:side,n:points} for a score, {s:1} for the next step, {h:1} for the next hand
// seats go clockwise; with 4 players seats 0 and 2 are the red side, 1 and 3 the blue side
const newGame=()=>({n:2,v:5,pal:'theme',theme:'game',shape:'loop',scene:true,cself:true,bg:'#14171d',names:['Player 1','Player 2','Player 3','Player 4'],games:[],log:[],first:0});
let S=newGame();
const valid=d=>!!d&&typeof d==='object'&&Array.isArray(d.names)&&d.names.length>=2&&Array.isArray(d.log)&&Array.isArray(d.games);
// ---- reading a saved game ----
// Each part is checked on its own. What is sound is kept. What is not goes back to its default, and `mended` says what
// was put right, so the page can tell the player. A game is never thrown away because one part of it cannot be read.
let mended=[];
// one entry in the list of taps: the next step, the next hand, counting out, or points for a side
const soundTap=(e,tracks)=>!!e&&typeof e==='object'&&(e.s===1||e.h===1||e.o===1||e.o===2||
  (Number.isInteger(e.p)&&e.p>=0&&e.p<tracks&&Number.isFinite(e.n)&&e.n>=0&&(e.x===undefined||Number.isFinite(e.x))));
const soundTaps=(log,tracks)=>Array.isArray(log)&&log.every(e=>soundTap(e,tracks));
// a finished game: who won, the players, the loser's score. Its own taps are kept only if every one can be read
const soundGame=g=>!!g&&typeof g==='object'&&[0,1,2].includes(g.w)&&[undefined,2,3,4].includes(g.n)&&[].concat(g.s).every(Number.isFinite);
// the card table: the right number of hands, every card a card, and the parts each stage of a hand needs
const soundCards=(g,players)=>{
  const cardList=a=>Array.isArray(a)&&a.every(c=>Number.isInteger(c)&&c>=0&&c<52),perSeat=a=>Array.isArray(a)&&a.length===players;
  if(!g||typeof g!=='object'||g.n!==players||!['crib','cut','play','count','done'].includes(g.ph))return false;
  if(!perSeat(g.hands)||!g.hands.every(cardList)||!cardList(g.crib)||!cardList(g.deck))return false;
  if(!perSeat(g.sel)||!g.sel.every(cardList)||!perSeat(g.sent)||!perSeat(g.pass)||!Array.isArray(g.keep)||!g.keep.every(cardList))return false;
  if(!Array.isArray(g.seq)||!g.seq.every(x=>!!x&&Number.isInteger(x.p)&&Number.isInteger(x.c)))return false;
  if(![g.st,g.turn,g.last,g.ci].every(Number.isInteger)||!Number.isFinite(g.cnt)||typeof g.msg!=='string')return false;
  if(g.ph!=='crib'&&!perSeat(g.keep))return false;                    // once the crib is filled, every hand's four cards are kept for the count
  if(['play','count','done'].includes(g.ph)&&g.st<0)return false;     // and once the deck is cut there is a starter
  return true};
const adopt=d=>{S=d;mended=[];if(S.cself===undefined)S.cself=true;if(!S.v){S.v=5;if(S.bg==='#12503a')S.bg='#14171d'}  // the old default colour becomes the new one, a colour someone picked stays
  if(typeof S.pal!=='string')S.pal='classic';                         // a save from before colour sets keeps the classic pegs it had
  if(![2,3,4].includes(S.n))S.n=2;for(let i=0;i<4;i++)if(typeof S.names[i]!=='string')S.names[i]='Player '+(i+1);S.first=((S.first|0)%S.n+S.n)%S.n;
  const tracks=S.n===3?3:2,firstBad=S.log.findIndex(e=>!soundTap(e,tracks));
  if(firstBad>=0){S.log=S.log.slice(0,firstBad);mended.push('The game went back to the last tap that could be read.')}
  const games=S.games.filter(soundGame);if(games.length<S.games.length){S.games=games;mended.push('A finished game that could not be read was left out.')}
  for(const g of S.games)if(g.log!==undefined&&!soundTaps(g.log,g.n===3?3:2))delete g.log;
  if(S.cards&&S.cg&&!soundCards(S.cg,S.n)){   // the cards cannot be trusted: go back to the start of this hand, and it is dealt again
    const lastHand=S.log.map(e=>!!e.h).lastIndexOf(true);S.log=lastHand<0?[{s:1},{s:1}]:[...S.log.slice(0,lastHand+1),{s:1}];S.cg=null;mended.push('The cards could not be read, so this hand is dealt again.')}
  else if(!S.cards&&S.cg)S.cg=null};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
