const pendingDeletes = new Set();
function cadastroActions(collection, x, extra = '') {
    const edit = `<button type="button" class="secondary" onclick="edit('${esc(x.id)}')">Editar</button>`;
    const del = `<button type="button" class="danger" onclick="deleteCadastro('${collection}','${esc(x.id)}',this)">Excluir</button>`;
    return `<div class="toolbar">${edit}${extra}${del}</div>`;
}
async function deleteCadastro(collection, key, btn) {
    if (session?.role !== 'admin' || pendingDeletes.has(collection+key)) return;
    const x = data[collection]?.find(v => v.id === key);
    if (!x) return;
    const warning = collection === 'holidays' ? '\nA exclusão pode alterar a frequência de datas anteriores.' : '';
    if (!confirm(`Excluir ${x.nome}?${warning}\nCadastros protegidos não serão removidos.`)) return;
    pendingDeletes.add(collection+key); btn.disabled = true; btn.textContent = 'Excluindo…';
    try {
        await request('deleteCadastro', {collection, id:key});
        removeSaved(collection,key);
        if (editing === key) editing = '';
        if (collection === 'employees' && filterEmp === key) filterEmp = '';
        if (collection === 'teams' || collection === 'locations') teamDraft = null;
        render(); toast('Cadastro excluído.');
    } catch(e) { toast(e.message); }
    finally { pendingDeletes.delete(collection+key); btn.disabled=false; btn.textContent='Excluir'; }
}
