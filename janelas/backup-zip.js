/* Meu Treino — arquivo ZIP sem compressão, com CRC32 e leitura incremental.
   Não converte vídeos para Base64; o navegador monta o ZIP a partir de Blobs.
   Formato ZIP32 STORE (compatível com leitores ZIP comuns). */
(function(global){
 'use strict';
 const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
 const CHUNK=1024*1024;
 const TABLE=new Uint32Array(256);
 for(let i=0;i<256;i++){
  let c=i;for(let n=0;n<8;n++)c=(c&1)?(0xEDB88320^(c>>>1)):(c>>>1);
  TABLE[i]=c>>>0;
 }
 function crcStep(c,data){
  for(let i=0;i<data.length;i++)c=TABLE[(c^data[i])&255]^(c>>>8);
  return c>>>0;
 }
 async function crcBlob(blob){
  let c=0xFFFFFFFF;
  for(let p=0;p<blob.size;p+=CHUNK){
   const bytes=new Uint8Array(await blob.slice(p,Math.min(p+CHUNK,blob.size)).arrayBuffer());
   c=crcStep(c,bytes);
  }
  return (c^0xFFFFFFFF)>>>0;
 }
 function head(size){return new DataView(new ArrayBuffer(size))}
 function bytes(d){return new Uint8Array(d.buffer)}
 function dosTime(date){
  const year=Math.max(1980,Math.min(2107,date.getFullYear()));
  return {time:(date.getHours()<<11)|(date.getMinutes()<<5)|(date.getSeconds()>>1),
   date:((year-1980)<<9)|((date.getMonth()+1)<<5)|date.getDate()};
 }
 function ensure(ok,message){if(!ok)throw new Error(message)}
 function textBlob(data){return new Blob([JSON.stringify(data)],{type:'application/json'})}
 function idPath(id){return 'midias/'+encodeURIComponent(id)+'.bin'}
 async function criar(armazenamento,midias,progress){
  ensure(armazenamento&&typeof armazenamento==='object'&&!Array.isArray(armazenamento),'Dados do treino inválidos');
  ensure(Array.isArray(midias),'Lista de mídias inválida');
  const valid=[],used=new Set();
  for(const item of midias){
   ensure(item&&typeof item.id==='string'&&item.id.length>0&&item.id.length<1000&&item.blob instanceof Blob,'Arquivo de mídia inválido');
   ensure(!used.has(item.id),'Arquivo de mídia duplicado: '+item.id);
   used.add(item.id);
   ensure(item.blob.size<=0xFFFFFFFF,'Uma mídia excede o limite do ZIP padrão (4 GB)');
   valid.push(item);
  }
  const filesMeta=valid.map(x=>({id:x.id,path:idPath(x.id),mime:x.blob.type||'application/octet-stream',size:x.blob.size}));
  const treino={formato:'meu-treino-backup',versao:1,geradoEm:new Date().toISOString(),
   aplicativo:'Meu Treino de Hipertrofia',armazenamento,midias:[]};
  const manifest={formato:'meu-treino-zip',versao:2,geradoEm:treino.geradoEm,midias:filesMeta};
  const entries=[{name:'treino.json',blob:textBlob(treino)},{name:'manifesto.json',blob:textBlob(manifest)},
   ...valid.map(item=>({name:idPath(item.id),blob:item.blob}))];
  ensure(entries.length<65535,'Quantidade de arquivos superior ao limite ZIP32');
  const parts=[],central=[],now=dosTime(new Date());
  let offset=0,index=0,centralSize=0;
  for(const item of entries){
   const name=encoder.encode(item.name),blob=item.blob;
   ensure(name.length<=65535,'Nome de mídia grande demais');
   const crc=await crcBlob(blob);
   if(progress)progress({stage:'preparando',done:++index,total:entries.length,name:item.name});
   ensure(offset+30+name.length+blob.size<=0xFFFFFFFF,'Backup excede 4 GB. Separe as mídias em backups menores.');
   const local=head(30);
   local.setUint32(0,0x04034B50,true);local.setUint16(4,20,true);
   local.setUint16(6,0x0800,true);local.setUint16(8,0,true);
   local.setUint16(10,now.time,true);local.setUint16(12,now.date,true);
   local.setUint32(14,crc,true);local.setUint32(18,blob.size,true);local.setUint32(22,blob.size,true);
   local.setUint16(26,name.length,true);local.setUint16(28,0,true);
   parts.push(bytes(local),name,blob);
   const dir=head(46);
   dir.setUint32(0,0x02014B50,true);dir.setUint16(4,20,true);dir.setUint16(6,20,true);
   dir.setUint16(8,0x0800,true);dir.setUint16(10,0,true);
   dir.setUint16(12,now.time,true);dir.setUint16(14,now.date,true);
   dir.setUint32(16,crc,true);dir.setUint32(20,blob.size,true);dir.setUint32(24,blob.size,true);
   dir.setUint16(28,name.length,true);dir.setUint16(30,0,true);dir.setUint16(32,0,true);
   dir.setUint16(34,0,true);dir.setUint16(36,0,true);
   dir.setUint32(38,0,true);dir.setUint32(42,offset,true);
   central.push(bytes(dir),name);
   offset+=30+name.length+blob.size;centralSize+=46+name.length;
  }
  ensure(offset+centralSize+22<=0xFFFFFFFF,'Backup ZIP excede o limite do formato ZIP32');
  const end=head(22);
  end.setUint32(0,0x06054B50,true);
  end.setUint16(8,entries.length,true);end.setUint16(10,entries.length,true);
  end.setUint32(12,centralSize,true);end.setUint32(16,offset,true);
  parts.push(...central,bytes(end));
  return {blob:new Blob(parts,{type:'application/zip'}),arquivos:valid.length};
 }
 async function ler(file,progress){
  ensure(file instanceof Blob,'Arquivo ZIP inválido');
  const n=file.size,tailLen=Math.min(n,65557);
  ensure(tailLen>=22,'Arquivo ZIP incompleto');
  const tail=new DataView(await file.slice(n-tailLen).arrayBuffer());
  let eocd=-1;
  for(let i=tail.byteLength-22;i>=0;i--){
   if(tail.getUint32(i,true)===0x06054B50&&i+22+tail.getUint16(i+20,true)===tail.byteLength){eocd=i;break}
  }
  ensure(eocd>=0,'Final do ZIP não encontrado: arquivo incompleto ou incompatível');
  ensure(tail.getUint16(eocd+4,true)===0&&tail.getUint16(eocd+6,true)===0,'ZIP dividido não é suportado');
  const count=tail.getUint16(eocd+10,true),dirSize=tail.getUint32(eocd+12,true),dirOffset=tail.getUint32(eocd+16,true);
  ensure(tail.getUint16(eocd+8,true)===count&&count>=2&&count<65535&&dirSize<=32*1024*1024&&dirOffset+dirSize===n-tailLen+eocd,'Diretório ZIP inválido ou ZIP64 não suportado');
  const buffer=await file.slice(dirOffset,dirOffset+dirSize).arrayBuffer();
  const dv=new DataView(buffer),entries=new Map();
  let p=0;
  for(let k=0;k<count;k++){
   ensure(p+46<=dv.byteLength&&dv.getUint32(p,true)===0x02014B50,'Diretório ZIP corrompido');
   const method=dv.getUint16(p+10,true),flags=dv.getUint16(p+8,true),crc=dv.getUint32(p+16,true),
    size=dv.getUint32(p+24,true),packed=dv.getUint32(p+20,true),len=dv.getUint16(p+28,true),
    extra=dv.getUint16(p+30,true),comment=dv.getUint16(p+32,true),local=dv.getUint32(p+42,true);
   ensure(method===0&&(flags&~0x0800)===0,'O ZIP deve estar sem compressão e sem senha, como exportado pelo Meu Treino');
   ensure(size===packed&&p+46+len+extra+comment<=dv.byteLength,'Entrada ZIP inconsistente');
   const name=decoder.decode(new Uint8Array(buffer,p+46,len));
   ensure(!entries.has(name),'Arquivo duplicado dentro do ZIP: '+name);
   ensure(local+30<=dirOffset,'Cabeçalho local fora dos limites do ZIP');
   entries.set(name,{name,size,crc,local,flags});p+=46+len+extra+comment;
  }
  ensure(entries.size===count&&p===dv.byteLength,'Contagem do ZIP inválida');
  const ranges=[];
  async function extract(name){
   const meta=entries.get(name);ensure(meta,'Arquivo ausente: '+name);
   const header=new DataView(await file.slice(meta.local,meta.local+30).arrayBuffer());
   ensure(header.byteLength===30&&header.getUint32(0,true)===0x04034B50,'Cabeçalho local ZIP inválido');
   const len=header.getUint16(26,true),extra=header.getUint16(28,true);
   const offset=meta.local+30+len+extra;
   ensure(header.getUint16(6,true)===meta.flags&&header.getUint16(8,true)===0&&header.getUint32(14,true)===meta.crc&&header.getUint32(18,true)===meta.size&&header.getUint32(22,true)===meta.size,'Cabeçalho local diverge do diretório ZIP');
   ensure(offset+meta.size<=dirOffset,'Dados de mídia fora dos limites do ZIP');
   ensure(decoder.decode(await file.slice(meta.local+30,meta.local+30+len).arrayBuffer())===name,'Nome local diverge do diretório ZIP');
   ranges.push([meta.local,offset+meta.size]);
   const blob=file.slice(offset,offset+meta.size);
   ensure(await crcBlob(blob)===meta.crc,'Falha na integridade do arquivo '+name);
   return blob;
  }
  async function json(name){const b=await extract(name);ensure(b.size<=30*1024*1024,'Metadados do ZIP grandes demais');return JSON.parse(await b.text())}
  const manifest=await json('manifesto.json'),treino=await json('treino.json');
  ensure(manifest?.formato==='meu-treino-zip'&&manifest.versao===2&&Array.isArray(manifest.midias),
   'Formato ZIP não reconhecido como backup do Meu Treino');
  ensure(treino?.formato==='meu-treino-backup'&&treino.versao===1&&Array.isArray(treino.midias)&&!treino.midias.length,
   'Dados principais do ZIP inválidos');
  ensure(manifest.midias.length===count-2,'Manifesto não corresponde à quantidade de arquivos ZIP');
  const seen=new Set(),midias=[];
  for(const [i,m] of manifest.midias.entries()){
   ensure(m&&typeof m.id==='string'&&m.id.length>0&&m.id.length<1000&&m.path===idPath(m.id)&&!seen.has(m.id)&&Number.isSafeInteger(m.size)&&m.size>=0&&typeof m.mime==='string',
    'Identificação de mídia inválida no ZIP');
   seen.add(m.id);
   const payload=await extract(m.path);
   ensure(payload.size===m.size,'Tamanho da mídia incompatível: '+m.id);
   midias.push({id:m.id,blob:new Blob([payload],{type:m.mime||'application/octet-stream'})});
   if(progress)progress({stage:'verificando',done:i+1,total:manifest.midias.length,name:m.id});
  }
  ranges.sort((a,b)=>a[0]-b[0]);
  ensure(ranges.every((r,i)=>i===0?r[0]===0:r[0]===ranges[i-1][1])&&ranges[ranges.length-1][1]===dirOffset,'Arquivos ZIP sobrepostos ou dados não declarados');
  return {treino,midias};
 }
 global.MeuTreinoZip={criar,ler,versao:2};
})(window);
