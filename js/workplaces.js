let teamDraft = null, locationModal = false, workMap = null, workCircle = null;
const activeLocations = () => data.locations.filter(l => l.ativo !== 'Não');
const teamLocationIds = t => t?.locais || (t?.local ? [t.local] : []);
const teamLocations = t => activeLocations().filter(l => teamLocationIds(t).includes(l.id));
function locationFields(x = {}) {
    return `<div class="formgrid">${field('nome','Nome da unidade / local','text',x.nome)}${field('endereco','Endereço','text',x.endereco,false)}${field('lat','Latitude','text',x.lat)}${field('lng','Longitude','text',x.lng)}${field('raio','Raio autorizado (metros)','number',x.raio || 100)}</div><div class="toolbar"><button type="button" onclick="captureWorkGPS(this)">⌖ Capturar GPS atual</button><button type="button" class="secondary" onclick="showWorkMap(this)">Selecionar no mapa</button></div><p class="muted gps-info">Informe as coordenadas ou capture a localização no próprio local.</p><div class="work-map" hidden></div>`;
}
function workplacePage() {
    const x = data.locations.find(l => l.id === editing) || {};
    return `<div class="card"><h2>${editing?'Editar':'Cadastrar'} local de trabalho</h2><form onsubmit="guardSubmit(event, saveWorkplace)">${locationFields(x)}${saveControls()}</form></div><div class="card"><h2>Locais cadastrados</h2>${table(['Unidade','Endereço','Coordenadas','Raio','Situação','Ações'],data.locations.map(l=>tr([esc(l.nome),esc(l.endereco),esc(l.lat+', '+l.lng),esc(l.raio)+' m',l.ativo==='Não'?'Inativo':'Ativo',workActions(l,'locations')])))}</div>`;
}
function saveControls() {
    return `<div class="toolbar"><button>Salvar</button>${editing?'<button type="button" class="secondary" onclick="editing=\'\';render()">Cancelar</button>':''}</div>`;
}
function workActions(x, collection) {
    const toggle = collection === 'locations' ? `<button class="dark" onclick="toggleLocation('${esc(x.id)}')">${x.ativo==='Não'?'Reativar':'Desativar'}</button>` : '';
    return cadastroActions(collection,x,toggle);
}
function teamPage() {
    const x = teamDraft || data.teams.find(t=>t.id===editing) || {};
    return `<div class="card"><h2>${editing?'Editar':'Cadastrar'} equipe</h2>
    <p class="muted">Uma unidade é um local de trabalho, não uma equipe. Preencha o nome da equipe, vincule os locais e clique em Salvar equipe.</p>
    <form id="teamForm" onsubmit="guardSubmit(event, saveTeam)">
    ${field('nome','Nome da equipe','text',x.nome)}<label>Unidades / locais de trabalho autorizados</label>
    ${teamLocationManager(x)}<button type="button" class="secondary" onclick="newTeamLocation()">+ Adicionar unidade / local</button>
    ${teamDefaultField(x)}<div class="toolbar"><button type="submit">${editing?'Salvar alterações':'Salvar equipe'}</button>
    ${editing?'<button type="button" class="secondary" onclick="cancelTeamEdit()">Cancelar</button>':''}</div>
    <p id="teamSaveStatus" role="status" aria-live="polite"></p></form></div>${teamTable()}`;
}
function teamTable(){
    const list=data.teams.map(t=>tr([esc(t.nome),esc(teamLocationIds(t).map(k=>name('locations',k)).join(', ')),esc(name('locations',t.local)),workActions(t,'teams')]));
    return `<div class="card" id="teamTable"><h2>Equipes cadastradas (${list.length})</h2>${table(['Equipe','Unidades vinculadas','Local padrão','Ações'],list)}</div>`;
}
function cancelTeamEdit(){editing='';teamDraft=null;render();}
function teamDefaultField(x){
    return `<label>Local padrão<select name="local" required>${teamDefaultOptions(x)}</select></label>`;
}
function teamDefaultOptions(x){
    return '<option value="">Selecione o local padrão</option>'+opts(teamLocations(x),x.local);
}
function teamFormData() {
    const f = new FormData($('teamForm'));
    return {nome:String(f.get('nome')||'').trim(), locais:f.getAll('locais'), local:f.get('local')};
}
function refreshDefault() {
    const x=teamFormData(), s=$('teamForm').elements.local;
    if(!x.locais.includes(x.local))x.local=x.locais.length===1?x.locais[0]:'';
    s.innerHTML=teamDefaultOptions(x);s.value=x.local;
}
async function saveTeam(e) {
    e.preventDefault(); const x=teamFormData(), status=$('teamSaveStatus');
    if(!x.nome || !x.locais.length || !x.locais.includes(x.local)){
        status.textContent='Informe o nome, selecione os locais e o local padrão.';return;
    }
    const item={...x,id:editing||formRecordId(e)};
    status.textContent='Gravando equipe no Google Planilhas…';
    try {
        await mutate('teams',item);
        if(!data.teams.some(t=>t.id===item.id))throw Error('A equipe não foi confirmada na planilha. Tente novamente.');
        if(page!=='teams'||$('teamForm')!==e.target)return;
        teamDraft=null; editing=''; render();
        $('teamSaveStatus').textContent='Equipe salva: '+x.nome;
        toast('Equipe salva com sucesso.');
    } catch(err){status.textContent=err.message;toast(err.message);}
}
function newTeamLocation() { openTeamLocation(); }
function closeWorkDialog(){
    locationModal=false; modalLocationId=''; $('workDialog').close(); teamDraft=null;
}
function validWorkLocation(x){ return x.lat.trim()!=='' && x.lng.trim()!=='' && Number.isFinite(+x.lat) && Number.isFinite(+x.lng) && Math.abs(+x.lat)<=90 && Math.abs(+x.lng)<=180 && Number.isFinite(+x.raio) && +x.raio>0; }
async function saveWorkplace(e){
    e.preventDefault(); const x=Object.fromEntries(new FormData(e.target));
    if(!validWorkLocation(x)) return toast('Informe coordenadas válidas e raio maior que zero.');
    const old=data.locations.find(l=>l.id===(locationModal?modalLocationId:editing))||{};
    x.id=old.id||formRecordId(e); x.ativo=old.ativo||'Sim';
    if(normalizedWorkName(old.nome)!==normalizedWorkName(x.nome) && data.locations.some(l=>l.id!==x.id && normalizedWorkName(l.nome)===normalizedWorkName(x.nome))) return toast('Já existe uma unidade com esse nome. Edite o cadastro existente.');
    try { await mutate('locations',x); if(locationModal){finishTeamLocation(x, !old.id);} else editing=''; render(); teamDraft=null; toast('Local salvo.'); if(page==='teams') $('teamSaveStatus').textContent='Local salvo. Para criar a equipe, informe seu nome e clique em Salvar equipe.'; } catch(err){toast(err.message);}
}
async function toggleLocation(k){
    const x=data.locations.find(l=>l.id===k); if(!x)return;
    if(!confirm('Alterar situação deste local?'))return;
    try{await mutate('locations',{...x,ativo:x.ativo==='Não'?'Sim':'Não'});render();}catch(e){toast(e.message);}
}
async function captureWorkGPS(btn){
    const f=btn.form; btn.disabled=true; const g=await gps(); btn.disabled=false;
    if(g.lat==null)return toast('GPS indisponível. Permita a localização e utilize HTTPS.');
    f.elements.lat.value=g.lat; f.elements.lng.value=g.lng;
    f.querySelector('.gps-info').textContent=`GPS capturado. Precisão estimada: ${Math.round(g.accuracy)} m.` + (g.accuracy > +f.elements.raio.value ? ' Atenção: precisão inferior à necessária para o raio escolhido. Tente novamente em área aberta.' : '');
    if(!f.querySelector('.work-map').hidden) showWorkMap(btn);
}
function showWorkMap(btn){
    const f=btn.form, el=f.querySelector('.work-map');
    if(!window.L)return toast('Mapa indisponível. Verifique a internet.');
    if(location.protocol==='file:') return localMapNotice(f);
    el.hidden=false; if(workMap)workMap.remove();
    const has=f.elements.lat.value!==''&&f.elements.lng.value!=='';
    const center=has?[+f.elements.lat.value,+f.elements.lng.value]:[-15.75,-48.28];
    workMap=L.map(el).setView(center,has?17:13);
    addWorkTiles(f);
    workCircle=null; if(has)drawWorkCircle(f,center);
    workMap.on('click',e=>{f.elements.lat.value=e.latlng.lat.toFixed(7);f.elements.lng.value=e.latlng.lng.toFixed(7);drawWorkCircle(f,e.latlng);});
    f.elements.raio.oninput=()=>{if(workCircle)workCircle.setRadius(Math.max(1,+f.elements.raio.value||1));};
}
function drawWorkCircle(f,p){
    if(workCircle)workCircle.remove();
    workCircle=L.circle(p,{radius:Math.max(1,+f.elements.raio.value||100),color:'#b78b18'}).addTo(workMap);
}

function localMapNotice(f){
    f.querySelector('.gps-info').textContent='Para carregar o mapa, abra o sistema pelo arquivo INICIAR_PONTO.bat ou pela hospedagem HTTPS. Coordenadas e GPS continuam disponíveis.';
    toast('Mapa requer abertura pelo servidor local ou HTTPS.');
}
function addWorkTiles(f){
    const layer=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
        maxZoom:19, referrerPolicy:'strict-origin-when-cross-origin',
        attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    });
    const map=workMap;
    layer.once('tileerror',()=>{
        if(workMap!==map)return;
        map.removeLayer(layer);
        f.querySelector('.gps-info').textContent='Mapa indisponível no provedor. Confira a conexão e tente novamente. Não selecione pontos sem mapa de referência.';
        map.off('click');
    });
    layer.addTo(map);
}

function normalizedWorkName(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toLowerCase();}
