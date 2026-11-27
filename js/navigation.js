function render() { $('heading').textContent = names[page]; let h = ''; if (page === 'dashboard') {
    let es = data.employees.filter(e => e.ativo === 'Sim'), ds = es.map(e => daily(e, today()));
    h = `<div class="grid">${[['Funcionários ativos', es.length], ['Com entrada', ds.filter(x => x.entry).length], ['Sem entrada prevista', es.filter(e => expected(e, today()) && !daily(e, today()).entry).length], ['Alertas de GPS', ds.filter(x => x.alert).length]].map(([l, v]) => `<div class="card metric">${l}<strong>${v}</strong></div>`).join('')}</div><div class="card"><h2>Frequência de hoje</h2>${table(frequencyHeaders,es.map(e=>frequencyRow(e,today())))}</div>`;
}
else if (['employees', 'teams', 'users', 'jobs', 'locations', 'holidays'].includes(page))
    h = crud();
else if (page === 'punch')
    h = punch();
else if (page === 'storage')
    h = storage();
else if (page === 'history')
    h = history();
else if (page === 'frequency')
    h = frequency();
else if (page === 'adjustments')
    h = adjustments();
else if (page === 'reports')
    h = reports();
else if (page === 'bank')
    h = bankPage(); $('content').innerHTML = h; if (page === 'punch')
    updateClock(); }
