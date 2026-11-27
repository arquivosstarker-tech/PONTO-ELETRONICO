function teamEmployees() { return data.employees.filter(e => e.ativo === 'Sim' && e.equipe === session.equipe); }
function punchDiagnostics(team, locs, emps) {
    const issues = [];
    if (!session?.equipe) issues.push('O usuário do encarregado não está vinculado a nenhuma equipe.');
    if (session?.equipe && !team) issues.push('A equipe vinculada ao encarregado não foi encontrada na base de dados.');
    if (team && !locs.length) issues.push('A equipe não possui local de trabalho ativo/autorizado para marcação.');
    if (team && !emps.length) issues.push('Não existem funcionários ativos vinculados a esta equipe.');
    if (!issues.length) return '';
    return `<div class="card warn"><h2>Verificação da equipe</h2><ul class="issue-list">${issues.map(i=>`<li>${esc(i)}</li>`).join('')}</ul><p class="muted">Confira no administrativo: Usuários → vincular encarregado à equipe; Equipes → vincular local autorizado; Funcionários → vincular funcionários ativos à mesma equipe.</p></div>`;
}
function punchButtons(e, d) {
    if (d.exit) return `<div class="punch-status done">✔ Jornada registrada</div>`;
    const entryDisabled = d.entry ? 'disabled' : '';
    const exitDisabled = !d.entry ? 'disabled' : '';
    return `<div class="punch-actions">
      <button class="punch-btn entry" ${entryDisabled} onclick="openCamera('${esc(e.id)}','Entrada')">↪ <span>📷</span> ENTRADA</button>
      <button class="punch-btn exit" ${exitDisabled} onclick="openCamera('${esc(e.id)}','Saída')">↩ <span>📷</span> SAÍDA</button>
    </div>`;
}
function punch() {
    let team = data.teams.find(t => t.id === session.equipe);
    const locs = team ? teamLocations(team) : [];
    const emps = teamEmployees();
    const localOptions = locs.length ? opts(locs, $('workLocation')?.value || team?.local) : '<option value="">Nenhum local autorizado</option>';
    const people = emps.length ? emps.map(e => {
        let d = daily(e, today());
        return `<div class="person person-punch"><div class="avatar">${esc(e.nome.slice(0, 2).toUpperCase())}</div><div class="info"><b>${esc(e.nome)}</b><div class="muted">${d.entry ? 'Entrada ' + d.entry : 'Sem entrada'}${d.exit ? ' • Saída ' + d.exit : ''}</div></div>${data.records.some(r=>r.employee===e.id&&r.data===today()&&r.pendingLocal)?'<span class="tag warn">Pendente de envio</span>':''}${punchButtons(e, d)}</div>`;
    }).join('') : '<p class="muted">Nenhum funcionário disponível para marcação.</p>';
    return `<div class="card center"><div class="muted">${new Date().toLocaleDateString('pt-BR', { dateStyle: 'full' })}</div><div class="clock" id="liveClock"></div><div class="tag">${esc(name('teams', session.equipe) || 'Equipe não vinculada')}</div></div>
    ${punchDiagnostics(team, locs, emps)}
    <div class="card"><label>Local de serviço</label><select id="workLocation">${localOptions}</select><p class="muted">Cada marcação captura uma foto local e a localização. Divergências são sinalizadas.</p></div>
    <div class="card"><h2>Funcionários da equipe</h2>${people}</div><button class="secondary" onclick="syncPending()">Sincronizar registros pendentes</button>`;
}
function updateClock() { if ($('liveClock')) $('liveClock').textContent = now(); }
setInterval(updateClock, 1000);
async function openCamera(emp, tipo) { if(!offlineAllowed())return toast('Acesso offline vencido. Conecte à internet.'); if(punchAlreadyExists(emp,tipo))return toast('Marcação já registrada.'); if(!$('workLocation').value)return toast('Nenhum local autorizado disponível. Solicite ao administrador.'); current = { employee: emp, tipo, local: $('workLocation').value }; $('captureInfo').textContent = name('employees', emp) + ' — ' + tipo; $('cameraStatus').textContent = 'Solicitando acesso à câmera…'; $('capture').showModal(); $('snap').disabled = true; try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 } }, audio: false });
    $('video').srcObject = stream;
    await $('video').play();
    $('snap').disabled = false;
    $('cameraStatus').textContent = 'Centralize o rosto e capture.';
}
catch (e) {
    $('cameraStatus').textContent = 'Câmera indisponível. Use HTTPS e permita o acesso.';
} }
function closeCamera() { stream?.getTracks().forEach(t => t.stop()); stream = null; $('capture').close(); }
$('capture').addEventListener('cancel', closeCamera);
function db() { return new Promise((res, rej) => { let r = indexedDB.open('starker-photos', 1); r.onupgradeneeded = () => { r.result.createObjectStore('photos', { keyPath: 'id' }); r.result.createObjectStore('pending', { keyPath: 'id' }); r.result.createObjectStore('settings'); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function store(s, v, key) { let d = await db(); return new Promise((res, rej) => { let t = d.transaction(s, 'readwrite'); if (key !== undefined) t.objectStore(s).put(v, key); else t.objectStore(s).put(v); t.oncomplete = () => { d.close(); res(); }; t.onerror = () => { d.close(); rej(t.error); }; }); }
async function all(s) { let d = await db(); return new Promise((res, rej) => { let r = d.transaction(s).objectStore(s).getAll(); r.onsuccess = () => { d.close(); res(r.result); }; r.onerror = () => rej(r.error); }); }
async function remove(s, k) { let d = await db(); return new Promise((res, rej) => { let t = d.transaction(s, 'readwrite'); t.objectStore(s).delete(k); t.oncomplete = () => { d.close(); res(); }; t.onerror = () => rej(t.error); }); }
function gps() { return new Promise(resolve => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }), () => resolve({}), { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }) : resolve({})); }
function distance(a, b, c, d) { let r = Math.PI / 180, v = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 6371000 * 2 * Math.asin(Math.sqrt(v)); }
async function takePhoto() { if (!stream || !$('video').videoWidth || $('snap').disabled) return; if(!offlineAllowed())return toast('Acesso offline vencido.'); $('snap').disabled = true; $('cameraStatus').textContent = 'Obtendo GPS e salvando…'; try {
    const stamp=new Date(), markedDate=stamp.toLocaleDateString('sv-SE'), markedTime=stamp.toLocaleTimeString('pt-BR',{hour12:false});
    const person=name('employees',current.employee), cv=$('canvas');
    drawLabeledPhoto($('video'),cv,person,markedDate,markedTime,current.tipo);
    let blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',.82));
    if(!blob)throw Error('Falha na foto');
    let g = await gps(), loc = data.locations.find(l => l.id === current.local), dist = g.lat != null && loc?.lat !== '' && loc?.lat != null ? distance(g.lat, g.lng, +loc.lat, +loc.lng) : null, rid = id(), rec = { id: rid, ...current, data: markedDate, hora: markedTime, ...g, dist: dist == null ? '' : Math.round(dist), geo: dist == null ? 'GPS/local indisponível' : (g.accuracy > +loc.raio || Math.abs(dist - +loc.raio) <= g.accuracy) ? 'Baixa precisão'  : dist > +loc.raio ? 'Fora da área' : 'Dentro da área', foto: photoFilename(person,markedDate,markedTime,current.tipo,rid), encarregado: session.nome, device: localStorage.getItem('starker-device') || id() };
    localStorage.setItem('starker-device', rec.device);
    if (crypto.subtle) rec.hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))).map(b => b.toString(16).padStart(2, '0')).join('');
    rec.ownerId=session.id; rec.offlineCapture=offlineMode||!navigator.onLine;
    await saveLocalPunch(rec,blob);
    mergeSaved('records',{...rec,pendingLocal:true});
    if (folder) {
        try {
            let dir = await folder.getDirectoryHandle(rec.data.slice(0, 7), { create: true }), f = await dir.getFileHandle(rec.foto, { create: true }), w = await f.createWritable();
            await w.write(blob);
            await w.close();
        }
        catch {
            toast('Foto protegida no armazenamento interno; pasta externa indisponível.');
        }
    }
    closeCamera();
    render(); await updateConnection();
    toast('Ponto salvo no aparelho.');
    syncPending(true);
}
catch (e) {
    $('cameraStatus').textContent = e.message;
    $('snap').disabled = false;
} }
