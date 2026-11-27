function reportRows(e) { let [y, m] = filterMonth.split('-').map(Number), n = new Date(y, m, 0).getDate(); return Array.from({ length: n }, (_, i) => { let date = filterMonth + '-' + String(i + 1).padStart(2, '0'); return { date, ...daily(e, date) }; }); }
function hoursTotals(rows){return rows.reduce((s,r)=>({worked:s.worked+r.worked,planned:s.planned+(r.date<=today()?r.planned:0),extra:s.extra+r.extra,negative:s.negative+r.negative}),{worked:0,planned:0,extra:0,negative:0});}
function reportDayTotals(rows){
    const valid=rows.filter(r=>r.date<=today() && !['Pré-admissão','Futuro','Ponto inconsistente'].includes(r.status));
    const worked=valid.filter(r=>r.entry&&r.exit&&clockSeconds(r.exit)>clockSeconds(r.entry));
    return {days:worked.length, complete:worked.filter(r=>['Jornada cumprida','Hora extra'].includes(r.status)).length,
        absent:valid.filter(r=>r.status==='Falta').length, medical:valid.filter(r=>r.status==='Atestado').length};
}
function reportDaySummary(rr){
    const t=reportDayTotals(rr);
    const metrics=[['Dias trabalhados',t.days],['Jornadas cumpridas',t.complete],['Faltas',t.absent],['Atestados',t.medical]];
    return `<div class="hours-summary report-days">${metrics.map(([label,value])=>`<div>${label}<strong>${value}</strong></div>`).join('')}</div>
    <p class="muted">Dias trabalhados: datas com entrada e saída válidas, mesmo com jornada incompleta. Registros de teste também contam enquanto permanecerem válidos.</p>`;
}
function reportSummary(rr){
    const t=hoursTotals(rr),balance=t.extra-t.negative;
    return reportDaySummary(rr)+`<div class="hours-summary"><div>Horas previstas até hoje<strong>${hm(t.planned)}</strong></div><div>Horas trabalhadas<strong>${hm(t.worked)}</strong></div><div>Extras apuradas<strong class="credit">${hm(t.extra)}</strong></div><div>Horas negativas<strong class="debit">${hm(t.negative)}</strong></div><div>Saldo indicativo do mês<strong class="${balance<0?'debit':'credit'}">${balance>0?'+':''}${hm(balance)}</strong></div></div>`;
}
function reportControls(){return `<div class="card no-print"><div class="formgrid"><label>Funcionário<select onchange="filterEmp=this.value;render()">${opts(data.employees,filterEmp)}</select></label><label>Mês<input type="month" value="${filterMonth}" onchange="filterMonth=this.value;render()"></label><div class="toolbar"><button onclick="window.print()">Imprimir / PDF</button><button class="secondary" onclick="exportCSV()">Exportar CSV</button></div></div></div>`;}
function reportLine(r){return tr([r.date,r.entry||'—',r.exit||'—',hm(r.planned),hm(r.worked),hourCredit(r.extra),hourDebit(r.negative),tag(r.status)+(r.late?' '+tag('Atraso '+hm(r.late)):''),esc(r.a?.justificativa||'—')]);}
function reports(){
    if(!data.employees.some(e=>e.id===filterEmp))filterEmp=data.employees[0]?.id||'';
    const e=data.employees.find(e=>e.id===filterEmp);
    if(!e)return '<div class="card">Cadastre funcionários primeiro.</div>';
    const rr=reportRows(e);
    return reportControls()+`<div class="card"><h2>STARKER GOTT ENGENHARIA LTDA — Espelho de ponto</h2><p><b>${esc(e.nome)}</b> | Matrícula ${esc(e.matricula)} | ${esc(filterMonth)}<br>Jornada: ${esc(name('jobs',e.jornada))} | Intervalo pré-assinalado conforme jornada diária</p>${reportSummary(rr)}${table(['Data','Entrada','Saída','Previstas','Trabalhadas','Extras','Negativas','Situação','Ajuste'],rr.map(reportLine))}<p class="muted">Saldo indicativo, sujeito a conferência e regras de compensação. Pontos incompletos e abonos parciais exigem revisão. Não há transferência automática entre meses.</p><p class="print-sign" style="margin-top:45px">________________________ Funcionário &nbsp;&nbsp;&nbsp; ________________________ Empresa</p><p class="muted">Relatório auxiliar de frequência — não certificado como REP-P.</p></div>`;
}
function exportCSV(){
    const e=data.employees.find(e=>e.id===filterEmp),q=x=>'"'+String(x??'').replace(/"/g,'""')+'"';
    const rr=reportRows(e),t=hoursTotals(rr),days=reportDayTotals(rr);
    const rows=[['Data','Entrada','Saída','Previstas','Trabalhadas','Extras','Negativas','Situação','Atraso','Justificativa'],...rr.map(r=>[r.date,r.entry,r.exit,hm(r.planned),hm(r.worked),hm(r.extra),hm(r.negative),r.status,hm(r.late),r.a?.justificativa]),['TOTAL','','',hm(t.planned),hm(t.worked),hm(t.extra),hm(t.negative),'Saldo indicativo '+hm(t.extra-t.negative)]];
    rows.push([],['Dias trabalhados',days.days],['Jornadas cumpridas',days.complete],['Faltas',days.absent],['Atestados',days.medical]);
    download(new Blob(['\ufeff'+rows.map(r=>r.map(q).join(';')).join('\n')],{type:'text/csv;charset=utf-8'}),'espelho-'+e.matricula+'-'+filterMonth+'.csv');
}
function closing() { return `<div class="card"><h2>Fechamento mensal</h2><label>Mês<input type="month" value="${filterMonth}" onchange="filterMonth=this.value;render()"></label><p>Estado: ${tag(data.closed.find(c => c.mes === filterMonth)?.status || 'Aberto')}</p><div class="toolbar"><button onclick="closeMonth('Fechado')">Fechar mês</button><button class="secondary" onclick="closeMonth('Aberto')">Reabrir mês</button></div><p class="muted">O fechamento protege os ajustes administrativos. Marcações originais continuam preservadas.</p></div>`; }
async function closeMonth(status) { if (!confirm(status + ' — confirmar?'))
    return; try {
    await mutate('closed', { id: filterMonth, mes: filterMonth, status, author: session.nome, created: new Date().toISOString() });
    render();
}
catch (e) {
    toast(e.message);
} }
