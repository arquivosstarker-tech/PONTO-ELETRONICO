const menuPaths={
 dashboard:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 employees:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
 teams:'<circle cx="9" cy="7" r="3"/><path d="M2 21v-3a7 7 0 0 1 14 0v3M17 4a3 3 0 0 1 0 6M19 14a5 5 0 0 1 3 5v2"/>',
 users:'<circle cx="9" cy="7" r="3"/><path d="M2 21v-3a7 7 0 0 1 12-5M17 14v8M13 18h8"/>',
 jobs:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 locations:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
 holidays:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6M17 2v6M3 11h18M8 15h2M14 15h2"/>',
 frequency:'<rect x="5" y="4" width="15" height="17" rx="2"/><path d="M9 4V2h6v2M9 10h7M9 14h7M9 18h4"/>',
 adjustments:'<path d="M13 4H4v17h17v-9M10 14l2-5 7-7 4 4-7 7-6 1Z"/>',
 reports:'<path d="M5 2h10l5 5v15H5zM14 2v6h6M8 12h9M8 16h9"/>',
 bank:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l3 2M5 4l-2 2M19 4l2 2"/>',
 punch:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6h5"/>',
 history:'<path d="M3 12a9 9 0 1 0 3-7L3 8M3 3v5h5M12 7v5l4 2"/>',
 storage:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v7h10V3M7 21v-7h10v7"/>',
 logout:'<path d="M10 3H4v18h6M9 12h12m-4-4 4 4-4 4"/>'
};
function menuIcon(k){return `<svg class="menu-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${menuPaths[k]||menuPaths.jobs}</svg>`;}
function menuButton(k,l){return `<button data-page="${k}" onclick="go('${k}')">${menuIcon(k)}<span>${l}</span></button>`;}
