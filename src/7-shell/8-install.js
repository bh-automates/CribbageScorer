// The version, installing as an app, and checking for an update.

// The version, shown at the bottom of the Menu. Bump it with every release. "Check for update" on a phone that has an
// older version looks for this line in the new page, written exactly like this: no spaces round the =, single quotes.
// It has to stay above the line that looks for it
// prettier-ignore
const BUILD='2027-01-01 c';

// Only on the hosted page, where the install card and the offline helper (sw.js) are. A copy opened as a file has neither
const setUpInstalling = () => {
  const host = location.hostname;
  const isHosted = host.endsWith('github.io') || host === 'localhost' || host === '127.0.0.1';
  const isInstalled = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isApple =
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); // an iPad says it is a Mac
  const installButton = $('inst');
  const say = words => {
    $('instP').textContent = words;
    $('instP').hidden = !words;
  };

  // The page is one file, so the newest version is whatever the site serves now. The game and the settings live in this
  // browser, and a reload leaves them alone
  const checkForUpdate = async () => {
    say('Checking…');
    try {
      const answer = await fetch(location.pathname + '?u=' + Date.now(), { cache: 'no-store' });
      const found = (await answer.text()).match(/const BUILD='([^']+)'/);
      if (!found || found[1] === BUILD) {
        say('You have the latest version.');
        return;
      }
      say('Found version ' + found[1] + '. Updating…');
      try {
        (await navigator.serviceWorker?.getRegistration())?.update();
      } catch (error) {
        // no offline helper: the reload is enough
      }
      setTimeout(() => location.reload(), 600);
    } catch (error) {
      say('No connection. Try again when you are online.');
    }
  };

  if (isHosted) {
    $('upd').hidden = false;
    $('ver').hidden = false;
    $('ver').textContent = 'Version ' + BUILD;
    $('upd').onclick = checkForUpdate;
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
    if (!isInstalled && isApple) installButton.hidden = false;
  }

  // Most browsers offer to install by themselves. The offer is kept until the button is tapped. Apple's never do, so the
  // button explains how instead
  let offer = null;
  addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    if (!isHosted) return;
    offer = event;
    installButton.hidden = false;
    say('');
  });
  addEventListener('appinstalled', () => {
    offer = null;
    installButton.hidden = true;
    say('Installed. Look for Cribbage on your home screen.');
  });
  installButton.onclick = async () => {
    if (!offer) {
      say(
        isApple
          ? 'On iPhone or iPad: open this page in Safari, tap the Share button, then “Add to Home Screen”.'
          : 'Open your browser’s menu and choose “Install app” or “Add to Home screen”.'
      );
      return;
    }
    const current = offer;
    offer = null;
    current.prompt();
    const choice = await current.userChoice.catch(() => null);
    if (choice && choice.outcome === 'accepted') installButton.hidden = true;
    else offer = current; // they can still change their mind
  };
};
setUpInstalling();
