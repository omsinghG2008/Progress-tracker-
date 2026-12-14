// Install button handling.
const fab = document.querySelector('#installFab');
const box = document.querySelector('#installBox');
const HIDE_KEY = 'execLedgerHideInstall';
let promptEvent = null;

export const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
export const cornerHidden = () => Boolean(localStorage.getItem(HIDE_KEY));

export function setCorner(show) {
  if (show) localStorage.removeItem(HIDE_KEY);
  else localStorage.setItem(HIDE_KEY, '1');
  fab.hidden = Boolean(installed) || !show;
  document.dispatchEvent(new Event('cornerchange'));
}

fab.hidden = Boolean(installed) || cornerHidden();

export function showInstall() {
  box.returnValue = '';
  box.showModal();
}

fab.onclick = showInstall;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); promptEvent = e; });
addEventListener('appinstalled', () => { fab.hidden = true; });

box.addEventListener('close', () => {
  if (box.returnValue === 'hide') {
    setCorner(false);
  }
  if (box.returnValue === 'install' && promptEvent) {
    promptEvent.prompt();
    promptEvent = null;
  }
});
