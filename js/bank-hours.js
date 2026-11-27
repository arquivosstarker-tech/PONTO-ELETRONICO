let bankYear=today().slice(0,4), bankMonth='12', bankTeam='', bankEmployee='';
function bankPeriod(){
    const start=bankYear+'-01-01', endMonth=bankYear+'-'+bankMonth;
    const [y,m]=endMonth.split('-').map(Number);
    const end=endMonth+'-'+String(new Date(y,m,0).getDate()).padStart(2,'0');
    return {start,end:end<today()?end:today()};
}
function bankDates(e,period){
    const start=e.admissao&&e.admissao>period.start?e.admissao:period.start;
    const result=[];
    for(let d=new Date(start+'T12:00:00');d.toLocaleDateString('sv-SE')<=period.end;d.setDate(d.getDate()+1)){
        const date=d.toLocaleDateString('sv-SE');
        if(employedOn(e,date))result.push({date,...daily(e,date)});
    }
    return result;
}
function bankTotals(e,period){
    const days=bankDates(e,period), t=hoursTotals(days);
    const pending=days.filter(r=>r.review||['Ponto incompleto','Ponto inconsistente','Jornada não configurada'].includes(r.status)).length;
    const folgas=days.filter(r=>r.status==='Folga compensatória').reduce((n,r)=>n+r.planned,0);
    return {...t,folgas,pending,balance:t.extra-t.negative-folgas};
}
function bankPeople(){return data.employees.filter(e=>(!bankTeam||e.equipe===bankTeam)&&(!bankEmployee||e.id===bankEmployee));}
function bankControls(){
    const years=Array.from({length: Math.max(1,+today().slice(0,4)-2020+1)},(_,i)=>String(+today().slice(0,4)-i));
    const months=Array.from({length:12},(_,i)=>({id:String(i+1).padStart(2,'0'),nome:new Date(2020,i,1).toLocaleDateString('pt-BR',{month:'long'})}));
    return `<div class="card no-print"><div class="formgrid"><label>Ano<select onchange="bankYear=this.value;render()">${opts(years.map(y=>({id:y,nome:y})),bankYear)}</select></label><label>Acumulado até<select onchange="bankMonth=this.value;render()">${opts(months,bankMonth)}</select></label><label>Equipe<select onchange="bankTeam=this.value;bankEmployee='';render()"><option value="">Todas</option>${opts(data.teams,bankTeam)}</select></label><label>Funcionário<select onchange="bankEmployee=this.value;render()"><option value="">Todos</option>${opts(data.employees.filter(e=>!bankTeam||e.equipe===bankTeam),bankEmployee)}</select></label></div><div class="toolbar"><button onclick="exportBankCSV()">Exportar CSV</button><button class="secondary" onclick="window.print()">Imprimir / PDF</button></div></div>`;
}
function bankSigned(n){return `<strong class="${n<0?'debit':'credit'}">${n>0?'+':''}${hm(n)}</strong>`;}
function bankRows(){const period=bankPeriod();return bankPeople().map(e=>({e,...bankTotals(e,period)}));}
function bankPage(){
    const rows=bankRows(), p=bankPeriod();
    const totals=rows.reduce((a,r)=>({extra:a.extra+r.extra,negative:a.negative+r.negative,folgas:a.folgas+r.folgas,balance:a.balance+r.balance}),{extra:0,negative:0,folgas:0,balance:0});
    const metrics=[['Extras apuradas',totals.extra],['Horas negativas',-totals.negative],['Folgas compensatórias',-totals.folgas],['Saldo indicativo',totals.balance]];
    return bankControls()+`<div class="card"><h2>Banco de horas — saldo indicativo</h2><p class="muted">Período: ${p.start} a ${p.end}. Saldo acumulado no ano selecionado.</p><div class="hours-summary">${metrics.map(([l,n])=>`<div>${l}${bankSigned(n)}</div>`).join('')}</div>${table(['Funcionário','Equipe','Extras','Negativas','Compensadas','Saldo','Pendências'],rows.map(r=>tr([esc(r.e.nome),esc(name('teams',r.e.equipe)),hourCredit(r.extra),hourDebit(r.negative),hourDebit(r.folgas),bankSigned(r.balance),r.pending?tag(String(r.pending)):'—']))) }<p class="muted">Apuração provisória conforme jornadas atuais. Folgas compensatórias descontam a carga prevista; conferir ajustes e regras de compensação. Não transfere saldo entre anos nem constitui crédito aprovado. Pendências não são automaticamente lançadas como horas negativas.</p></div>`;
}
function exportBankCSV(){
    const q=x=>'"'+String(x??'').replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"';
    const rows=[['Funcionário','Equipe','Extras','Negativas','Compensadas','Saldo indicativo','Pendências'],...bankRows().map(r=>[r.e.nome,name('teams',r.e.equipe),hm(r.extra),hm(r.negative),hm(r.folgas),hm(r.balance),r.pending])];
    download(new Blob(['\ufeff'+rows.map(r=>r.map(q).join(';')).join('\n')],{type:'text/csv;charset=utf-8'}),'banco-horas-'+bankYear+'-'+bankMonth+'.csv');
}

function legacyClosedNotice(){
    const closed=data.closed.filter(c=>c.status==='Fechado');
    if(!closed.length)return '';
    return `<div class="card"><h2>Competências fechadas anteriormente</h2><p class="muted">Reabra somente se precisar corrigir registros antigos.</p>${closed.map(c=>`<div class="toolbar"><span>${esc(c.mes)}</span><button class="secondary" onclick="filterMonth='${esc(c.mes)}';closeMonth('Aberto')">Reabrir para ajustes</button></div>`).join('')}</div>`;
}
