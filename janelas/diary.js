/* Diário retroativo independente da ficha ativa. */
(function(){
 'use strict';
 const KEY='mt3_diario_v1', HISTORY='mt3_sessoes_v1';
 const $=(s,r=document)=>r.querySelector(s);
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
 function parseDate(v){if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+'T12:00:00');return !isNaN(+d)&&d.getFullYear()===Number(v.slice(0,4))&&d.getMonth()+1===Number(v.slice(5,7))&&d.getDate()===Number(v.slice(8))}
 function getDiary(){
  const raw=localStorage.getItem(KEY);if(raw===null)return [];
  let v;try{v=JSON.parse(raw)}catch{throw Error('Diário ilegível. Os registros existentes não serão substituídos.')}
  if(!Array.isArray(v)||v.some(x=>!x||typeof x.id!=='string'||!parseDate(x.date)||!['musculacao','corrida'].includes(x.type)))throw Error('Formato do diário inválido. Preserve seu backup.');
  return v;
 }
 function getAuto(){
  const raw=localStorage.getItem(HISTORY);if(!raw)return [];
  try{const v=JSON.parse(raw);return Array.isArray(v)?v.filter(h=>h&&Array.isArray(h.exercises)):[]}catch{return []}
 }
 function saveDiary(items){
  localStorage.setItem(KEY,JSON.stringify(items));
  try{window.dispatchEvent(new Event('meu-treino-dados-alterados'))}catch(err){console.warn('Diário salvo localmente; sinalização de sincronização indisponível',err)}
  try{window.dispatchEvent(new Event('meu-treino-diario-alterado'))}catch(err){console.warn('Diário salvo; painel de recuperação indisponível',err)}
 }
 function optionalNumber(v,label,min,max,integer=false){
  if(v==null||String(v).trim()==='')return null;
  const n=Number(String(v).replace(',','.'));
  if(!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isInteger(n)))throw Error(label+': valor inválido.');
  return n;
 }
 function duration(v){
  v=String(v??'').trim();if(!v)return null;
  if(!/^\d{1,3}:\d{2}(?::\d{2})?$/.test(v))throw Error('Tempo: use MM:SS ou HH:MM:SS.');
  const a=v.split(':').map(Number);
  if(a[a.length-1]>=60||(a.length===3&&a[1]>=60))throw Error('Tempo inválido: segundos e minutos intermediários devem ser menores que 60.');
  const s=a.reduce((n,x)=>n*60+x,0);if(s<=0||s>7*86400)throw Error('Duração fora do intervalo permitido.');
  return s;
 }
 function timeFmt(s){if(s==null||!Number.isFinite(s))return '—';s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),sec=s%60;return (h?String(h)+':':'')+String(m).padStart(2,'0')+':'+String(sec).padStart(2,'0')}
 function paceFmt(s){if(s==null||!Number.isFinite(s)||s<=0)return '—';s=Math.round(s);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+' min/km'}
 const fmt=(n,d=2)=>n==null?'—':Number(n).toLocaleString('pt-BR',{maximumFractionDigits:d});
 function normalizeEntry(raw,old){
  const date=String(raw.date||''),type=raw.type;
  if(!parseDate(date)||date>today())throw Error('Escolha uma data válida, de hoje ou anterior.');
  if(!['musculacao','corrida'].includes(type))throw Error('Tipo de atividade inválido.');
  const at=String(raw.at||'');if(at&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(at))throw Error('Horário inválido.');
  const notes=String(raw.notes||'').trim().slice(0,12000),seconds=duration(raw.duration);
  const entry={id:old?.id||'diario_'+(crypto.randomUUID?.()||Date.now().toString(36)+'_'+Math.random().toString(36).slice(2)),date,at,type,notes,seconds,createdAt:old?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
  if(type==='musculacao'){
   entry.fichaUid=String(raw.fichaUid||'');entry.fichaNome=String(raw.fichaNome||'').slice(0,180);
   entry.series=optionalNumber(raw.series,'Séries realizadas',0,500,true);
   entry.intensity=['leve','moderada','forte'].includes(raw.intensity)?raw.intensity:'';
   if(!notes&&seconds===null&&entry.series===null&&!entry.fichaUid)throw Error('Informe a ficha, a descrição ou pelo menos uma métrica da musculação.');
  }else{
   entry.surface=['rua','esteira','pista','trilha','outro'].includes(raw.surface)?raw.surface:'';
   entry.intensity=['leve','moderada','forte'].includes(raw.intensity)?raw.intensity:'';
   entry.source=['relogio','cinta','esteira','manual','outro'].includes(raw.source)?raw.source:'';
   for(const [k,label,min,max,int] of [['km','Distância (km)',0.001,1000,false],['fcAvg','FC média',20,260,true],['fcMax','FC máxima',20,260,true],['cadence','Cadência',1,300,true],['elevation','Elevação acumulada',0,50000,false],['kcal','Calorias',0,50000,true],['vo2','VO₂ máx.',1,100,false],['stride','Passada (m)',0.1,5,false],['contact','Contato com solo (ms)',1,2000,false],['oscillation','Oscilação vertical (cm)',0.1,100,false],['power','Potência média (W)',0,3000,false]]){
    entry[k]=optionalNumber(raw[k],label,min,max,int);
   }
   if(entry.fcAvg!=null&&entry.fcMax!=null&&entry.fcAvg>entry.fcMax)throw Error('A frequência cardíaca média não pode superar a máxima.');
   if(!notes&&seconds===null&&entry.km===null&&['fcAvg','fcMax','cadence','elevation','kcal','vo2','stride','contact','oscillation','power'].every(k=>entry[k]===null))throw Error('Informe uma métrica ou descrição da corrida.');
   entry.pace=entry.km>0&&seconds>0?seconds/entry.km:null;
   entry.speed=entry.km>0&&seconds>0?entry.km*3600/seconds:null;
  }
  return entry;
 }
 function runTotals(entries,days,end=today()){
  const start=new Date(end+'T12:00:00');start.setDate(start.getDate()-days+1);
  const min=[start.getFullYear(),String(start.getMonth()+1).padStart(2,'0'),String(start.getDate()).padStart(2,'0')].join('-');
  const list=entries.filter(e=>e.type==='corrida'&&e.date>=min&&e.date<=end);
  const complete=list.filter(e=>e.km>0&&e.seconds>0);
  const km=list.reduce((n,e)=>n+(e.km||0),0),seconds=list.reduce((n,e)=>n+(e.seconds||0),0);
  const paceKm=complete.reduce((n,e)=>n+e.km,0),paceSeconds=complete.reduce((n,e)=>n+e.seconds,0);
  return {count:list.length,km,seconds,pace:paceKm?paceSeconds/paceKm:null,withPace:complete.length};
 }
 function selectHTML(id,label,options){
  return '<label>'+label+'<select id="'+id+'">'+options.map(([v,n])=>'<option value="'+esc(v)+'">'+esc(n)+'</option>').join('')+'</select></label>';
 }
 function metric(id,label,min,max,step='1'){return '<label>'+label+'<input id="'+id+'" type="number" inputmode="decimal" min="'+min+'" max="'+max+'" step="'+step+'"></label>'}
 const intensity=[['',''],['leve','Leve'],['moderada','Moderada'],['forte','Forte']];
 const surfaces=[['',''],['rua','Rua'],['esteira','Esteira'],['pista','Pista'],['trilha','Trilha'],['outro','Outro']];
 const sources=[['',''],['relogio','Relógio / Zepp'],['cinta','Cinta cardíaca'],['esteira','Painel da esteira'],['manual','Manual'],['outro','Outro']];
 function ficheOptions(){
  const all=typeof dados!=='undefined'?dados:[];
  return all.map((f,i)=>({uid:f.uid,label:(typeof rotuloTreino==='function'?rotuloTreino(i):'Ficha '+(i+1))+' — '+(f.nomePersonalizado||(f.grupos||[]).map(g=>g.nome).join(', '))}));
 }
 function dateLabel(d){return d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4)}
 function comparisonHTML(e,entries){
 if(e.type!=='corrida'||!(e.km>0&&e.seconds>0))return '';
 const prev=entries.filter(x=>x.id!==e.id&&x.type==='corrida'&&x.km>0&&x.seconds>0&&x.surface&&x.surface===e.surface&&(x.date+'T'+(x.at||'00:00'))<(e.date+'T'+(e.at||'00:00'))&&Math.abs(x.km-e.km)/e.km<=0.15).sort((a,b)=>(b.date+'T'+(b.at||'00:00')).localeCompare(a.date+'T'+(a.at||'00:00')))[0];
 if(!prev)return '';
 const pace=e.seconds/e.km,old=prev.seconds/prev.km,delta=100*(pace-old)/old;
 return '<div class="diary-lap"><b>Comparação com corrida semelhante · '+dateLabel(prev.date)+'</b><p>Pace '+paceFmt(old)+' → '+paceFmt(pace)+' ('+(delta>0?'+':'')+fmt(delta,1)+'%)</p>'+(e.fcAvg&&prev.fcAvg?'<p>FC média '+prev.fcAvg+' → '+e.fcAvg+' bpm</p>':'')+'<small>Mesmo local/tipo e distância dentro de 15%. Variações de ritmo, clima e esforço influenciam.</small></div>';
 }
 function metricLine(e){
  if(e.type==='musculacao')return [e.fichaNome,e.series!=null?e.series+' séries relatadas':'',e.seconds?timeFmt(e.seconds):'',e.intensity].filter(Boolean).join(' · ');
  return [e.km!=null?fmt(e.km)+' km':'',e.seconds?timeFmt(e.seconds):'',e.pace?paceFmt(e.pace):'',e.surface,e.intensity].filter(Boolean).join(' · ');
 }
 function runDetails(e){
  return [['Velocidade média',e.speed,'km/h'],['FC média',e.fcAvg,'bpm'],['FC máxima',e.fcMax,'bpm'],['Cadência',e.cadence,'passos/min'],['Elevação acumulada',e.elevation,'m'],['Calorias',e.kcal,'kcal'],['VO₂ máx.',e.vo2,'ml/kg/min'],['Comprimento da passada',e.stride,'m'],['Contato com solo',e.contact,'ms'],['Oscilação vertical',e.oscillation,'cm'],['Potência média',e.power,'W']].filter(x=>x[1]!=null).map(([l,n,u])=>'<span>'+l+': <b>'+fmt(n)+' '+u+'</b></span>').join('');
 }
 let editing=null;
 function importedDetails(e){
 const x=e.importData;if(!x)return '';
 const points=Array.isArray(x.samples)?x.samples:[],fmtNum=n=>Number(n).toFixed(1).replace('.',',');
 function chart(key,title,unit,transform=n=>n){const a=points.filter(p=>Number.isFinite(p[key])&&Number.isFinite(p.t)).map(p=>[p.t,transform(p[key])]).filter(p=>Number.isFinite(p[1]));if(a.length<2)return '';const lo=Math.min(...a.map(p=>p[1])),hi=Math.max(...a.map(p=>p[1])),end=Math.max(1,...a.map(p=>p[0]));const line=a.map(p=>(10+280*p[0]/end).toFixed(1)+','+(90-75*(p[1]-lo)/Math.max(0.01,hi-lo)).toFixed(1)).join(' ');return '<div class="diary-chart"><b>'+title+'</b><svg viewBox="0 0 300 100" role="img" aria-label="'+title+'"><polyline fill="none" stroke="#8bb8f5" stroke-width="2" points="'+line+'"/></svg><small>'+fmtNum(lo)+'–'+fmtNum(hi)+' '+unit+' · amostras do arquivo</small></div>'}
 const geo=points.filter(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon));let route='';if(geo.length>1){const minX=Math.min(...geo.map(p=>p.lon)),maxX=Math.max(...geo.map(p=>p.lon)),minY=Math.min(...geo.map(p=>p.lat)),maxY=Math.max(...geo.map(p=>p.lat)),cos=Math.max(.01,Math.cos((minY+maxY)/2*Math.PI/180)),span=Math.max((maxX-minX)*cos,maxY-minY,.000001);const pts=geo.map(p=>(10+180*(p.lon-minX)*cos/span).toFixed(2)+','+(190-180*(p.lat-minY)/span).toFixed(2)).join(' ');route='<div class="diary-chart"><b>Percurso aproximado (sem mapa externo)</b><svg viewBox="0 0 200 200" role="img" aria-label="Traçado GPS"><polyline fill="none" stroke="#8bb8f5" stroke-width="2" points="'+pts+'"/></svg></div>'}
 const laps=(x.laps||[]).filter(l=>l.km>0&&l.seconds>0);
 const z=x.hrZones,values=Array.isArray(z?.seconds)?z.seconds:[],bounds=Array.isArray(z?.bounds)?z.bounds:[];
 const zoneSum=values.reduce((a,n)=>a+(Number.isFinite(n)&&n>=0?n:0),0);
 const zoneHtml=zoneSum>0?'<h4>Zonas cardíacas registradas no arquivo</h4>'+values.map((n,i)=>{if(!Number.isFinite(n)||n<0)return '';const below=bounds.length===values.length-1;const label=below&&i===0?'Abaixo da primeira zona':'Zona '+(below?i:i+1);const bound=below?(i===0?bounds[0]:bounds[i]):bounds[i];return '<div class="diary-lap">'+label+(Number.isFinite(bound)?' · limite '+bound+' bpm':'')+' · '+timeFmt(n)+' · '+fmt(100*n/zoneSum,1)+'%</div>'}).join('')+'<small>Limites definidos pelo dispositivo, não estimados pelo aplicativo.</small>':'';
 return '<details class="diary-extra"><summary>Dados importados · '+esc(x.format)+' </summary><small>'+esc(x.filename)+' · '+esc(x.timeBasis||'')+'</small>'+chart('hr','Frequência cardíaca','bpm')+chart('cadence','Cadência','passos/min')+chart('speed','Pace','min/km',n=>n>0?1000/n/60:NaN)+chart('speed','Velocidade','km/h',n=>n*3.6)+zoneHtml+route+(laps.length?'<h4>Voltas do arquivo</h4>'+laps.map((l,i)=>'<div class="diary-lap">'+(i+1)+' · '+fmt(l.km)+' km · '+timeFmt(l.seconds)+' · '+paceFmt(l.seconds/l.km)+'</div>').join(''):'')+'</details>';
 }
 function mount(){
  if($('#mtDiary'))return;
  const app=$('#app');if(!app)return;
  const p=document.createElement('details');p.id='mtDiary';p.className='diary-wrap';
  p.innerHTML='<summary>📓 Diário de treinos e corridas</summary><div class="diary-body">'+
   '<div class="diary-top"><button type="button" id="diaryNew">+ Registrar atividade</button><button type="button" id="diaryCsv" class="alt">Exportar diário CSV</button></div>'+
   '<div class="diary-top"><button type="button" id="diaryImport">Importar corrida do relógio</button><input id="diaryFiles" type="file" accept=".fit,.tcx,.gpx" multiple hidden></div><div id="diaryImportPreview" hidden></div><form id="diaryForm" hidden><h3 id="diaryFormTitle">Novo registro</h3><div class="diary-grid"><label>Data<input type="date" id="diaryDate" required></label><label>Horário (opcional)<input type="time" id="diaryAt"></label></div>'+
   selectHTML('diaryType','Tipo',[['musculacao','Musculação'],['corrida','Corrida']])+
   '<div id="diaryStrength"><label>Ficha (opcional)<select id="diaryFicha"></select></label>'+metric('diarySeries','Séries realizadas (se lembrar)',0,500)+'</div>'+
   '<div id="diaryRunning" hidden><div class="diary-grid">'+metric('diaryKm','Distância (km)',0.001,1000,'0.001')+selectHTML('diarySurface','Local',surfaces)+'</div></div>'+
   '<div class="diary-grid"><label>Duração (MM:SS ou HH:MM:SS)<input id="diaryDuration" placeholder="Ex.: 55:43" inputmode="text"></label>'+selectHTML('diaryIntensity','Intensidade percebida',intensity)+'</div>'+
   '<div id="diaryRunMetrics" hidden><div class="diary-preview" id="diaryPace"></div>'+selectHTML('diarySource','Origem das métricas',sources)+
   '<div class="diary-grid">'+metric('diaryFcAvg','FC média (bpm)',20,260)+metric('diaryFcMax','FC máxima (bpm)',20,260)+metric('diaryCadence','Cadência média (passos/min)',1,300)+metric('diaryElevation','Ganho de elevação (m)',0,50000,'0.1')+metric('diaryKcal','Calorias (kcal)',0,50000)+metric('diaryVo2','VO₂ máx. (ml/kg/min)',1,100,'0.1')+'</div>'+
   '<details class="diary-extra"><summary>Outras métricas (opcionais)</summary><div class="diary-grid">'+metric('diaryStride','Comprimento da passada (m)',0.1,5,'0.01')+metric('diaryContact','Contato com solo (ms)',1,2000)+metric('diaryOscillation','Oscilação vertical (cm)',0.1,100,'0.1')+metric('diaryPower','Potência média (W)',0,3000)+'</div></details></div>'+
   '<label>Descrição do treino<textarea id="diaryNotes" maxlength="12000" rows="5" placeholder="Exercícios, séries, cargas, sensações, dor, alterações ou observações que você lembra."></textarea></label>'+
   '<small>Preencha somente o que lembrar ou tiver medido. As anotações não alteram a ficha ativa nem contam como séries automáticas.</small><div class="diary-top"><button type="submit">Salvar registro</button><button type="button" id="diaryCancel" class="alt">Cancelar</button></div></form>'+
   '<p id="diaryStatus" role="status" aria-live="polite"></p><div id="diaryTotals"></div>'+
   '<div class="diary-grid">'+selectHTML('diaryFilter','Histórico',[['todos','Todas as atividades'],['musculacao','Musculação'],['corrida','Corrida']])+'<label>Filtrar data (opcional)<input id="diaryFilterDate" type="date"></label></div>'+
   '<div id="diaryTimeline"></div></div>';
  app.parentNode.insertBefore(p,app);
  const form=$('#diaryForm'),v=id=>$('#diary'+id).value;
  function notify(msg,bad=false){const el=$('#diaryStatus');el.textContent=msg;el.classList.toggle('diary-error',bad)}
  function fillFicha(uid='',label=''){
   const node=$('#diaryFicha');const all=ficheOptions();
   if(uid&&!all.some(f=>f.uid===uid))all.push({uid,label:label||'Ficha antiga'});
   node.replaceChildren(new Option('Sem ficha vinculada',''),...all.map(f=>new Option(f.label,f.uid)));node.value=uid;
  }
  function toggleType(){
   const run=v('Type')==='corrida';$('#diaryStrength').hidden=run;$('#diaryRunning').hidden=!run;$('#diaryRunMetrics').hidden=!run;preview();
  }
  function preview(){
   const el=$('#diaryPace');
   try{const km=optionalNumber(v('Km'),'Distância',.001,1000),s=duration(v('Duration'));el.textContent=km&&s?'Pace médio: '+paceFmt(s/km)+' · '+fmt(km*3600/s,1)+' km/h':'Pace e velocidade calculados com distância e duração.'}
   catch{el.textContent='Preencha distância e tempo válidos para calcular o pace.'}
  }
  function showForm(entry=null){
   form.reset();editing=entry?.id||null;fillFicha(entry?.fichaUid,entry?.fichaNome);
   $('#diaryDate').max=today();$('#diaryDate').value=entry?.date||today();$('#diaryAt').value=entry?.at||'';$('#diaryType').value=entry?.type||'musculacao';
   $('#diaryNotes').value=entry?.notes||'';$('#diaryDuration').value=entry?.seconds?timeFmt(entry.seconds):'';
   for(const [field,key] of [['Series','series'],['Intensity','intensity'],['Km','km'],['Surface','surface'],['Source','source'],['FcAvg','fcAvg'],['FcMax','fcMax'],['Cadence','cadence'],['Elevation','elevation'],['Kcal','kcal'],['Vo2','vo2'],['Stride','stride'],['Contact','contact'],['Oscillation','oscillation'],['Power','power']])$('#diary'+field).value=entry?.[key]??'';
   $('#diaryFormTitle').textContent=editing?'Editar registro':'Novo registro';form.hidden=false;toggleType();notify('');
  }
  function renderList(){
   let entries;try{entries=getDiary()}catch(err){notify(err.message,true);return}
   const total=runTotals(entries,7);
   $('#diaryTotals').innerHTML='<h3>Corrida · últimos 7 dias</h3><div class="diary-grid diary-totals"><div><small>Corridas registradas</small><b>'+total.count+'</b></div><div><small>Distância conhecida</small><b>'+fmt(total.km)+' km</b></div><div><small>Tempo registrado</small><b>'+timeFmt(total.seconds)+'</b></div><div><small>Pace médio ponderado</small><b>'+paceFmt(total.pace)+'</b></div></div><small>Pace calculado somente com corridas que têm tempo e distância.</small>';
   const auto=getAuto().map(h=>({id:h.key,date:h.date,at:'',type:'musculacao',auto:true,fichaNome:h.fichaNome,series:(h.exercises||[]).reduce((n,x)=>n+(x.sets||[]).length,0),finishedAt:h.finishedAt})).filter(h=>parseDate(h.date)&&h.series>0);
   const filter=v('Filter'),date=v('FilterDate');
   const list=[...entries,...auto].filter(e=>(filter==='todos'||e.type===filter)&&(!date||e.date===date)).sort((a,b)=>(b.date+'T'+(b.at||'00:00')).localeCompare(a.date+'T'+(a.at||'00:00'))||String(b.updatedAt||'').localeCompare(String(a.updatedAt||'')));
   const host=$('#diaryTimeline');host.replaceChildren();
   if(!list.length){host.textContent='Nenhuma atividade neste período.';return}
   for(const e of list){
    const card=document.createElement('details');card.className='diary-entry';
    const name=e.type==='corrida'?'Corrida':'Musculação';
    const line=e.auto?[e.fichaNome,e.series+' séries registradas',e.finishedAt?'Encerrada':'Em andamento'].filter(Boolean).join(' · '):metricLine(e);
    card.innerHTML='<summary><b>'+dateLabel(e.date)+(e.at?' · '+esc(e.at):'')+' — '+name+'</b><small>'+esc(e.auto?'Automático · '+line:'Manual'+(line?' · '+line:''))+'</small></summary>'+
     '<div class="diary-entry-body">'+(e.type==='corrida'?'<div class="diary-metrics">'+runDetails(e)+'</div>':'')+(e.type==='corrida'?comparisonHTML(e,entries)+importedDetails(e):'')+(e.notes?'<div class="diary-notes">'+esc(e.notes)+'</div>':'')+(e.auto?'<small>Registro automático: consulte Evolução e treino inteligente para detalhes das séries.</small>':'<div class="diary-top"><button type="button" class="alt diary-edit">Editar</button><button type="button" class="alt diary-delete">Excluir anotação</button></div>')+'</div>';
    if(!e.auto){
     $('.diary-edit',card).onclick=()=>{showForm(e);form.scrollIntoView({block:'nearest'})};
     $('.diary-delete',card).onclick=()=>{
      if(!confirm('Excluir apenas este registro manual? Nenhuma ficha, mídia ou sessão automática será alterada.'))return;
      try{saveDiary(getDiary().filter(x=>x.id!==e.id));if(editing===e.id){form.hidden=true;editing=null}renderList();notify('Registro manual excluído.')}
      catch(err){notify(err.message,true)}
     };
    }
    host.appendChild(card);
   }
  }
  let importBusy=false;
  $('#diaryImport').onclick=()=>$('#diaryFiles').click();
  async function importRuns(files){
   if(importBusy||!files.length)return;
   importBusy=true;$('#diaryImport').disabled=true;const box=$('#diaryImportPreview');box.hidden=false;box.replaceChildren();
   const staged=[],errors=[],known=new Set();try{
    for(const e of getDiary())if(e.importData?.hash)known.add(e.importData.hash);
    for(const file of files){
     notify('Lendo '+file.name+'...');
     try{
      const x=await window.MeuTreinoImport.parse(file);
      if(known.has(x.hash)){errors.push(file.name+': já importado');continue}
      const entry=normalizeEntry({...x,type:'corrida',duration:x.seconds?timeFmt(x.seconds):'',source:'relogio',notes:''},null);
      entry.importData={hash:x.hash,filename:x.filename,format:x.format,samples:x.samples,laps:x.laps,timeBasis:x.timeBasis,startMs:x.startMs,elapsed:x.elapsed,hrZones:x.hrZones||null};
      known.add(x.hash);staged.push(entry);
     }catch(err){errors.push(file.name+': '+err.message)}
    }
    const msg=document.createElement('p');msg.textContent=staged.length+' corrida(s) pronta(s) para conferir. '+(errors.length?errors.join(' | '):'');box.appendChild(msg);
    for(const entry of staged){
     const line=document.createElement('label');line.className='diary-import-row';
     const cb=document.createElement('input');cb.type='checkbox';cb.checked=true;
     const desc=document.createElement('span');desc.textContent=dateLabel(entry.date)+' '+entry.at+' · '+metricLine(entry)+' · '+(entry.fcAvg?entry.fcAvg+' bpm':'FC não informada');
     line.append(cb,desc);box.appendChild(line);entry._selected=cb;
    }
    const save=document.createElement('button');save.type='button';save.textContent='Salvar corridas selecionadas';save.disabled=!staged.length;
    save.onclick=()=>{
     try{
      const list=getDiary(),hashes=new Set(list.map(e=>e.importData?.hash)),selected=[];
      for(const e of staged){
       if(!e._selected.checked||hashes.has(e.importData.hash))continue;
       const {_selected,...data}=e;
       const close=[...list,...selected].some(x=>x.type==='corrida'&&x.date===data.date&&x.at===data.at&&x.km!=null&&data.km!=null&&Math.abs(x.km-data.km)<.05&&x.seconds!=null&&data.seconds!=null&&Math.abs(x.seconds-data.seconds)<10);
       if(close&&!confirm('Já existe uma corrida semelhante em '+dateLabel(data.date)+' '+data.at+'. Importar mesmo assim?'))continue;
       selected.push(data);hashes.add(data.importData.hash);
      }
      if(selected.length)saveDiary([...list,...selected]);box.hidden=true;box.replaceChildren();renderList();notify(selected.length+' corrida(s) importada(s). Você pode editar os campos.');
     }catch(err){notify(err.message,true)}
    };
    box.appendChild(save);const cancel=document.createElement('button');cancel.type='button';cancel.className='alt';cancel.textContent='Cancelar';cancel.onclick=()=>{box.hidden=true;box.replaceChildren()};box.appendChild(cancel);notify('');
   }catch(err){notify(err.message,true)}finally{importBusy=false;$('#diaryImport').disabled=false}
  }
  window.MeuTreinoImportRuns=importRuns;
  $('#diaryFiles').onchange=ev=>{const files=Array.from(ev.target.files||[]);ev.target.value='';return importRuns(files)};
  $('#diaryNew').onclick=()=>showForm();$('#diaryCancel').onclick=()=>{form.hidden=true;editing=null;notify('')};
  $('#diaryType').onchange=toggleType;$('#diaryKm').oninput=preview;$('#diaryDuration').oninput=preview;
  $('#diaryFilter').onchange=renderList;$('#diaryFilterDate').onchange=renderList;
  form.onsubmit=ev=>{
   ev.preventDefault();
   try{
    const entries=getDiary(),old=editing?entries.find(e=>e.id===editing):null;
    if(editing&&!old)throw Error('Registro não encontrado. Reabra o diário.');
    const raw={date:v('Date'),at:v('At'),type:v('Type'),duration:v('Duration'),notes:v('Notes'),intensity:v('Intensity'),fichaUid:v('Ficha'),fichaNome:v('Ficha')?$('#diaryFicha').selectedOptions[0]?.textContent:'',series:v('Series'),surface:v('Surface'),source:v('Source'),km:v('Km'),fcAvg:v('FcAvg'),fcMax:v('FcMax'),cadence:v('Cadence'),elevation:v('Elevation'),kcal:v('Kcal'),vo2:v('Vo2'),stride:v('Stride'),contact:v('Contact'),oscillation:v('Oscillation'),power:v('Power')};
    const entry=normalizeEntry(raw,old);
    if(entry.type==='corrida'&&old?.importData)entry.importData=old.importData;
    const similar=entries.some(x=>x.id!==entry.id&&x.date===entry.date&&x.type===entry.type&&x.at===entry.at&&x.notes===entry.notes&&x.seconds===entry.seconds&&x.km===entry.km&&x.fichaUid===entry.fichaUid&&x.series===entry.series);
    if(similar&&!confirm('Já existe um registro manual semelhante nesta data. Salvar mesmo assim?'))return;
    if(entry.type==='musculacao'&&!old&&getAuto().some(h=>h.date===entry.date&&(!entry.fichaUid||entry.fichaUid===h.fichaUid))&&!confirm('Já existe uma sessão automática nesta data. A anotação será separada e não duplicará as séries nos gráficos. Continuar?'))return;
    saveDiary(old?entries.map(e=>e.id===old.id?entry:e):[...entries,entry]);
    editing=null;form.hidden=true;renderList();notify('✓ Registro salvo. Sua ficha atual não foi alterada.');
   }catch(err){notify(err.message,true)}
  };
  $('#diaryCsv').onclick=()=>{
   try{
    const cols=[['Data','date'],['Hora','at'],['Tipo','type'],['Ficha','fichaNome'],['Séries relatadas','series'],['Duração (s)','seconds'],['Distância (km)','km'],['Pace (s/km)','pace'],['Velocidade (km/h)','speed'],['FC média','fcAvg'],['FC máxima','fcMax'],['Cadência','cadence'],['Elevação (m)','elevation'],['Calorias','kcal'],['VO2 máximo','vo2'],['Passada (m)','stride'],['Contato solo (ms)','contact'],['Oscilação (cm)','oscillation'],['Potência (W)','power'],['Local','surface'],['Intensidade','intensity'],['Fonte','source'],['Descrição','notes']];
    const safe=x=>{let s=String(x??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
    const csv='\uFEFF'+[cols.map(x=>x[0]),...getDiary().map(e=>cols.map(x=>e[x[1]]))].map(row=>row.map(safe).join(';')).join('\r\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='diario-meu-treino-'+today()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),15000);
   }catch(err){notify(err.message,true)}
  };
  p.addEventListener('toggle',()=>{if(p.open)renderList()});
  window.addEventListener('meu-treino-restaurado',()=>{form.hidden=true;editing=null;if(p.open)renderList()});
 }
 mount();
})();