// Start-up: read what is saved, draw, and tell the player if something had to be put right. Stays last.
const preview=window.claude?.hot;
const startApp=d=>{
  let raw=null;
  if(looksLikeASave(d?.S))useSavedGame(d.S);
  else{
    try{raw=localStorage.getItem(SAVE_KEY)}catch(e){}
    if(raw!==null){let x=null;try{x=JSON.parse(raw)}catch(e){}
      if(looksLikeASave(x))useSavedGame(x);else repairs.push('The saved game could not be read, so a new one was started.')}
  }
  try{applyLook();drawScreen();drawBoard()}
  catch(e){   // the last resort: something in the save still cannot be drawn, so start a new game rather than show a broken page
    S=newGame();repairs=['The saved game could not be shown, so a new one was started.'];applyLook();drawScreen();drawBoard()}
  if(repairs.length){
    if(raw!==null)try{localStorage.setItem(SAVE_KEY+'-unread',raw)}catch(e){}   // what was there is kept beside the game, so nothing is lost
    save();showBanner(0,'Saved game put right',repairs.join(' '),9000)}
  const ro=new ResizeObserver(()=>{drawBoard();fitWords();drawRaceView();fitPlayPanel()});ro.observe($('board'));
};
preview?.snapshot?.(()=>({S}));
preview?.ready?preview.ready(startApp):startApp(preview?.data??{});
