// The version, installing as an app, and checking for an update.
// ---- install as an app (only on the hosted page, where the manifest and offline worker live) ----
const BUILD='2026-12-28 p';
{const host=location.hostname,live=host.endsWith('github.io')||host==='localhost'||host==='127.0.0.1',alone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true,ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  let ask=null;const b=$('inst'),p=$('instP'),say=t=>{p.textContent=t;p.hidden=!t};
  // the page is one file, so the newest version is whatever the site serves now; the game and settings live in this browser and are untouched by a reload
  if(live){$('upd').hidden=$('ver').hidden=false;$('ver').textContent='Version '+BUILD;
    $('upd').onclick=async()=>{say('Checking…');try{const t=await (await fetch(location.pathname+'?u='+Date.now(),{cache:'no-store'})).text(),m=t.match(/const BUILD='([^']+)'/);
        if(m&&m[1]!==BUILD){say('Found version '+m[1]+'. Updating…');try{(await navigator.serviceWorker?.getRegistration())?.update()}catch(e){}setTimeout(()=>location.reload(),600)}else say('You have the latest version.')}
      catch(e){say('No connection. Try again when you are online.')}}}
  if(live&&'serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
  if(live&&!alone&&ios)b.hidden=false;
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();if(!live)return;ask=e;b.hidden=false;say('')});
  addEventListener('appinstalled',()=>{ask=null;b.hidden=true;say('Installed. Look for Cribbage on your home screen.')});
  b.onclick=async()=>{if(ask){const e=ask;ask=null;e.prompt();const r=await e.userChoice.catch(()=>null);if(r&&r.outcome==='accepted')b.hidden=true;else ask=e}
    else say(ios?'On iPhone or iPad: open this page in Safari, tap the Share button, then “Add to Home Screen”.':'Open your browser’s menu and choose “Install app” or “Add to Home screen”.')}}
