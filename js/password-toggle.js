function setPasswordVisible(visible){
    const input=document.getElementById('pass');
    const btn=document.getElementById('togglePassword');
    input.type=visible?'text':'password';
    const label=visible?'Ocultar senha':'Mostrar senha';
    btn.setAttribute('aria-label',label);
    btn.setAttribute('aria-pressed',String(visible));
    btn.title=label;
    btn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>'+(visible?'<path d="M3 3l18 18"/>':'')+'</svg>';
}
document.getElementById('togglePassword').addEventListener('click',()=>{
    setPasswordVisible(document.getElementById('pass').type==='password');
});
setPasswordVisible(false);
