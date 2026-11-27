async function saveLocalPunch(rec,blob){
    const d=await db();
    return new Promise((resolve,reject)=>{
        const tx=d.transaction(['photos','pending'],'readwrite');
        const queue=tx.objectStore('pending');let duplicate=false;
        const check=queue.getAll();
        check.onsuccess=()=>{
            duplicate=check.result.some(r=>r.employee===rec.employee&&r.data===rec.data&&r.tipo===rec.tipo);
            if(duplicate){tx.abort();return;}
            tx.objectStore('photos').put({id:rec.id,blob,rec});queue.put(rec);
        };
        tx.oncomplete=()=>{d.close();resolve();};
        tx.onabort=tx.onerror=()=>{d.close();reject(Error(duplicate?'Esta marcação já está pendente.':'Falha ao salvar no dispositivo. Confira o espaço disponível.'));};
    });
}
function punchAlreadyExists(emp,type){
    return data.records.some(r=>r.employee===emp&&r.data===today()&&r.tipo===type);
}
