function dayPlan(e,d){
    const j=data.jobs.find(x=>x.id===e.jornada);
    const schedule=daySchedule(j,new Date(d+'T12:00:00').getDay());
    const valid=!!j && (!schedule.ativo || (min(schedule.saida)-min(schedule.entrada)>Number(schedule.intervalo)));
    const planned=valid && expected(e,d)?min(schedule.saida)-min(schedule.entrada)-Number(schedule.intervalo):0;
    return {...schedule,valid,planned};
}
function clockSeconds(t){const [h,m,s=0]=t.split(':').map(Number);return h*3600+m*60+s;}
function dayMarks(e,d){
    const r=data.records.filter(x=>x.employee===e.id&&x.data===d).sort((a,b)=>a.hora.localeCompare(b.hora));
    const a=data.adjustments.filter(x=>x.employee===e.id&&x.data===d).at(-1);
    return {r,a,entry:a?.entrada||r.find(x=>x.tipo==='Entrada')?.hora||'',exit:a?.saida||r.filter(x=>x.tipo==='Saída').at(-1)?.hora||''};
}
function dayStatus(e,d,p,m,worked){
    const {entry,exit,a}=m;
    if(a&&a.motivo!=='Correção de marcação')return a.motivo;
    if(d>today())return 'Futuro';
    if(e.admissao&&d<e.admissao)return 'Pré-admissão';
    if(!employedOn(e,d)&&!entry&&!exit)return 'Inativo';
    if(!p.valid)return 'Jornada não configurada';
    if(entry&&exit){
        if(clockSeconds(exit)<clockSeconds(entry))return 'Ponto inconsistente';
        return worked>p.planned?'Hora extra':worked<p.planned?'Jornada incompleta':'Jornada cumprida';
    }
    const ended=d<today()||(d===today()&&min(now())>=min(p.saida));
    if(entry||exit)return entry&&!exit&&!ended?'Trabalhando':'Ponto incompleto';
    if(holiday(d))return 'Feriado';
    if(!p.planned)return 'Folga';
    if(ended)return 'Falta';
    return min(now())>min(p.entrada)?'Aguardando entrada (atraso)':'Aguardando entrada';
}
function daily(e,d){
    const p=dayPlan(e,d),m=dayMarks(e,d),{entry,exit,a,r}=m;
    const complete=!!(entry&&exit&&clockSeconds(exit)>=clockSeconds(entry));
    const gross=complete?Math.floor((clockSeconds(exit)-clockSeconds(entry))/60):0;
    const worked=complete?Math.max(0,gross-(p.planned?Number(p.intervalo):0)):0;
    const status=dayStatus(e,d,p,m,worked);
    const justified=['Atestado','Abono integral','Falta justificada','Férias','Afastamento','Folga compensatória'].includes(status);
    const eligible=p.valid&&d<=today()&&(!e.admissao||d>=e.admissao)&&employedOn(e,d);
    const review=!eligible||status==='Abono parcial'||(justified&&!!(entry||exit));
    const extra=!review&&!justified&&complete?Math.max(0,worked-p.planned):0;
    const negative=!review&&!justified&&(complete||status==='Falta')?Math.max(0,p.planned-worked):0;
    const late=entry&&p.planned?Math.max(0,min(entry)-min(p.entrada)):0;
    return {entry,exit,worked,gross,planned:p.planned,extra,negative,late,status,review,
        alert:r.some(x=>x.geo!=='Dentro da área'),original:r.map(x=>x.tipo+' '+x.hora).join(' / '),a};
}
function tag(s){
    const good=['Trabalhado','Trabalhando','Jornada cumprida','Dentro da área','Sim'];
    const bad=['Falta','Fora da área','Ponto inconsistente'];
    const cls=good.includes(s)?'ok':bad.includes(s)?'bad':s==='Hora extra'?'hours-credit':'warn';
    return `<span class="tag ${cls}">${esc(s)}</span>`;
}
function table(headers, rows) { return `<div class="scroll"><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('') || '<tr><td colspan="99">Nenhum registro encontrado.</td></tr>'}</tbody></table></div>`; }
function tr(a) { return '<tr>' + a.map(x => `<td>${x}</td>`).join('') + '</tr>'; }
