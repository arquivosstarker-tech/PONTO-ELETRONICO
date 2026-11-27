let employeeFilter = 'active';
function visibleCadastros() {
    const rows = data[page].filter(x => !x.excluido);
    if (page !== 'employees' || employeeFilter === 'all') return rows;
    return rows.filter(x => (x.ativo === 'Sim') === (employeeFilter === 'active'));
}
function employeeFilters() {
    if (page !== 'employees') return '';
    const options = [['active','Ativos'],['inactive','Inativos'],['all','Todos']];
    return `<div class="toolbar employee-filter">${options.map(([k,l]) =>
        `<button class="${employeeFilter === k ? '' : 'secondary'}" onclick="employeeFilter='${k}';render()">${l}</button>`).join('')}</div>`;
}
function statusButton(x) {
    const active = x.ativo === 'Sim';
    return `<button class="${active ? 'dark' : 'reactivate'}" onclick="toggleEmployee('${esc(x.id)}')">${active ? 'Desativar' : 'Reativar'}</button>`;
}
function preserveEmployeeStatus(obj) {
    const old = data.employees.find(e => e.id === obj.id);
    if (!old) return obj;
    const history = [...(old.statusHistory || [])];
    if (old.ativo !== obj.ativo) history.push({ data: today(), ativo: obj.ativo });
    return {...old, ...obj, statusHistory: history};
}
async function toggleEmployee(k) {
    if (session?.role !== 'admin') return;
    const old = data.employees.find(e => e.id === k && !e.excluido);
    if (!old) return;
    const active = old.ativo === 'Sim';
    if (!confirm(`${active ? 'Desativar' : 'Reativar'} ${old.nome}? O histórico será mantido.`)) return;
    try {
        await mutate('employees', preserveEmployeeStatus({...old, ativo: active ? 'Não' : 'Sim'}));
        editing = '';
        render();
        toast(active ? 'Funcionário desativado.' : 'Funcionário reativado.');
    } catch(e) { toast(e.message); }
}
function employedOn(e, d) {
    const history = e.statusHistory || [];
    if (!history.length) return e.ativo === 'Sim' || !!e.excluido;
    let active = history[0].ativo !== 'Sim';
    for (const item of history) if (item.data <= d) active = item.ativo === 'Sim';
    return active;
}
