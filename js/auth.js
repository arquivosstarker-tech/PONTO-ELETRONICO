$('loginForm').onsubmit = async e => {
    e.preventDefault();
    const btn = e.currentTarget.querySelector('button:not([type=button])');
    btn.disabled = true;
    btn.textContent = 'Conectando...';
    try {
        const login=$('user').value.trim(), password=$('pass').value;
        session=await loginAccount(login,password);
        await enter();
        if(session.role==='operador'&&!offlineMode){
            try{await cacheOperator(login,password);}catch(err){toast('Acesso offline não preparado: '+err.message);}
        }
        $('pass').value='';
        setPasswordVisible(false);
        if(session.role==='operador')syncPending(true);
    } catch(e) {
        session = null;
        toast(e.message);
        $('loginHint').textContent = e.message;
    } finally {
        btn.disabled = false;
        btn.textContent = 'Entrar';
    }
};
const adminNav = [['dashboard','Visão geral'],['employees','Funcionários'],['teams','Equipes'],['users','Usuários'],['jobs','Jornadas'],['locations','Locais de trabalho'],['holidays','Feriados'],['frequency','Frequência'],['adjustments','Ajustes e abonos'],['reports','Espelho de ponto'],['bank','Banco de horas']];
const opNav = [['punch','Registrar ponto'],['history','Meus registros'],['storage','Armazenamento']];
async function enter() { if(session.initialData){data=session.initialData;delete session.initialData;}else await load(); $('login').classList.add('hidden'); $('app').classList.remove('hidden'); $('who').textContent = session.nome + ' • ' + (session.role === 'admin' ? 'Administrador' : 'Encarregado'); $('mode').textContent = api ? 'Google Sheets' : 'Armazenamento local'; $('nav').innerHTML = (session.role === 'admin' ? adminNav : opNav).map(([k,l]) => menuButton(k,l)).join(''); $('logoutBtn').innerHTML=menuIcon('logout')+'<span>Sair</span>'; await restorePending(); await updateConnection(); setupMobileNav(); go(session.role === 'admin' ? 'dashboard' : 'punch'); }
function logout() { onlinePassword=null; session = null; location.reload(); }
function go(p) { page = p; editing = ''; teamDraft = null; closeMobileMenu(); document.querySelectorAll('[data-page]').forEach(b => b.classList.toggle('active', b.dataset.page === p)); render(); }
