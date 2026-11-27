// Offline access is limited to a previously authenticated operator on this device.
let offlineMode=false, onlinePassword=null, offlineExpiry=0, lastServerContact=0;
const OFFLINE_TTL=72*3600000;
async function setting(key){
    const d=await db(); return new Promise((resolve,reject)=>{
        const r=d.transaction('settings').objectStore('settings').get(key);
        r.onsuccess=()=>{d.close();resolve(r.result);};
        r.onerror=()=>{d.close();reject(r.error);};
    });
}
async function passwordKey(password,salt){
    const enc=new TextEncoder();
    const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);
    const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:new Uint8Array(salt),iterations:600000,hash:'SHA-256'},key,256);
    return Array.from(new Uint8Array(bits)).map(x=>x.toString(16).padStart(2,'0')).join('');
}
async function cacheOperator(login,password){
    if(session.role!=='operador')return;
    const salt=Array.from(crypto.getRandomValues(new Uint8Array(16)));
    const {token,initialData,...profile}=session;
    const snapshot={...data,users:[]};
    offlineExpiry=Date.now()+OFFLINE_TTL;
    await store('settings',{login,profile,salt,verifier:await passwordKey(password,salt),snapshot,expires:offlineExpiry,verified:Date.now()},'offline-account');
    navigator.storage?.persist?.().catch(()=>{});
}
async function offlineLogin(login,password){
    const c=await setting('offline-account');
    if(!c||c.login!==login||Date.now()>c.expires||Date.now()<c.verified-60000)
        throw Error('Acesso offline indisponível ou vencido. Conecte à internet.');
    if(await passwordKey(password,c.salt)!==c.verifier)throw Error('Credenciais offline inválidas.');
    offlineMode=true;offlineExpiry=c.expires;
    return {...c.profile,initialData:c.snapshot};
}
async function loginAccount(login,password){
    if(!navigator.onLine){onlinePassword=password;return offlineLogin(login,password);}
    try{
        const result=await request('login',{login,password,includeData:true});
        offlineMode=false;lastServerContact=Date.now();onlinePassword=result.role==='operador'?password:null;
        return result;
    }catch(e){
        if(!e.networkFailure)throw e;
        const result=await offlineLogin(login,password);onlinePassword=password;return result;
    }
}
function ownsPending(r){
    return session?.role==='operador' && (r.ownerId?r.ownerId===session.id:teamEmployees().some(e=>e.id===r.employee)&&r.encarregado===session.nome);
}
async function restorePending(){
    if(session?.role!=='operador')return;
    for(const r of (await all('pending')).filter(ownsPending)){
        if(!data.records.some(x=>x.id===r.id))mergeSaved('records',{...r,pendingLocal:true});
    }
    await updateConnection();
}
async function updateConnection(){
    if(!session)return;
    const el=$('mode');
    const connected=navigator.onLine&&!offlineMode;
    el.textContent=connected?'Online • Google Sheets':'Offline • salvo no aparelho';
    el.className='tag '+(connected?'ok':'bad');
    const badge=$('pendingCount');
    const count=session.role==='operador'?(await all('pending')).filter(ownsPending).length:0;
    badge.hidden=session.role!=='operador';badge.textContent=count+' pendente(s)';
}
async function renewOperator(){
    if(!onlinePassword)throw Error('Entre novamente com internet para sincronizar.');
    const fresh=await request('login',{login:session.login,password:onlinePassword,includeData:true});
    if(fresh.id!==session.id||fresh.role!=='operador')throw Error('Acesso alterado. Entre novamente.');
    session=fresh;data=fresh.initialData;delete session.initialData;
    offlineMode=false;lastServerContact=Date.now();
    await cacheOperator(session.login,onlinePassword);await restorePending();
}
function offlineAllowed(){
    return !offlineMode&&navigator.onLine || (offlineExpiry>Date.now());
}
async function reconnect(){
    if(session?.role!=='operador'||!navigator.onLine)return;
    await syncPending(true);
}
window.addEventListener('online',()=>{updateConnection().catch(()=>{});reconnect().catch(()=>{});});
window.addEventListener('offline',()=>{if(session?.role==='operador')offlineMode=true;updateConnection().catch(()=>{});});
window.addEventListener('focus',()=>reconnect().catch(()=>{}));
setInterval(()=>{if(session?.role==='operador'&&navigator.onLine)reconnect().catch(()=>{});},60000);
