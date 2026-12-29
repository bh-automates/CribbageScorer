// Start-up: read what is saved, draw, and tell the player if something had to be put right. Stays last.
const hot=window.claude?.hot;
const start=d=>{
  let raw=null;
  if(valid(d?.S))adopt(d.S);
  else{
    try{raw=localStorage.getItem(KEY)}catch(e){}
    if(raw!==null){let x=null;try{x=JSON.parse(raw)}catch(e){}
      if(valid(x))adopt(x);else mended.push('The saved game could not be read, so a new one was started.')}
  }
  try{applyLook();drawScreen();drawBoard()}
  catch(e){   // the last resort: something in the save still cannot be drawn, so start a new game rather than show a broken page
    S=newGame();mended=['The saved game could not be shown, so a new one was started.'];applyLook();drawScreen();drawBoard()}
  if(mended.length){
    if(raw!==null)try{localStorage.setItem(KEY+'-unread',raw)}catch(e){}   // what was there is kept beside the game, so nothing is lost
    save();showBanner(0,'Saved game put right',mended.join(' '),9000)}
  const ro=new ResizeObserver(()=>{drawBoard();fitWords();drawRaceView();fitPlayPanel()});ro.observe($('board'));
};
hot?.snapshot?.(()=>({S}));
hot?.ready?hot.ready(start):start(hot?.data??{});
