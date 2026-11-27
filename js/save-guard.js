// Keep one submission per form and reuse its ID on uncertain network failures.
const busyForms = new WeakSet();
function formRecordId(e) {
    const f = e.target;
    return f.dataset.recordId || (f.dataset.recordId = id());
}
async function guardSubmit(e, handler) {
    e.preventDefault();
    const form = e.target;
    if(busyForms.has(form)) return;
    busyForms.add(form);
    const buttons = [...form.querySelectorAll('button')].map(b => [b,b.disabled,b.textContent]);
    buttons.forEach(([b]) => { b.disabled=true; });
    const submit = buttons.find(([b]) => b.type === 'submit');
    if(submit) submit[0].textContent='Salvando…';
    try { await handler(e); }
    catch(err) { toast(err.message); }
    finally {
        busyForms.delete(form);
        buttons.forEach(([b,disabled,text]) => {b.disabled=disabled;b.textContent=text;});
    }
}
let localRevision=0;
function mergeSaved(collection, item) {
    localRevision++;
    const list=data[collection], index=list.findIndex(x=>x.id===item.id);
    if(index<0) list.push(item); else list[index]=item;
}
function removeSaved(collection, k) {
    localRevision++;
    data[collection]=data[collection].filter(x=>x.id!==k);
}
async function refreshData(btn) {
    if(busyRefresh || !session) return;
    busyRefresh=true; btn.disabled=true; btn.textContent='Atualizando…';
    try { await load(); render(); toast('Dados atualizados.'); }
    catch(e) { toast(e.message); }
    finally {busyRefresh=false;btn.disabled=false;btn.textContent='Atualizar dados';}
}
let busyRefresh=false;
