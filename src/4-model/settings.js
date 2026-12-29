// What the saved settings mean, with a safe answer when one is missing or not known.
const plainBg=()=>/^#[0-9a-f]{6}$/i.test(S.bg)?S.bg.toLowerCase():BACKGROUNDS[0].colour,bgOf=()=>S.scene&&Object.hasOwn(THEMES,S.theme||'classic')?THEMES[S.theme||'classic'].background:plainBg();
// board shade runs from 20 (near black) to 92 (near white); until someone moves it, it suits the background
const shade=()=>Number.isFinite(S.shade)?Math.min(92,Math.max(20,S.shade)):lum(bgOf())<.19?35:72;
const tpal=()=>{const t=theme();return {name:'Match the theme',colours:t.pegs,colourNames:t.pegNames}};
const own3=()=>Array.isArray(S.own)&&S.own.length===3&&S.own.every(h=>OWN_COLOURS.some(w=>w.colour===h))?S.own:COLOUR_SETS.classic.colours;
const pal=()=>S.pal==='theme'?tpal():S.pal==='own'?{name:'Your own',colours:own3(),colourNames:own3().map(h=>OWN_COLOURS.find(w=>w.colour===h).name)}:Object.hasOwn(COLOUR_SETS,S.pal)?COLOUR_SETS[S.pal]:COLOUR_SETS.classic;
const safe=()=>typeof S.shapes==='boolean'?S.shapes:!!pal().shapes,COLN=()=>pal().colourNames;  // safe(): a shape for each player as well as a colour
const themeId=()=>Object.hasOwn(THEMES,S.theme)?S.theme:'classic',theme=()=>THEMES[themeId()],scene=()=>!!S.scene,cardsOn=()=>!!S.cards,tSide=()=>S.cards?!!S.cside:S.rside!==false,tIn=()=>!!(S.cards?S.cin:S.rin)&&shapeOf()==='loop',tblOn=()=>cardsOn()||!tSide()||tIn(),shapeOf=()=>['classic','loop','hill'].includes(S.shape)?S.shape:'classic',skin=()=>scene()||themeId()!=='classic';
const HZ=()=>{const c=theme().place;return shapeOf()==='loop'&&c.groundOnLoop||c.ground},SPREAD=()=>scene()&&shapeOf()==='loop'&&!!theme().place.groundOnLoop;
const pacerOn=()=>!!S.pacer&&S.n===2,pacer=()=>PACERS[themeId()==='classic'&&scene()?'rocket':theme().pacer],pName=()=>'The '+pacer().name,LN=()=>pacerOn()?[0,1,2]:K();
const calm=()=>S.fx===false||matchMedia('(prefers-reduced-motion:reduce)').matches;
const skunkOn=()=>S.skunk!==false;
const guided=()=>S.guide!==false;
const face=()=>['all','cards'].includes(S.pad)?S.pad:'keys';
