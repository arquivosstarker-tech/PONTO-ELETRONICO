let modalLocationId = '';
function teamLocationManager(x) {
    const rows = data.locations.map(l => teamLocationRow(l,x)).join('');
    return `<div class="team-location-list">${rows || '<p class="muted">Nenhum local cadastrado.</p>'}</div>`;
}
function teamLocationRow(l,x) {
    const k=esc(l.id), active=l.ativo!=='Não';
    const checked=active && teamLocationIds(x).includes(l.id);
    return `<div class="team-location-row" data-location="${k}">
      <label><input type="checkbox" name="locais" value="${k}" ${checked?'checked':''} ${active?'':'disabled'} onchange="refreshDefault()">
      <span>${esc(l.nome)} <small>${active?'Ativo':'Inativo'} · ${esc(l.raio)} m · ${k.slice(-6)}</small></span></label>
      <div class="toolbar">
        <button type="button" class="secondary" onclick="openTeamLocation(this.closest('[data-location]').dataset.location)">Editar</button>
        <button type="button" class="dark" onclick="changeTeamLocation(this,false)">${active?'Desativar':'Reativar'}</button>
        <button type="button" class="danger" onclick="changeTeamLocation(this,true)">Excluir</button>
      </div></div>`;
}
function openTeamLocation(k='') {
    teamDraft=teamFormData(); locationModal=true; modalLocationId=k;
    const x=data.locations.find(l=>l.id===k)||{};
    $('workDialog').innerHTML=`<h2>${k?'Editar':'Novo'} local de trabalho</h2><form onsubmit="guardSubmit(event, saveWorkplace)">${locationFields(x)}<div class="toolbar"><button>Salvar local</button><button type="button" class="secondary" onclick="closeWorkDialog()">Cancelar</button></div></form>`;
    $('workDialog').showModal();
}
function finishTeamLocation(x, created) {
    if(created && !teamDraft.locais.includes(x.id)) teamDraft.locais.push(x.id);
    teamDraft.local=teamDraft.local||x.id;
    $('workDialog').close(); locationModal=false; modalLocationId='';
}
function normalizeTeamDraft() {
    const allowed=new Set(activeLocations().map(l=>l.id));
    teamDraft.locais=teamDraft.locais.filter(k=>allowed.has(k));
    if(!teamDraft.locais.includes(teamDraft.local)) teamDraft.local=teamDraft.locais[0]||'';
}
async function changeTeamLocation(btn, deleting) {
    const k=btn.closest('[data-location]').dataset.location;
    const x=data.locations.find(l=>l.id===k);
    if(!x || session?.role!=='admin')return;
    const action=deleting?'Excluir':x.ativo==='Não'?'Reativar':'Desativar';
    if(!confirm(`${action} ${x.nome}? Registros históricos serão preservados.`))return;
    const form=$('teamForm'); if(busyForms.has(form))return;
    busyForms.add(form); const buttons=[...form.querySelectorAll('button')];
    buttons.forEach(b=>b.disabled=true);
    try {
        if(deleting){await request('deleteCadastro',{collection:'locations',id:k});removeSaved('locations',k);}
        else await mutate('locations',{...x,ativo:x.ativo==='Não'?'Sim':'Não'});
        if($('teamForm')===form){teamDraft=teamFormData();normalizeTeamDraft();render();teamDraft=null;}
        toast('Local atualizado.');
    }catch(e){toast(e.message);}
    finally{busyForms.delete(form);buttons.forEach(b=>b.disabled=false);}
}
