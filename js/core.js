'use strict';
const $ = id => document.getElementById(id), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), id = () => crypto.randomUUID?.() || Date.now() + '-' + Math.random(), today = () => new Date().toLocaleDateString('sv-SE'), month = () => today().slice(0, 7), now = () => new Date().toLocaleTimeString('pt-BR', { hour12: false }), opts = (arr, v) => arr.map(x => `<option value="${esc(x.id)}" ${x.id === v ? 'selected' : ''}>${esc(x.nome)}</option>`).join(''), field = (n, l, t = 'text', v = '', req = true) => `<label>${l}<input name="${n}" type="${t}" value="${esc(v)}" ${req ? 'required' : ''}></label>`, select = (n, l, a, v) => `<label>${l}<select name="${n}">${opts(a, v)}</select></label>`;
let api = GOOGLE_SHEETS_URL, session = null, page = '', data, editing = '', current = null, stream = null, folder = null, filterMonth = month(), filterEmp = '', filterDay = today();
const seed = () => ({ employees: [], teams: [], jobs: [], locations: [], users: [], records: [], adjustments: [], holidays: [], closed: [] });
function toast(s) { $('toast').textContent = s; $('toast').classList.remove('hidden'); clearTimeout(toast.timer); toast.timer = setTimeout(() => $('toast').classList.add('hidden'), 4500); }
async function request(action, payload = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);
    try {
        const r = await fetch(api, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify({action, token:session?.token, ...payload}), signal:controller.signal});
        if (!r.ok) throw Error('Google Sheets: HTTP '+r.status);
        const raw = await r.text();
        let j;
        try { j=JSON.parse(raw); } catch { throw Error('Resposta invalida do Google. Confira a implantacao do aplicativo Web.'); }
        if (!j.ok) throw Error(j.error || 'Erro de comunicação');
        return j.data;
    } catch(e) {
        if(e.name==='AbortError') throw Object.assign(Error('Google Sheets demorou a responder. Tente novamente.'),{networkFailure:true});
        if(e instanceof TypeError) throw Object.assign(Error('Não foi possível conectar ao Google Sheets. Confira internet e permissões da implantação.'),{networkFailure:true});
        throw e;
    } finally { clearTimeout(timer); }
}
function localSave() { localStorage.setItem('starker-demo', JSON.stringify(data)); }
async function load() {
    const revision = localRevision;
    const fresh = api ? await request('load') : JSON.parse(localStorage.getItem('starker-demo') || 'null') || seed();
    if(revision === localRevision) { data=fresh; cleanLegacyExamples(); if(session?.role==='operador')await restorePending(); }
}
async function mutate(collection, item) {
    const saved = api ? await request('save', {collection, item}) : item;
    if(api && (!saved || typeof saved !== 'object' || saved.id !== item.id)) {
        await load(); // compatibility with old API until deployment is updated
        const confirmed=data[collection]?.find(x=>x.id===item.id);
        if(!confirmed)throw Error('Gravação não confirmada pelo Google Planilhas. Atualize os dados ou tente novamente.');
        return confirmed;
    }
    mergeSaved(collection, saved);
    if(!api) localSave();
    return saved;
}
const legacySeed = () => ({ employees: [{ id: 'e1', nome: 'Funcionário Exemplo', matricula: '001', cargo: 'Auxiliar de manutenção', equipe: 't1', jornada: 'j1', admissao: '2026-01-01', ativo: 'Sim' }, { id: 'e2', nome: 'Encarregado Exemplo', matricula: '002', cargo: 'Encarregado', equipe: 't1', jornada: 'j1', admissao: '2026-01-01', ativo: 'Sim' }], teams: [{ id: 't1', nome: 'Equipe 01', local: 'l1' }], jobs: [{ id: 'j1', nome: '44 horas semanais', dias: '1,2,3,4,5', entrada: '07:00', saida: '17:00', sexta: '16:00', intervalo: '60' }], locations: [{ id: 'l1', nome: 'Local exemplo', lat: '', lng: '', raio: '150' }], users: [{ id: 'u1', nome: 'Encarregado Exemplo', login: 'encarregado', role: 'operador', equipe: 't1', employee: 'e2' }], records: [], adjustments: [], holidays: [], closed: [] });
function cleanLegacyExamples() {
    if (api || localStorage.getItem('starker-clean-v3'))
        return;
    const old = legacySeed();
    if (['employees', 'teams', 'jobs', 'locations', 'users', 'records', 'adjustments', 'holidays', 'closed'].every(k => JSON.stringify(data[k]) === JSON.stringify(old[k]))) {
        for (const key of ['employees', 'teams', 'jobs', 'locations', 'users']) {
            data[key] = data[key].filter(x => !old[key].some(y => JSON.stringify(y) === JSON.stringify(x)));
        }
        localSave();
    }
    localStorage.setItem('starker-clean-v3', '1');
}
