const mobileQuery=matchMedia('(max-width: 900px)');
function setupMobileNav(){
    $('app').classList.toggle('operator-app',session.role==='operador');
    $('mobileTabs').innerHTML=session.role==='operador'?opNav.map(([k,l])=>menuButton(k,k==='punch'?'Ponto':k==='history'?'Registros':l)).join(''):'';
}
function toggleMobileMenu(){
    if($('side').classList.contains('open'))return closeMobileMenu();
    if(!mobileQuery.matches)return;
    $('side').classList.add('open');
    $('menuShade').hidden=false;
    $('mobileMenu').setAttribute('aria-expanded','true');
    document.body.classList.add('drawer-open');
    $('closeMobileMenu').focus();
}
function closeMobileMenu(){
    const wasOpen=$('side').classList.contains('open');
    $('side').classList.remove('open');
    $('menuShade').hidden=true;
    $('mobileMenu').setAttribute('aria-expanded','false');
    document.body.classList.remove('drawer-open');
    if(wasOpen&&mobileQuery.matches)$('mobileMenu').focus({preventScroll:true});
}
mobileQuery.addEventListener('change',closeMobileMenu);
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMobileMenu();});
