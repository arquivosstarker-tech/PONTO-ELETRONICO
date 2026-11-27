$('loginHint').textContent = '';
if ('serviceWorker' in navigator && window.isSecureContext)
    navigator.serviceWorker.register('./sw.js').catch(() => { $('loginHint').textContent='Cache offline indisponível neste navegador.'; });

// Refresh once when a new offline version takes control; keep IndexedDB intact.
if ('serviceWorker' in navigator && window.isSecureContext) {
    let previousController = navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (previousController && !session && !$('login').classList.contains('hidden')) location.reload();
        previousController = navigator.serviceWorker.controller;
    });
}
