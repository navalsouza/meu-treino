/* Pesagens e cruzamento diário: sem alterar fichas nem estimar gordura perdida. */
(function(){
'use strict';
const K='mt3_pesagens_v1',D='mt3_diario_v1',H='mt3_sessoes_v1';
const $=(s,r=document)=>r.querySelector(s);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateLocal=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const nowTime=()=>{const d=new Date();return [d.getHours(),d.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':')};
const num=x=>Number(x);
const fmt=(n,d=2)=>n==null?'—':Number(n).toLocaleString('pt-BR',{maximumFractionDigits:d});
const signed=(n,d=2)=>(n>0?'+':'')+fmt(n,d);
const labelDate=d=>d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4);
const labels={manha:'Ao acordar',antes:'Antes do treino',depois:'Depois do treino',outro:'Outro horário'};
const contexts={musculacao:'Musculação',corrida:'Corrida',combinado:'Musculação + corrida',outro:'Outro treino'};
function read(k){const raw=localStorage.getItem(k);if(raw===null)return [];let a;try{a=JSON.parse(raw)}catch{throw Error('Dados ilegíveis. A cópia existente será preservada.')}if(!Array.isArray(a))throw Error('Formato de dados inválido.');return a}
function weights(){const a=read(K);if(a.some(e=>!e||typeof e.id!=='string'||!validDate(e.date)||!Number.isFinite(e.kg)||e.kg<=0||!labels[e.when]))throw Error('Formato de pesagens inválido; não será sobrescrito.');return a}
function validDate(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T12:00:00');return !isNaN(+d)&&dateLocal(d)===s}
function save(a){localStorage.setItem(K,JSON.stringify(a));try{window.dispatchEvent(new Event('meu-treino-dados-alterados'))}catch(err){console.warn(err)}}
function activities(date){
 const manual=read(D).filter(e=>e.date===date&&['corrida','musculacao'].includes(e.type)).map(e=>({id:'diary:'+e.id,type:e.type,label:(e.type==='corrida'?'Corrida '+(e.km!=null?fmt(e.km)+' km':''):e.fichaNome||'Musculação manual')+(e.at?' · '+e.at:''),series:e.type==='musculacao'?e.series:null,manual:true,km:e.km,seconds:e.seconds,pace:e.pace}));
 const auto=read(H).filter(e=>e.date===date&&Array.isArray(e.exercises)).map(e=>({id:'auto:'+e.key,type:'musculacao',label:(e.fichaNome||'Musculação')+' · '+(e.finishedAt?'Encerrada':'Em andamento'),series:e.exercises.reduce((n,x)=>n+(x.sets||[]).length,0),manual:false,volume:e.exercises.reduce((n,x)=>n+(x.sets||[]).reduce((m,s)=>m+(Number(s.kg)||0)*(Number(s.reps)||0),0),0)}));
 return [...manual,...auto];
}
function normalize(raw,old){
 const date=raw.date,at=raw.at,when=raw.when,kg=Number(String(raw.kg).replace(',','.'));
 if(!validDate(date)||date>dateLocal())throw Error('Escolha uma data válida, de hoje ou anterior.');
 if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(at))throw Error('Informe o horário.');
 if(!labels[when]||!Number.isFinite(kg)||kg<20||kg>500)throw Error('Informe um peso válido entre 20 e 500 kg.');
 const context=['antes','depois'].includes(when)?raw.context:'';
 if(['antes','depois'].includes(when)&&!contexts[context])throw Error('Escolha o tipo de treino.');
 const activityId=context&&raw.activityId?String(raw.activityId):'';
 return {id:old?.id||'peso_'+(crypto.randomUUID?.()||Date.now().toString(36)+'_'+Math.random().toString(36).slice(2)),date,at,when,kg:Math.round(kg*1000)/1000,context,activityId,activityLabel:activityId?String(raw.activityLabel||'').slice(0,200):'',notes:String(raw.notes||'').slice(0,1500),createdAt:old?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
}
function pairWeights(items){
 const groups=new Map();for(const e of items.filter(x=>['antes','depois'].includes(x.when))){
  const key=e.date+'|'+(e.activityId||e.context);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(e);
 }
 const result=[];
 for(const rows of groups.values()){
  const before=rows.filter(x=>x.when==='antes'),after=rows.filter(x=>x.when==='depois');
  if(before.length!==1||after.length!==1||before[0].at>=after[0].at){if(before.length&&after.length)result.push({ambiguous:true,label:before[0].activityLabel||contexts[before[0].context]});continue}
  const a=before[0],b=after[0],delta=b.kg-a.kg;
  result.push({before:a,after:b,delta,pct:100*delta/a.kg,label:a.activityLabel||contexts[a.context],ambiguous:false});
 }return result;
}
function morningTrend(all,date,days=7){
 const end=new Date(date+'T12:00:00'),start=new Date(end);start.setDate(start.getDate()-days+1);
 const lo=dateLocal(start),m=new Map();
 for(const e of all)if(e.when==='manha'&&e.date>=lo&&e.date<=date){const old=m.get(e.date);if(!old||e.at<old.at)m.set(e.date,e)}
 const a=[...m.values()].sort((x,y)=>x.date.localeCompare(y.date));
 return {count:a.length,avg:a.length?a.reduce((n,x)=>n+x.kg,0)/a.length:null,points:a};
}
// Compare recorded values, never estimate body composition or fill missing days.
function bodyTrend(weights,measures,end,days){
 if(!validDate(end)||![30,90].includes(days))throw Error('Período inválido.');
 if(!Array.isArray(weights)||!Array.isArray(measures))throw Error('Histórico inválido.');
 const start=new Date(end+'T12:00:00');start.setDate(start.getDate()-days+1);
 const low=dateLocal(start),inPeriod=d=>validDate(d)&&d>=low&&d<=end;
 const morning=morningTrend(weights.filter(e=>e&&inPeriod(e.date)&&Number.isFinite(e.kg)&&e.kg>0&&typeof e.at==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(e.at)),end,days).points;
 const summarize=points=>{
  const first=points[0]||null,last=points[points.length-1]||null;
  return {count:points.length,first,last,delta:points.length>=2?last.value-first.value:null,points};
 };
 const fields=['peso','cintura','peito','braco'],out={};
 for(const key of fields){
  const byDay=new Map(),ambiguous=new Set();
  for(const row of measures){
   if(!row||!inPeriod(row.data)||!Number.isFinite(Number(row[key]))||Number(row[key])<=0)continue;
   const value=Number(row[key]);
   if(byDay.has(row.data)&&byDay.get(row.data)!==value)ambiguous.add(row.data);
   else byDay.set(row.data,value);
  }
  const points=[...byDay].filter(([date])=>!ambiguous.has(date)).sort((a,b)=>a[0].localeCompare(b[0])).map(([date,value])=>({date,value}));
  out[key]={...summarize(points),ambiguous:ambiguous.size};
 }
 return {days,start:low,end,morning:summarize(morning.map(e=>({date:e.date,value:e.kg}))),measures:out};
}
function bodyTrendHTML(trend){
 const rows=[['Peso ao acordar','kg',trend.morning],['Peso nas medidas','kg',trend.measures.peso],['Cintura','cm',trend.measures.cintura],['Peito','cm',trend.measures.peito],['Braço','cm',trend.measures.braco]];
 return '<p class="diary-notes">'+labelDate(trend.start)+' a '+labelDate(trend.end)+' · primeira e última observações disponíveis no período.</p>'+
 rows.map(([name,unit,r])=>'<div class="diary-entry"><b>'+name+'</b><p>'+(r.count?fmt(r.first.value)+' '+unit+' ('+labelDate(r.first.date)+')'+(r.count>1?' → '+fmt(r.last.value)+' '+unit+' ('+labelDate(r.last.date)+') · variação '+signed(r.delta)+' '+unit:' · sem segunda observação'):'Sem registros válidos')+'</p><small>'+r.count+' dia(s) com dados'+(r.ambiguous?' · '+r.ambiguous+' dia(s) com medidas conflitantes, excluídos desta comparação':'')+'</small></div>').join('')+
 '<small>Pesagens ao acordar e pesos das medidas corporais são séries separadas. Não somamos nem inferimos perda de gordura, ganho muscular ou medidas ausentes. Compare condições semelhantes de medição.</small>';
}
function mount(){
 if($('#mtWeights'))return;const diary=$('#mtDiary');if(!diary)return;
 const box=document.createElement('details');box.id='mtWeights';box.className='diary-wrap';
 box.innerHTML='<summary>⚖ Peso corporal e treino integrado</summary><div class="diary-body">'+
 '<div class="diary-top"><button type="button" id="wtNew">+ Registrar pesagem</button><button type="button" id="wtCsv" class="alt">Exportar pesos CSV</button></div>'+
 '<form id="wtForm" hidden><div class="diary-grid"><label>Data<input type="date" id="wtDate" required></label><label>Hora<input type="time" id="wtAt" required></label><label>Peso (kg)<input type="number" id="wtKg" min="20" max="500" step="0.001" inputmode="decimal" required></label><label>Momento<select id="wtWhen">'+Object.entries(labels).map(([v,l])=>'<option value="'+v+'">'+l+'</option>').join('')+'</select></label></div>'+
 '<div id="wtContextBox" hidden><label>Treino<select id="wtContext">'+Object.entries(contexts).map(([v,l])=>'<option value="'+v+'">'+l+'</option>').join('')+'</select></label><label>Vincular a uma atividade já registrada (opcional)<select id="wtActivity"></select></label><small>Se ainda não registrou o treino, deixe sem vínculo. Você poderá vincular depois ao editar. Para musculação seguida de corrida, escolha treino combinado.</small></div>'+
 '<label>Observações (opcional)<textarea id="wtNotes" rows="2" maxlength="1500" placeholder="Roupa, alimentação, água, condições da pesagem"></textarea></label><div class="diary-top"><button type="submit">Salvar peso</button><button type="button" id="wtCancel" class="alt">Cancelar</button></div></form>'+
 '<p id="wtStatus" role="status"></p><label>Dia para análise integrada<input type="date" id="wtDay"></label><div id="wtSummary"></div><h3>Evolução corporal</h3><label>Período de comparação<select id="wtTrendDays"><option value="30">30 dias</option><option value="90">90 dias</option></select></label><div id="wtBodyTrend" aria-live="polite"></div><div id="wtHistory"></div></div>';
 diary.parentNode.insertBefore(box,diary.nextSibling);
 const form=$('#wtForm');let editing=null;
 const val=id=>$('#wt'+id).value;
 function notify(t,err=false){const el=$('#wtStatus');el.textContent=t;el.style.color=err?'#fca5a5':'#9be1ad'}
 function links(selected='',oldLabel=''){
  const node=$('#wtActivity');let a=activities(val('Date')).filter(e=>e.type===val('Context'));
  if(selected&&!a.some(e=>e.id===selected))a.push({id:selected,label:oldLabel||'Atividade antiga'});
  node.replaceChildren(new Option('Sem vínculo individual (contexto do dia)',''),...a.map(e=>new Option(e.label,e.id)));node.value=selected;
 }
 function toggle(){const active=['antes','depois'].includes(val('When'));$('#wtContextBox').hidden=!active;if(active)links()}
 function show(e=null){editing=e?.id||null;form.reset();$('#wtDate').max=dateLocal();$('#wtDate').value=e?.date||val('Day')||dateLocal();$('#wtAt').value=e?.at||nowTime();$('#wtKg').value=e?.kg??'';$('#wtWhen').value=e?.when||'manha';$('#wtContext').value=e?.context||'combinado';$('#wtNotes').value=e?.notes||'';toggle();if(e?.activityId)links(e.activityId,e.activityLabel);form.hidden=false;notify('')}
 function render(){
  try{
   const date=val('Day'),all=weights(),rows=all.filter(e=>e.date===date).sort((a,b)=>a.at.localeCompare(b.at)),acts=activities(date),pairs=pairWeights(rows);
   const trend=morningTrend(all,date),previous=new Date(date+'T12:00:00');previous.setDate(previous.getDate()-7);const prev=morningTrend(all,dateLocal(previous));
   const runs=acts.filter(e=>e.type==='corrida'),km=runs.reduce((n,e)=>n+(e.km||0),0),runTime=runs.reduce((n,e)=>n+(e.seconds||0),0);
   const auto=acts.filter(e=>e.type==='musculacao'&&!e.manual),reported=acts.filter(e=>e.type==='musculacao'&&e.manual),series=auto.reduce((n,e)=>n+(e.series||0),0),volume=auto.reduce((n,e)=>n+(e.volume||0),0);
   const min=rows.length?Math.min(...rows.map(e=>e.kg)):null,max=rows.length?Math.max(...rows.map(e=>e.kg)):null;
   let trendChart='';if(trend.points.length>1){const lo=Math.min(...trend.points.map(x=>x.kg)),hi=Math.max(...trend.points.map(x=>x.kg)),times=trend.points.map(x=>+new Date(x.date+'T12:00:00')),t0=times[0],t1=times.at(-1);const pts=trend.points.map((x,i)=>(10+280*(times[i]-t0)/Math.max(1,t1-t0)).toFixed(1)+','+(90-75*(x.kg-lo)/Math.max(.01,hi-lo)).toFixed(1)).join(' ');trendChart='<svg viewBox="0 0 300 100" role="img" aria-label="Pesos ao acordar"><polyline fill="none" stroke="#8bb8f5" stroke-width="2" points="'+pts+'"/></svg><small>'+fmt(lo)+'–'+fmt(hi)+' kg</small>'}
   $('#wtSummary').innerHTML='<h3>Resumo de '+labelDate(date)+'</h3><div class="diary-grid diary-totals">'+[['Peso mínimo / máximo',min==null?'—':fmt(min)+' / '+fmt(max)+' kg'],['Amplitude diária',min==null?'—':fmt(max-min)+' kg'],['Corrida',runs.length+' atividade(s) · '+fmt(km)+' km'],['Tempo de corrida',fmt(runTime/60,1)+' min'],['Musculação automática',auto.length+' sessão(ões) · '+series+' séries'],['Volume registrado',fmt(volume,0)+' kg × reps']].map(([l,v])=>'<div><small>'+l+'</small><b>'+esc(v)+'</b></div>').join('')+'</div>'+
   (reported.length?'<small>'+reported.length+' anotação(ões) manual(is) de musculação; não somadas às séries automáticas para evitar dupla contagem.</small>':'')+
   '<h3>Comparação antes e depois</h3>'+(pairs.length?pairs.map(p=>p.ambiguous?'<p>'+esc(p.label)+': há mais de uma pesagem ou ordem de horários incompatível. Vincule ao treino individual para comparar.</p>':'<div class="diary-entry"><b>'+esc(p.label)+'</b><p>'+fmt(p.before.kg)+' → '+fmt(p.after.kg)+' kg · '+signed(p.delta)+' kg ('+signed(p.pct,2)+'%)</p><small>'+p.before.at+' → '+p.after.at+(p.before.activityId?' · vínculo individual':' · contexto do dia')+'</small></div>').join(''):'<small>Registre uma pesagem antes e outra depois, no mesmo contexto ou atividade.</small>')+
   '<small>Variação imediata de massa corporal não equivale a gordura perdida nem mede sozinha desidratação. Alimentos, bebidas, suor, urina, roupa e balança influenciam. Não é recomendação para restringir líquidos.</small>'+
   '<h3>Tendência ao acordar · 7 dias</h3><div class="diary-grid diary-totals"><div><small>Média atual ('+trend.count+' dias)</small><b>'+fmt(trend.avg)+' kg</b></div><div><small>Semana anterior ('+prev.count+' dias)</small><b>'+fmt(prev.avg)+' kg</b></div></div>'+(trend.avg!=null&&prev.avg!=null?'<p>Diferença das médias: '+signed(trend.avg-prev.avg)+' kg ('+signed(100*(trend.avg-prev.avg)/prev.avg)+'%)</p>':'')+trendChart+'<small>Somente primeira pesagem ao acordar de cada dia; outras pesagens não entram na média.</small>'+
   '<h3>Atividades do dia</h3>'+(acts.length?acts.map(e=>'<div class="diary-lap">'+esc(e.label)+(e.type==='musculacao'&&e.series!=null?' · '+e.series+' séries':'')+(e.type==='corrida'&&e.seconds?' · '+fmt(e.seconds/60,1)+' min':'')+'</div>').join(''):'<small>Nenhum treino registrado nesta data.</small>');
   try{$('#wtBodyTrend').innerHTML=bodyTrendHTML(bodyTrend(all,read('mt3_medidas_v1'),date,Number(val('TrendDays'))))}catch(err){$('#wtBodyTrend').textContent='Evolução indisponível: '+err.message;}
   const host=$('#wtHistory');host.replaceChildren();
   const title=document.createElement('h3');title.textContent='Pesagens do dia';host.appendChild(title);
   for(const e of rows){const line=document.createElement('div');line.className='diary-entry';line.innerHTML='<b>'+e.at+' · '+fmt(e.kg)+' kg</b><p>'+esc(labels[e.when])+(e.context?' · '+esc(contexts[e.context]):'')+(e.activityLabel?' · '+esc(e.activityLabel):'')+'</p>'+(e.notes?'<div class="diary-notes">'+esc(e.notes)+'</div>':'')+'<div class="diary-top"><button type="button" class="alt wtEdit">Editar</button><button type="button" class="alt wtDelete">Excluir</button></div>';
    $('.wtEdit',line).onclick=()=>show(e);$('.wtDelete',line).onclick=()=>{if(!confirm('Excluir apenas esta pesagem?'))return;try{save(weights().filter(x=>x.id!==e.id));render();notify('Pesagem excluída.')}catch(err){notify(err.message,true)}};host.appendChild(line)}
   if(!rows.length){const p=document.createElement('p');p.textContent='Sem pesagens nesta data.';host.appendChild(p)}
  }catch(err){notify(err.message,true)}
 }
 $('#wtDay').max=dateLocal();$('#wtDay').value=dateLocal();$('#wtDay').onchange=render;$('#wtTrendDays').onchange=render;
 $('#wtNew').onclick=()=>show();$('#wtCancel').onclick=()=>{form.hidden=true;editing=null};$('#wtWhen').onchange=toggle;$('#wtContext').onchange=()=>links();$('#wtDate').onchange=()=>links();
 form.onsubmit=ev=>{ev.preventDefault();try{
  const all=weights(),old=editing?all.find(e=>e.id===editing):null;if(editing&&!old)throw Error('Registro não encontrado.');
  const e=normalize({date:val('Date'),at:val('At'),kg:val('Kg'),when:val('When'),context:val('Context'),activityId:val('Activity'),activityLabel:$('#wtActivity').selectedOptions[0]?.textContent,notes:val('Notes')},old);
  save(old?all.map(x=>x.id===e.id?e:x):[...all,e]);$('#wtDay').value=e.date;form.hidden=true;editing=null;render();notify('✓ Peso registrado.');
 }catch(err){notify(err.message,true)}};
 $('#wtCsv').onclick=()=>{try{const columns=['date','at','kg','when','context','activityId','activityLabel','notes'];const quote=x=>{let s=String(x??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};const csv='\uFEFF'+[columns,...weights().map(e=>columns.map(k=>e[k]))].map(r=>r.map(quote).join(';')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='pesagens-meu-treino-'+dateLocal()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),15000)}catch(err){notify(err.message,true)}};
 box.addEventListener('toggle',()=>{if(box.open)render()});
 window.addEventListener('meu-treino-dados-alterados',()=>{if(box.open)render()});
 window.addEventListener('meu-treino-restaurado',()=>{form.hidden=true;editing=null;if(box.open)render()});
}
mount();
})();