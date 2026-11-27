const configs = { employees: { title: 'Funcionário', fields: [['nome', 'Nome completo'], ['matricula', 'Matrícula'], ['cargo', 'Cargo'], ['admissao', 'Admissão', 'date'], ['equipe', 'Equipe', 'teams'], ['jornada', 'Jornada', 'jobs'], ['ativo', 'Ativo', 'bool']] }, teams: { title: 'Equipe', fields: [['nome', 'Nome da equipe'], ['local', 'Local padrão', 'locations']] }, users: { title: 'Usuário', fields: [['nome', 'Nome'], ['login', 'Login'], ['password', 'Senha (nova ou alteração)', 'password'], ['role', 'Perfil', 'roles'], ['equipe', 'Equipe', 'teams'], ['employee', 'Funcionário vinculado', 'employees']] }, jobs: { title: 'Jornada', fields: [['nome', 'Nome'], ['dias', 'Dias (0=dom, 1=seg ... 6=sáb)'], ['entrada', 'Entrada', 'time'], ['saida', 'Saída', 'time'], ['sexta', 'Saída sexta (opcional)', 'time'], ['intervalo', 'Intervalo em minutos', 'number']] }, locations: { title: 'Local', fields: [['nome', 'Nome'], ['lat', 'Latitude'], ['lng', 'Longitude'], ['raio', 'Raio (metros)', 'number']] }, holidays: { title: 'Feriado/folga coletiva', fields: [['nome', 'Descrição'], ['data', 'Data', 'date']] } };
function crud() { if(page==='teams')return teamPage(); if(page==='locations')return workplacePage(); if (page === 'jobs')
    return jobPage(); let cfg = configs[page], x = data[page].find(x => x.id === editing) || {}, fields = cfg.fields.map(([n, l, t]) => { if (t === 'bool')
    return select(n, l, [{ id: 'Sim', nome: 'Sim' }, { id: 'Não', nome: 'Não' }], x[n] || 'Sim'); if (t === 'roles')
    return select(n, l, [{ id: 'operador', nome: 'Encarregado' }, { id: 'admin', nome: 'Administrador' }], x[n]); if (data[t])
    return select(n, l, data[t].filter(v => !v.excluido), x[n]); return field(n, l, t || 'text', n === 'password' ? '' : x[n] ?? ({ dias: '1,2,3,4,5', entrada: '07:00', saida: '17:00', intervalo: '60', raio: '150', admissao: today() }[n] || ''), !['sexta', 'password'].includes(n) || (!editing && n === 'password')); }).join(''); let cols = cfg.fields.filter(f => f[0] !== 'password'); return `<div class="card"><h2>${editing ? 'Editar' : 'Cadastrar'} ${cfg.title}</h2><form class="formgrid" onsubmit="guardSubmit(event, saveCrud)">${fields}<div class="toolbar"><button>Salvar</button>${editing ? '<button type="button" class="secondary" onclick="editing=\'\';render()">Cancelar</button>' : ''}</div></form></div><div class="card"><h2>Cadastros</h2>${employeeFilters()}${table([...cols.map(f => f[1]), 'Ações'], visibleCadastros().map(x => tr([...cols.map(([n, l, t]) => esc(data[t] ? name(t, x[n]) : x[n])), employeeActions(x)])))}</div>${page === 'holidays' ? `<div class="card"><h2>Feriados nacionais — ${new Date().getFullYear()}</h2>${table(['Data', 'Feriado'], national(new Date().getFullYear()).map(x => tr([x.data, esc(x.nome)])))}</div>` : ''}`; }
function edit(k) { editing = k; render(); window.scrollTo(0, 0); }
async function saveCrud(e) { e.preventDefault(); let obj = Object.fromEntries(new FormData(e.target)); obj.id = editing || formRecordId(e); if (page === 'employees') obj = preserveEmployeeStatus(obj); if (page === 'locations' && (!Number.isFinite(+obj.lat) || !Number.isFinite(+obj.lng) || Math.abs(+obj.lat) > 90 || Math.abs(+obj.lng) > 180 || +obj.raio <= 0))
    return toast('Coordenadas ou raio inválidos.'); if (page === 'users' && !obj.password && !api)
    obj.password = data.users.find(u => u.id === obj.id)?.password || ''; try {
    await mutate(page, obj);
    editing = '';
    render();
    toast('Cadastro salvo');
}
catch (e) {
    toast(e.message);
} }
function employeeActions(x) {
    return cadastroActions(page, x, page === 'employees' ? statusButton(x) : '');
}
