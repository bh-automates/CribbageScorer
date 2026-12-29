// What the saved settings mean, with a safe answer when one is missing or not known.
const plainBg=()=>/^#[0-9a-f]{6}$/i.test(S.bg)?S.bg.toLowerCase():LOOKS[0][1],bgOf=()=>S.scene&&Object.hasOwn(THEMES,S.theme||'classic')?THEMES[S.theme||'classic'].bg:plainBg();
// board shade runs from 20 (near black) to 92 (near white); until someone moves it, it suits the background
const shade=()=>Number.isFinite(S.shade)?Math.min(92,Math.max(20,S.shade)):lum(bgOf())<.19?35:72;
const tpal=()=>{const t=TPAL[themeId()]||TPAL.classic;return {n:'Match the theme',c:t[0],w:t[1]}};
const own3=()=>Array.isArray(S.own)&&S.own.length===3&&S.own.every(h=>SWATCH.some(w=>w[1]===h))?S.own:PALS.classic.c;
const pal=()=>S.pal==='theme'?tpal():S.pal==='own'?{n:'Your own',c:own3(),w:own3().map(h=>SWATCH.find(w=>w[1]===h)[0])}:Object.hasOwn(PALS,S.pal)?PALS[S.pal]:PALS.classic;
const safe=()=>typeof S.shapes==='boolean'?S.shapes:!!pal().sh,COLN=()=>pal().w;  // safe(): a shape for each player as well as a colour
const themeId=()=>Object.hasOwn(THEMES,S.theme)?S.theme:'classic',theme=()=>THEMES[themeId()],scene=()=>!!S.scene,cardsOn=()=>!!S.cards,tSide=()=>S.cards?!!S.cside:S.rside!==false,tIn=()=>!!(S.cards?S.cin:S.rin)&&shapeOf()==='loop',tblOn=()=>cardsOn()||!tSide()||tIn(),shapeOf=()=>['classic','loop','hill'].includes(S.shape)?S.shape:'classic',skin=()=>scene()||themeId()!=='classic';
const HZ=()=>{const c=SC[themeId()]||{};return shapeOf()==='loop'&&c.hzL||c.hz},SPREAD=()=>scene()&&shapeOf()==='loop'&&!!(SC[themeId()]||{}).hzL;
const pacerOn=()=>!!S.pacer&&S.n===2,pacer=()=>PACE[themeId()==='classic'&&scene()?'rocket':PACER[themeId()]],pName=()=>'The '+pacer()[0],LN=()=>pacerOn()?[0,1,2]:K();
const calm=()=>S.fx===false||matchMedia('(prefers-reduced-motion:reduce)').matches;
const skunkOn=()=>S.skunk!==false;
const guided=()=>S.guide!==false;
const face=()=>['all','cards'].includes(S.pad)?S.pad:'keys';
