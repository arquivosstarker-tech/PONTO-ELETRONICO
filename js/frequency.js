function history() { return `<div class="card">${table(['Funcionário', 'Data', 'Hora', 'Tipo', 'GPS'], data.records.slice().reverse().map(r => tr([esc(name('employees', r.employee)), esc(r.data), esc(r.hora), esc(r.tipo), tag(r.geo)+(r.pendingLocal?' '+tag('Pendente de envio'):'')])))}</div>`; }
const frequencyHeaders=['Funcionário','Equipe','Entrada','Saída','Previstas','Trabalhadas','Extras','Negativas','Situação','GPS'];
function frequencyRow(e,date){
    const d=daily(e,date);
    return tr([esc(e.nome),esc(name('teams',e.equipe)),d.entry||'—',d.exit||'—',hm(d.planned),hm(d.worked),
        hourCredit(d.extra),hourDebit(d.negative),tag(d.status)+(d.late?' '+tag('Atraso '+hm(d.late)):''),d.alert?tag('Verificar'):'—']);
}
function hourCredit(n){return n?`<strong class="credit">+${hm(n)}</strong>`:'—';}
function hourDebit(n){return n?`<strong class="debit">-${hm(n)}</strong>`:'—';}
function frequency(){
    const es=data.employees.filter(e=>employedOn(e,filterDay)||data.records.some(r=>r.employee===e.id&&r.data===filterDay));
    return `<div class="card"><label>Data<input type="date" value="${filterDay}" onchange="filterDay=this.value;render()"></label>${table(frequencyHeaders,es.map(e=>frequencyRow(e,filterDay)))}</div>`;
}
function adjustments() { return legacyClosedNotice()+`<div class="card"><h2>Novo ajuste (registro original preservado)</h2><form class="formgrid" onsubmit="guardSubmit(event, saveAdjustment)">${select('employee', 'Funcionário', data.employees.filter(e => !e.excluido))}${field('data', 'Data', 'date', today())}${select('motivo', 'Motivo', ['Atestado', 'Abono integral', 'Abono parcial', 'Falta justificada', 'Férias', 'Afastamento', 'Folga compensatória', 'Correção de marcação'].map(x => ({ id: x, nome: x })))}${field('entrada', 'Entrada corrigida', 'time', '', false)}${field('saida', 'Saída corrigida', 'time', '', false)}${field('justificativa', 'Justificativa')}<button>Registrar ajuste</button></form></div><div class="card">${table(['Funcionário', 'Data', 'Motivo', 'Justificativa', 'Responsável'], data.adjustments.slice().reverse().map(a => tr([esc(name('employees', a.employee)), esc(a.data), esc(a.motivo), esc(a.justificativa), esc(a.author)])))}</div>`; }
async function saveAdjustment(e) { e.preventDefault(); let a = Object.fromEntries(new FormData(e.target)); if (data.closed.some(c => c.mes === a.data.slice(0, 7) && c.status === 'Fechado'))
    return toast('Mês fechado. Reabra antes de ajustar.'); try {
    await mutate('adjustments', { ...a, id: formRecordId(e), author: session.nome, created: new Date().toISOString() });
    render();
    toast('Ajuste registrado');
}
catch (e) {
    toast(e.message);
} }
