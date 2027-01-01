/*
 * P08: what every page does on load. No storage, no requests of its own beyond
 * registering the service worker, and it never reloads a page being used.
 */
interface InstallPrompt extends Event {
  prompt(): Promise<unknown>;
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/sw.js');
}

let pending: InstallPrompt | null = null;
const buttons = () =>
  document.querySelectorAll<HTMLButtonElement>('[data-install]');
const offer = (visible: boolean) => {
  for (const button of buttons()) button.hidden = !visible;
};

window.addEventListener('beforeinstallprompt', (event) => {
  // No banner of the browser's own: installing is offered in "Acerca de".
  event.preventDefault();
  pending = event as InstallPrompt;
  offer(true);
});
window.addEventListener('appinstalled', () => {
  pending = null;
  offer(false);
});
for (const button of buttons()) {
  button.addEventListener('click', () => {
    // An event can be used only once.
    void pending?.prompt();
    pending = null;
    offer(false);
  });
}

// The year is the reader's, so it does not wait for a new deployment.
for (const node of document.querySelectorAll('[data-year]')) {
  node.textContent = String(new Date().getFullYear());
}

// A page brought back from the browser's memory would show answers again.
window.addEventListener('pageshow', (event) => {
  if (event.persisted && location.pathname.startsWith('/evaluacion')) {
    location.reload();
  }
});
