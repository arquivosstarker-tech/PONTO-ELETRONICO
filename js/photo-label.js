function photoFilename(person, date, time, type, rid) {
    const clean = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'_').replace(/^_|_$/g,'');
    return `${clean(person).slice(0,90)||'Funcionario'}_${date}_${time.replace(/:/g,'-')}_${clean(type)}_${rid.slice(-8)}.jpg`;
}
function photoWords(ctx, text, width) {
    const lines=[]; let line='';
    for(const word of text.split(/\s+/)) {
        if(line && ctx.measureText(line+' '+word).width>width){lines.push(line);line='';}
        if(ctx.measureText(word).width>width){
            for(const ch of word){if(ctx.measureText(line+ch).width>width){lines.push(line);line='';}line+=ch;}
        }else line+=(line?' ':'')+word;
    }
    if(line)lines.push(line); return lines;
}
function drawLabeledPhoto(video, canvas, person, date, time, type) {
    const width=640, height=Math.round(width*video.videoHeight/video.videoWidth);
    const ctx=canvas.getContext('2d'); canvas.width=width;
    ctx.font='bold 24px sans-serif';
    const lines=photoWords(ctx,person,width-36);
    canvas.height=height+lines.length*30+58;
    ctx.drawImage(video,0,0,width,height);
    ctx.fillStyle='#17191d';ctx.fillRect(0,height,width,canvas.height-height);
    ctx.fillStyle='#efc779';ctx.fillRect(0,height,width,4);
    ctx.font='bold 24px sans-serif';ctx.fillStyle='#ffffff';
    lines.forEach((line,i)=>ctx.fillText(line,18,height+32+i*30));
    ctx.font='22px sans-serif';ctx.fillStyle='#efc779';
    ctx.fillText(`${date.split('-').reverse().join('/')}  ${time}  |  ${type.toUpperCase()}`,18,height+lines.length*30+30);
}
