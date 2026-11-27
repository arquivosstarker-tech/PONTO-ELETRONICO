let installPrompt=null;
const installedApp=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function updateInstallButtons(){
    document.querySelectorAll('.install-app-btn').forEach(b=>b.hidden=installedApp());
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;updateInstallButtons();});
window.addEventListener('appinstalled',()=>{installPrompt=null;updateInstallButtons();});
matchMedia('(display-mode: standalone)').addEventListener('change',updateInstallButtons);
async function installStarker(){
    if(installedApp())return toast('Aplicativo já aberto em modo instalado.');
    if(installPrompt){
        const prompt=installPrompt;installPrompt=null;
        try{await prompt.prompt();await prompt.userChoice;return;}
        catch(e){console.warn('Instalação indisponível',e);}
    }
    $('installHelp').showModal();
}
updateInstallButtons();
