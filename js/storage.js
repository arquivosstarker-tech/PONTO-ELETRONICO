let syncing=false;
async function syncPending(quiet=false){
    if(syncing||session?.role!=='operador')return;
    if(!navigator.onLine){await updateConnection();if(!quiet)toast('Sem internet. Registros preservados.');return;}
    syncing=true;
    try{
        if(offlineMode||!session.token||Date.now()-lastServerContact>5*3600000)await renewOperator();
        await sendPending(quiet);
    }catch(e){
        if(e.networkFailure)offlineMode=true;
        if(!quiet||!e.networkFailure)toast('Registros preservados: '+e.message);
    }finally{syncing=false;await updateConnection();}
}
async function sendPending(quiet){
    const pending=(await all('pending')).filter(ownsPending).sort((a,b)=>(a.data+a.hora).localeCompare(b.data+b.hora));
    let count=0;
    for(const r of pending){
        let saved;
        try{saved=await request('punch',{item:r});}
        catch(e){if(/Sessão expirada/.test(e.message)){await renewOperator();saved=await request('punch',{item:r});}else throw e;}
        if(saved?.id!==r.id)throw Error('Envio não confirmado. Registro mantido.');
        mergeSaved('records',saved);await remove('pending',r.id);count++;
    }
    if(count&&['punch','history'].includes(page)&&!$('capture').open)render();
    if(count)toast(count+' registro(s) sincronizado(s).');
    else if(!quiet)toast('Nenhum registro pendente.');
}
function storage() { return `<div class="card"><h2>Fotografias locais</h2><p>As fotografias são armazenadas no banco interno do navegador. Nenhuma imagem é enviada ao Google Sheets.</p><p id="folderLabel" class="muted">${folder ? 'Pasta: ' + esc(folder.name) : 'Pasta externa não selecionada'}</p><div class="toolbar"><button onclick="pickFolder()">Selecionar pasta</button><button class="secondary" onclick="exportPhotos()">Exportar backup de fotos</button></div><p class="muted">A pasta externa depende da compatibilidade do navegador. Não limpe os dados do aplicativo sem fazer backup.</p></div>`; }
async function pickFolder() { try {
    if (!window.showDirectoryPicker)
        throw Error('Este navegador não permite escolher pasta. Use o armazenamento interno e exporte o backup.');
    folder = await window.showDirectoryPicker({ mode: 'readwrite' });
    render();
}
catch (e) {
    toast(e.message);
} }
function download(blob, n) { let a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); }
async function exportPhotos() { let photos = (await all('photos')).filter(p => teamEmployees().some(e => e.id === p.rec.employee)); if (!photos.length)
    return toast('Sem fotos locais.'); let out = []; for (let p of photos) {
    let b64 = await new Promise(r => { let f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(p.blob); });
    out.push({ registro: p.rec, imagem: b64 });
} download(new Blob([JSON.stringify(out)], { type: 'application/json' }), 'backup-fotos-' + today() + '.json'); toast('Backup exportado. Contém dados pessoais; proteja o arquivo.'); }
