/* Importador local de atividades. FIT padrão, TCX e GPX. Não envia arquivos a terceiros. */
(function(){
'use strict';
const epoch=631065600,limit=32*1024*1024;
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const avg=a=>a.length?a.reduce((s,n)=>s+n,0)/a.length:null;
const positive=n=>finite(n)&&n>0;
const round=(n,p=0)=>finite(n)?Math.round(n*10**p)/10**p:null;
const first=(...a)=>a.find(v=>v!=null&&finite(v))??null;
const max=a=>a.length?a.reduce((m,x)=>Math.max(m,x),-Infinity):null;
function stamp(t){const d=new Date(t);if(!finite(+d))throw Error('Data da atividade não encontrada.');return {date:[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'),at:[d.getHours(),d.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':'),startMs:+d}}
function distance(a,b){const r=Math.PI/180,dl=(b.lat-a.lat)*r,dn=(b.lon-a.lon)*r;const h=Math.sin(dl/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dn/2)**2;return 6371000*2*Math.asin(Math.sqrt(Math.min(1,h)))}
function geo(p){return finite(p.lat)&&finite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180}
function metrics(points){
 const a=points.filter(p=>positive(p.hr)).map(p=>p.hr),c=points.filter(p=>positive(p.cadence)).map(p=>p.cadence),pow=points.filter(p=>finite(p.power)).map(p=>p.power);
 let d=0,up=0,hasD=false,hasAlt=false;
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];if(a.seg!==b.seg)continue;if(geo(a)&&geo(b)){d+=distance(a,b);hasD=true}if(finite(a.alt)&&finite(b.alt)){up+=Math.max(0,b.alt-a.alt);hasAlt=true}}
 return {km:hasD?d/1000:null,elevation:hasAlt?up:null,fcAvg:round(avg(a)),fcMax:max(a),cadence:round(avg(c)),power:round(avg(pow))};
}
function addDerivedSpeeds(points){for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];if(a.seg!==b.seg||!finite(a.t)||!finite(b.t)||b.t<=a.t||finite(b.speed))continue;const d=finite(a.dist)&&finite(b.dist)&&b.dist>=a.dist?b.dist-a.dist:geo(a)&&geo(b)?distance(a,b):null;if(d!=null){const v=d/(b.t-a.t);if(v>=0&&v<=15)b.speed=v}}return points}
function sample(points){addDerivedSpeeds(points);const step=Math.max(1,Math.ceil(points.length/240));return points.filter((_,i)=>i%step===0||i===points.length-1).map(p=>{const out={};for(const k of ['t','lat','lon','hr','cadence','speed','dist','alt'])if(finite(p[k]))out[k]=round(p[k],k==='lat'||k==='lon'?5:2);return out})}
function clean(o){for(const [k,[lo,hi]] of Object.entries({km:[.001,1000],seconds:[1,604800],fcAvg:[20,260],fcMax:[20,260],cadence:[1,300],elevation:[0,50000],kcal:[0,50000],vo2:[1,100],stride:[.1,5],contact:[1,2000],oscillation:[.1,100],power:[0,3000]})){if(!finite(o[k])||o[k]<lo||o[k]>hi)delete o[k];}
 if(o.fcAvg>o.fcMax)delete o.fcMax;
 for(const k of ['seconds','fcAvg','fcMax','cadence','kcal'])if(finite(o[k]))o[k]=round(o[k]);for(const k of ['km','stride'])if(finite(o[k]))o[k]=round(o[k],3);for(const k of ['elevation','vo2','oscillation','contact','power'])if(finite(o[k]))o[k]=round(o[k],1);
 if(!o.km&&!o.seconds)throw Error('Arquivo sem distância e duração reconhecíveis.');return o;
}
function crc(bytes){let c=0;for(const b of bytes){c^=b;for(let j=0;j<8;j++)c=(c&1)?(c>>>1)^0xa001:c>>>1}return c}
function fit(buf){
 const v=new DataView(buf),u=new Uint8Array(buf);
 if(v.byteLength<14||String.fromCharCode(...u.slice(8,12))!=='.FIT')throw Error('Cabeçalho FIT inválido.');
 const header=u[0];if(header!==12&&header!==14)throw Error('Cabeçalho FIT não suportado.');
 const end=header+v.getUint32(4,true);if(end+2!==u.length)throw Error('FIT incompleto, concatenado ou inválido.');
 if(header===14&&v.getUint16(12,true)!==0&&crc(u.slice(0,12))!==v.getUint16(12,true))throw Error('CRC do cabeçalho FIT inválido.');
 if(crc(u)!==0)throw Error('CRC do arquivo FIT inválido.');
 let p=header,lastTime=null;const defs=new Map(),sessions=[],points=[],laps=[],sports=[],met=[],zones=[];
 function need(n){if(p+n>end)throw Error('FIT truncado.')}
 function read(f,little){
  const start=p;need(f.size);p+=f.size;const t=f.type&31;let n=null;
  if(t===0||t===2||t===10||t===13){if(f.size!==1)return null;n=u[start];if(n===(t===10?0:255))return null}
  else if(t===1){if(f.size!==1)return null;n=v.getInt8(start);if(n===127)return null}
  else if(t===3||t===4||t===11){if(f.size!==2)return null;n=t===3?v.getInt16(start,little):v.getUint16(start,little);if(n===(t===3?32767:t===11?0:65535))return null}
  else if(t===5||t===6||t===12){if(f.size!==4)return null;n=t===5?v.getInt32(start,little):v.getUint32(start,little);if(n===(t===5?2147483647:t===12?0:4294967295))return null}
  else if(t===8&&f.size===4)n=v.getFloat32(start,little);
  else if(t===9&&f.size===8)n=v.getFloat64(start,little);
  return finite(n)?n:null;
 }
 // Accept standard integer fields with FIT scales, and float fields already in physical units.
 const scaled=(m,n,scale=1,offset=0)=>m[n]==null?null:(m.types[n]===8||m.types[n]===9)?m[n]:m[n]/scale-offset;
 const cad=(m,n,f)=>m[n]==null?null:2*(m[n]+(m[f]||0)/128);
 while(p<end){
  const h=u[p++],compressed=!!(h&128),id=compressed?(h>>5)&3:h&15;
  if(!compressed&&(h&64)){
   need(5);p++;const arch=u[p++];if(arch>1)throw Error('Arquitetura FIT inválida.');const little=arch===0,global=v.getUint16(p,little);p+=2;const count=u[p++],fields=[];need(count*3);
   for(let i=0;i<count;i++)fields.push({n:u[p++],size:u[p++],type:u[p++]});
   const dev=[];if(h&32){need(1);const n=u[p++];need(n*3);for(let i=0;i<n;i++){p++;dev.push(u[p++]);p++}}
   defs.set(id,{little,global,fields,dev});continue;
  }
  const def=defs.get(id);if(!def)throw Error('Definição FIT ausente.');
  const m={types:{}};let compressedTime=null;
  if(compressed){if(lastTime==null)throw Error('Timestamp comprimido FIT sem referência.');compressedTime=lastTime-(lastTime%32)+(h&31);if(compressedTime<lastTime)compressedTime+=32}
  for(const f of def.fields){if(compressed&&f.n===253){m[253]=compressedTime;continue}
   const t=f.type&31,element=(t===0||t===1||t===2)?1:(t===3||t===4)?2:(t===5||t===6||t===8)?4:0;
   if((def.global===216&&(f.n===2||f.n===6)||def.global===18&&f.n===65)&&element&&f.size%element===0){m[f.n]=Array.from({length:f.size/element},()=>read({...f,size:element},def.little));}
   else m[f.n]=read(f,def.little);m.types[f.n]=t;
  }
  if(compressed)m[253]=compressedTime;
  for(const n of def.dev){need(n);p+=n}
  if(m[253]!=null)lastTime=m[253];
  if(def.global===18)sessions.push(m);
  if(def.global===229&&(m[5]===1||m[5]==null)&&m[2]!=null)met.push(scaled(m,2,10));
  if(def.global===216&&m[0]===18&&Array.isArray(m[2]))zones.push({seconds:m[2].map(n=>n==null?null:n/(m.types[2]===8?1:1000)),bounds:Array.isArray(m[6])?m[6]:[]});
  if(def.global===12&&m[0]!=null)sports.push(m[0]);
  if(def.global===19)laps.push({km:scaled(m,9,100)/1000,seconds:scaled(m,8,1000),hr:m[15]});
  if(def.global===20)points.push({t:m[253]!=null?(m[253]+epoch):null,lat:m[0]!=null?m[0]*180/2147483648:null,lon:m[1]!=null?m[1]*180/2147483648:null,hr:m[3],cadence:cad(m,4,53),dist:scaled(m,5,100),speed:first(scaled(m,73,1000),scaled(m,6,1000)),alt:first(scaled(m,78,5,500),scaled(m,2,5,500)),power:m[7],seg:0});
 }
 if(sessions.length>1)throw Error('FIT multiesporte: exporte a corrida separadamente.');
 const s=sessions[0]||{types:{}},sport=s[5]??sports[0];if(sport!=null&&sport!==1)throw Error('O arquivo FIT não está identificado como corrida.');
 const start=s[2]!=null?s[2]+epoch:points.find(p=>finite(p.t))?.t;if(!finite(start))throw Error('Data da corrida não encontrada no FIT.');
 const last=points.filter(p=>finite(p.t)).at(-1)?.t,dist=points.filter(p=>positive(p.dist)).at(-1)?.dist;
 const calc=metrics(points);
 const hrZones=zones.at(-1)||(Array.isArray(s[65])?{seconds:s[65].map(n=>n==null?null:n/(s.types[65]===8?1:1000)),bounds:[]}:null);
 const result={...stamp(start*1000),format:'FIT',surface:({1:'esteira',2:'rua',3:'trilha',4:'pista'})[s[6]]||'',km:first(positive(scaled(s,9,100))?scaled(s,9,100)/1000:null,dist?dist/1000:null,calc.km),seconds:first(scaled(s,8,1000),scaled(s,7,1000),finite(last)?last-start:null),elapsed:scaled(s,7,1000),fcAvg:first(s[16],calc.fcAvg),fcMax:first(s[17],calc.fcMax),cadence:first(cad(s,18,92),calc.cadence),elevation:first(s[22],calc.elevation),kcal:s[11],vo2:met.at(-1),hrZones,power:first(s[20],calc.power),stride:scaled(s,134,10000),contact:scaled(s,91,10),oscillation:scaled(s,89,100),samples:sample(points.map(p=>({...p,t:finite(p.t)?p.t-start:null}))),laps:laps.filter(l=>positive(l.km)&&positive(l.seconds)).slice(0,1000),timeBasis:s[8]!=null?'Tempo ativo do arquivo':'Tempo disponível no arquivo'};
 return clean(result);
}
function nodes(root,name){return Array.from(root.getElementsByTagNameNS('*',name))}
function direct(root,name){return Array.from(root.children||[]).find(n=>n.localName===name)}
function txt(root,name){return direct(root,name)?.textContent?.trim()||''}
function number(root,name){const t=txt(root,name);return t&&finite(Number(t))?Number(t):null}
function deepNum(root,name){const t=nodes(root,name)[0]?.textContent?.trim();return t&&finite(Number(t))?Number(t):null}
function dateSec(t){const n=Date.parse(t);return finite(n)?n/1000:null}
function xml(input,format){
 if(/<!DOCTYPE|<!ENTITY/i.test(input))throw Error('XML com entidades externas não é aceito.');
 const doc=new DOMParser().parseFromString(input,'application/xml');if(nodes(doc,'parsererror').length)throw Error('XML inválido.');
 const points=[],laps=[];let start=null,seconds=null,km=null,kcal=null,hr=null,hrMax=null,cadence=null,surface='';
 if(format==='TCX'){
  if(doc.documentElement.localName!=='TrainingCenterDatabase')throw Error('Não é um TCX reconhecido.');
  const acts=nodes(doc,'Activity');if(acts.length!==1)throw Error('Selecione um TCX com uma única atividade.');
  const a=acts[0],sport=a.getAttribute('Sport');if(sport&&sport.toLowerCase()!=='running'&&sport.toLowerCase()!=='other')throw Error('TCX não identificado como corrida.');
  const ls=nodes(a,'Lap');start=dateSec(txt(a,'Id'))??dateSec(ls[0]?.getAttribute('StartTime'));
  const sum=k=>{const vals=ls.map(l=>number(l,k)).filter(finite);return vals.length?vals.reduce((a,b)=>a+b,0):null};
  seconds=sum('TotalTimeSeconds');const meters=sum('DistanceMeters');km=meters!=null?meters/1000:null;kcal=sum('Calories');
  let seg=0;
  for(const l of ls){
   const t=number(l,'TotalTimeSeconds'),d=number(l,'DistanceMeters'),b=direct(l,'AverageHeartRateBpm'),mx=direct(l,'MaximumHeartRateBpm');
   laps.push({seconds:t,km:d!=null?d/1000:null,hr:b?number(b,'Value'):null,maxHr:mx?number(mx,'Value'):null});
   for(const track of nodes(l,'Track')){for(const p of nodes(track,'Trackpoint')){
    const pos=direct(p,'Position'),heart=direct(p,'HeartRateBpm'),ext=direct(p,'Extensions');
    const rc=ext?deepNum(ext,'RunCadence'):null;
    points.push({t:dateSec(txt(p,'Time')),lat:pos?number(pos,'LatitudeDegrees'):null,lon:pos?number(pos,'LongitudeDegrees'):null,alt:number(p,'AltitudeMeters'),dist:number(p,'DistanceMeters'),hr:heart?number(heart,'Value'):null,cadence:rc!=null?rc*2:null,speed:ext?deepNum(ext,'Speed'):null,power:ext?deepNum(ext,'Watts'):null,seg});
   }seg++}
  }
  const h= laps.filter(l=>positive(l.seconds)&&positive(l.hr));const dur=h.reduce((n,l)=>n+l.seconds,0);hr=dur?round(h.reduce((n,l)=>n+l.seconds*l.hr,0)/dur):null;hrMax=max(laps.map(l=>l.maxHr).filter(positive));
 }else{
  if(doc.documentElement.localName!=='gpx')throw Error('Não é um GPX reconhecido.');
  const tracks=nodes(doc,'trk');if(tracks.length!==1)throw Error('Selecione um GPX com uma única trilha.');
  for(const [seg,track] of nodes(tracks[0],'trkseg').entries())for(const p of nodes(track,'trkpt')){
   const lat=p.getAttribute('lat'),lon=p.getAttribute('lon');
   points.push({t:dateSec(txt(p,'time')),lat:lat==null?null:Number(lat),lon:lon==null?null:Number(lon),alt:number(p,'ele'),hr:deepNum(p,'hr'),cadence:null,seg});
  }
 }
 start=start??points.find(p=>finite(p.t))?.t;const last=points.filter(p=>finite(p.t)).at(-1)?.t;
 if(!finite(start))throw Error('Arquivo sem data da atividade.');
 const calc=metrics(points);
 return clean({...stamp(start*1000),format,surface,km:first(km,calc.km),seconds:first(seconds,finite(last)?last-start:null),fcAvg:first(hr,calc.fcAvg),fcMax:first(hrMax,calc.fcMax),cadence:first(cadence,calc.cadence),power:calc.power,elevation:calc.elevation,kcal,samples:sample(points.map(p=>({...p,t:finite(p.t)?p.t-start:null}))),laps:laps.filter(l=>positive(l.km)&&positive(l.seconds)).slice(0,1000),timeBasis:seconds!=null?'Tempo declarado no TCX':'Tempo decorrido; pausas podem estar incluídas'});
}
async function parse(file){
 if(file.size>limit)throw Error('Arquivo acima de 32 MB. Exporte uma atividade individual.');
 const buf=await file.arrayBuffer(),u=new Uint8Array(buf);
 const format=String(file.name||'').split('.').pop().toUpperCase();
 let out;if(u.length>=12&&String.fromCharCode(...u.slice(8,12))==='.FIT')out=fit(buf);else if(['TCX','GPX'].includes(format))out=xml(new TextDecoder().decode(buf),format);else throw Error('Selecione FIT, TCX ou GPX.');
 if(!crypto.subtle)throw Error('Importação requer conexão HTTPS para verificar duplicidade.');
 out.hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),n=>n.toString(16).padStart(2,'0')).join('');out.filename=String(file.name||'').slice(0,240);return out;
}
window.MeuTreinoImport={parse,fit};
})();