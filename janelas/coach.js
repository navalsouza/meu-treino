(function meuTreinoCoach(){
 'use strict';
 const H='mt3_sessoes_v1',R='mt3_recuperacao_v1',P='mt3_fase_v1',M='mt3_medidas_v1',ACTIVE='mt3_sessoes_ativas_v1',DIARY='mt3_diario_v1',WEIGHTS='mt3_pesagens_v1';
 const KEYS=[H,R,P,M,ACTIVE,DIARY,WEIGHTS];
 const VERSION_DB='meu_treino_versoes_v1';
 const PRIMARY='treino_cascata_timer_v1';
 const $=(sel,root=document)=>root.querySelector(sel);
 const $$=(sel,root=document)=>[...root.querySelectorAll(sel)];
 const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const read=(k,defaultValue)=>{try{return JSON.parse(localStorage.getItem(k))??defaultValue}catch{return defaultValue}};
 const save=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
 const hoje=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
 const stamp=()=>new Date().toISOString();
 const num=v=>{const n=Number(String(v??'').replace(',','.'));return Number.isFinite(n)&&n>=0?n:0};
 const money=n=>Number(n||0).toLocaleString('pt-BR',{maximumFractionDigits:1});
 const norm=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 // Nunca tratar JSON corrompido como histórico vazio: isso sobrescreveria registros.
 const getHistory=()=>{
  const raw=localStorage.getItem(H);if(raw===null)return [];
  let parsed;try{parsed=JSON.parse(raw)}catch{throw new Error('Histórico corrompido: não será substituído. Use um backup ou versão anterior.')}
  if(!Array.isArray(parsed))throw new Error('Formato de histórico inválido: cópia existente preservada.');
  return parsed;
 };
 const getActive=()=>{
  const raw=localStorage.getItem(ACTIVE);if(raw===null)return {};
  let parsed;try{parsed=JSON.parse(raw)}catch{throw new Error('Marcador de sessão inválido. Nenhum registro foi substituído.')}
  if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw new Error('Formato dos marcadores de sessão inválido.');
  return parsed;
 };
 function novoIdSessao(){return 's_'+(crypto.randomUUID?.()||Date.now().toString(36)+'_'+Math.random().toString(36).slice(2))}
 function sinalizarMudancaDados(){
  try{
   localStorage.setItem('mt2_dirty_at',String(Date.now()));
   window.dispatchEvent(new Event('meu-treino-dados-alterados'));
  }catch(err){console.warn('Não foi possível sinalizar alterações para sincronização',err)}
 }
 // Migração não destrutiva: conserva as sessões antigas; só adiciona identificação e encerramento.
 function migrarHistorico(){
  const hist=getHistory(),active=getActive(),day=hoje();
  let changed=false;
  for(let n=0;n<hist.length;n++){
   const h=hist[n];
   if(!h||!h.key||!h.fichaUid)continue;
   if(!h.sessionId){h.sessionId='antiga_'+n+'_'+h.key;changed=true}
   if(!h.startedAt){h.startedAt=h.updatedAt||h.date+'T12:00:00';changed=true}
   if(h.date<day&&!h.finishedAt){h.finishedAt=h.updatedAt||stamp();changed=true}
  }
  for(const [uid,key] of Object.entries(active)){
   const h=hist.find(x=>x.key===key&&x.fichaUid===uid&&!x.finishedAt&&x.date===day);
   if(!h){delete active[uid];changed=true}
  }
  for(const h of hist){
   if(!h||h.date!==day||h.finishedAt)continue;
   if(!active[h.fichaUid]){active[h.fichaUid]=h.key;changed=true}
   else if(active[h.fichaUid]!==h.key){h.finishedAt=h.updatedAt||stamp();changed=true}
  }
  if(changed){save(H,hist);save(ACTIVE,active);sinalizarMudancaDados()}
 }

 const groupName=(g)=>String(g||'').trim()||'Outros';
 const toInt=x=>Math.max(0,Math.round(num(x)));
 const getCurrent=()=>typeof dados==='undefined'?[]:dados;
 let lastError='',updating=false,decorating=false,refreshAt=0;
 function status(t,warning=false){lastError=warning?t:'';const el=$('#mt3Status');if(el){el.textContent=t;el.style.color=warning?'#fca5a5':'#86efac'}}
 function generateId(){return 'ex_'+(crypto.randomUUID?.()||Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,12))}
 function ensureIds(){
  let changed=false;
  for(const ficha of getCurrent())for(const group of ficha.grupos||[])for(const ex of group.ex||[]){
   if(!ex.mt3id){ex.mt3id=generateId();changed=true}
  }
  if(changed){
   try{localStorage.setItem(PRIMARY,JSON.stringify(getCurrent()))}
   catch(err){console.warn('Não foi possível registrar identificadores estáveis',err)}
  }
 }
 // Um registro por data e ficha. As opções do mesmo exercício são guardadas separadamente.
 function captureCompleted(){
  if(updating)return;
  const today=hoje(),all=getCurrent(),history=getHistory(),active=getActive();
  let changed=false,changedActive=false;
  // Sessões antigas de outros dias são encerradas automaticamente, sem apagar o registro.
  for(const [uid,key] of Object.entries(active)){
   const prev=history.find(h=>h.key===key&&h.fichaUid===uid);
   if(!prev||prev.finishedAt||prev.date!==today){
    if(prev&&!prev.finishedAt){prev.finishedAt=prev.updatedAt||stamp();
     if(prev.adaptacao)prev.resultadoSessao=prev.adaptacao.realizadas===0?'sem_execucao':prev.adaptacao.cobertas>=prev.adaptacao.previstas?'completa':'parcial';
     changed=true}
    delete active[uid];changedActive=true;
   }
  }
  for(let fi=0;fi<all.length;fi++){
   const f=all[fi];if(!f?.uid)continue;
   const exercises=[];
   for(const g of f.grupos||[])for(const ex of g.ex||[]){
    const opts=typeof opcoesExercicio==='function'?opcoesExercicio(ex):[{nome:ex.nome}];
    const option=Math.max(0,Math.min(opts.length-1,Number(ex.opcaoAtiva)||0));
    const variants={...(ex.registrosOpcoes||{})};
    variants[String(option)]={sets:ex.sets||[]};
    for(const [k,value] of Object.entries(variants)){
     const idx=Number(k);if(!Number.isInteger(idx)||idx<0||idx>=opts.length)continue;
     const sets=(value?.sets||[]).map((serie,si)=>({
       numero:si+1,kg:num(serie.kg),reps:toInt(serie.reps),
       rir:serie.rir===''||serie.rir==null?null:Math.min(5,toInt(serie.rir)),
       ok:!!serie.ok
     })).filter(v=>v.ok);
     if(!sets.length)continue;
     exercises.push({id:(ex.mt3id||`pos_${g.nome}_${ex.nome}`)+'_'+idx,
      baseId:ex.mt3id||'',opcao:idx,nome:opts[idx].nome||ex.nome,
      grupo:groupName(g.nome),sets});
    }
   }
   const adaptacao=typeof resumoAdaptativoFicha==='function'?resumoAdaptativoFicha(f):null;
   // O total de séries realizadas conta todas as opções. O cumprimento do plano
   // conta posições distintas, evitando contar duas alternativas como duas metas.
   let key=active[f.uid],found=key?history.findIndex(h=>h.key===key&&h.date===today&&!h.finishedAt):-1;
   if(found<0&&key){delete active[f.uid];changedActive=true;key=null}
   if(!exercises.length&&!adaptacao?.puladas&&found<0)continue;
   if(found<0){
    const sessionId=novoIdSessao();
    key=today+'|'+f.uid+'|'+sessionId;
    active[f.uid]=key;changedActive=true;
    history.push({key,sessionId,date:today,startedAt:stamp(),
     fichaUid:f.uid,fichaNome:f.nomePersonalizado||f.dia||`Ficha ${fi+1}`,
     exercises,adaptacao,updatedAt:stamp()});
    changed=true;
   }else{
    const old=history[found];
    const fichaNome=f.nomePersonalizado||f.dia||`Ficha ${fi+1}`;
    if(JSON.stringify(old.exercises)!==JSON.stringify(exercises)||old.fichaNome!==fichaNome||JSON.stringify(old.adaptacao??null)!==JSON.stringify(adaptacao)){
     history[found]={...old,exercises,adaptacao,fichaNome,updatedAt:stamp()};
     changed=true;
    }
   }
  }
  if(changed||changedActive){
   try{
    if(changed)save(H,history);
    if(changedActive)save(ACTIVE,active);
    sinalizarMudancaDados();
    const panel=$('#mt3Painel');
    if(panel?.open&&Date.now()-refreshAt>800){refreshAt=Date.now();drawPanel()}
   }catch(err){status('Histórico não salvo: espaço insuficiente. Exporte um backup.',true);throw err}
  }
 }
 // Encerra a sessão atual antes de avançar; dados terminados não poderão ser sobrescritos.
 function encerrarSessaoDaFicha(uid){
  if(!uid)return 0;
  // Se o histórico não puder ser gravado, NÃO zera as séries nem avança.
  captureCompleted();
  const before={};
  for(const key of [H,ACTIVE,PRIMARY])before[key]=localStorage.getItem(key);
  const active=getActive(),key=active[uid],hist=getHistory();
  const item=hist.find(h=>h.key===key&&!h.finishedAt);
  const ficha=getCurrent().find(f=>f.uid===uid),flags=[],opcoesAntes=[],adaptacoesAntes=[];
  if(ficha){
   for(const grupo of ficha.grupos||[])for(const ex of grupo.ex||[]){
    adaptacoesAntes.push([ex,ex.adaptacaoSessao]);
    if(Array.isArray(ex.ordemAbas)&&ex.ordemAbas.length){
     opcoesAntes.push([ex,Object.fromEntries(['sets','registrosOpcoes','carga','opcaoAtiva','ultimaOpcaoExecutada'].map(k=>[k,ex[k]]))]);
    }
    for(const set of ex.sets||[])flags.push([set,!!set.ok]);
    for(const rec of Object.values(ex.registrosOpcoes||{}))for(const set of rec.sets||[])flags.push([set,!!set.ok]);
   }
  }
  let total=0;
  try{
   if(item){
    item.finishedAt=stamp();
    if(item.adaptacao)item.resultadoSessao=item.adaptacao.realizadas===0?'sem_execucao':item.adaptacao.cobertas>=item.adaptacao.previstas?'completa':'parcial';
    total=(item.exercises||[]).reduce((n,e)=>n+(e.sets||[]).length,0);
    save(H,hist);
   }
   delete active[uid];save(ACTIVE,active);
   // Cargas e repetições continuam. Só a marcação de série concluída reinicia.
   for(const [set] of flags)set.ok=false;
   for(const [ex] of adaptacoesAntes)delete ex.adaptacaoSessao;
   if(typeof selecionarPrincipalNovaSessao==='function'){
    for(const [ex] of opcoesAntes)selecionarPrincipalNovaSessao(ex);
   }
   updating=true;
   try{salvar()}finally{updating=false}
   sinalizarMudancaDados();
   return total;
  }catch(err){
   for(const [set,ok] of flags)set.ok=ok;
   for(const [ex,adapt] of adaptacoesAntes){if(adapt===undefined)delete ex.adaptacaoSessao;else ex.adaptacaoSessao=adapt}
   for(const [ex,campos] of opcoesAntes){
    for(const [k,v] of Object.entries(campos)){if(v===undefined)delete ex[k];else ex[k]=v}
   }
   for(const [k,v] of Object.entries(before)){
    try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}
    catch(rollbackErr){console.error('Falha na restauração de emergência',rollbackErr)}
   }
   throw new Error('A sessão não foi encerrada porque não foi possível preservar todos os registros. '+err.message);
  }
 }
 function allSets(days=9999){
  const min=new Date();min.setDate(min.getDate()-days+1);
  const d0=`${min.getFullYear()}-${String(min.getMonth()+1).padStart(2,'0')}-${String(min.getDate()).padStart(2,'0')}`;
  return getHistory().filter(h=>h.date>=d0).flatMap(h=>(h.exercises||[]).flatMap(e=>(e.sets||[]).map(s=>({...s,date:h.date,grupo:e.grupo,nome:e.nome,baseId:e.baseId,opcao:e.opcao,uid:h.fichaUid,ficha:h.fichaNome}))));
 }
 function idsExercicio(e){return [e?.mt3id,e?.mt3legacyId].filter(Boolean)}
 function registroDoExercicio(reg,e,option){return idsExercicio(e).includes(reg?.baseId)&&reg?.opcao===option}
 function dataBR(value){return String(value??'').replace(/^(\d{4})-(\d{2})-(\d{2})$/,'$3/$2/$1')}
 function progressionSets(items){return (Array.isArray(items)?items:[]).filter(s=>s&&s.ok!==false&&Number.isFinite(Number(s.kg))&&Number(s.kg)>0&&Number.isInteger(Number(s.reps))&&Number(s.reps)>0)}
 function progressionRange(value){
  const m=String(value??'').trim().match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/);
  if(!m)return null;const low=Number(m[1]),high=Number(m[2]||m[1]);return low>0&&high>=low&&high<=100?{low,high}:null;
 }
 function progressionAdvice(items,exercise,finished){
  const sets=progressionSets(items),range=progressionRange(exercise.reps),planned=Number(exercise.series);
  const complete=!!range&&Number.isInteger(planned)&&planned>0&&sets.length>=planned&&sets.length===items.length&&sets.every(s=>Number(s.reps)>=range.high);
  const same=sets.length>0&&sets.every(s=>Number(s.kg)===Number(sets[0].kg));
  const known=sets.every(s=>s.rir!==null&&s.rir!==undefined&&s.rir!==''&&Number.isFinite(Number(s.rir))&&Number(s.rir)>=0&&Number(s.rir)<=5);
  const effort=known&&sets.every(s=>Number(s.rir)>=1);
  const ready=finished&&complete&&same&&effort;
  let detail;
  if(!sets.length)detail='Sem séries com carga e repetições válidas para comparar.';
  else if(!finished)detail='Sessão em andamento. Encerre o treino para avaliar a progressão.';
  else if(complete&&!known)detail='Meta de repetições atingida. Registre o RIR de todas as séries antes de decidir aumentar a carga.';
  else if(complete&&!effort)detail='Meta atingida com esforço máximo em alguma série. Considere repetir a carga.';
  else if(ready)detail='Meta atingida com RIR ≥ 1. Se técnica e recuperação estiverem boas, considere a menor subida de carga disponível.';
  else if(complete&&!same)detail='Cargas diferentes entre séries. Compare séries equivalentes antes de decidir aumentar.';
  else if(range&&sets.some(s=>Number(s.reps)<range.low))detail='Há séries abaixo da meta mínima. Priorize técnica e recuperação antes de aumentar a carga.';
  else if(range)detail='Progrida gradualmente até '+range.high+' repetições em todas as séries previstas.';
  else detail='Compare carga, repetições e esforço nas próximas sessões.';
  return {detail,ready};
 }
 function progressionHistory(history,f,e,option){
  return history.filter(h=>h&&h.fichaUid===f.uid&&h.date<=hoje()).flatMap(h=>{
   const ex=(h.exercises||[]).find(x=>registroDoExercicio(x,e,option)&&progressionSets(x.sets).length);
   return ex?[{date:h.date,startedAt:h.startedAt||h.updatedAt||h.date,finished:!!h.finishedAt,sets:ex.sets}]:[];
  }).sort((a,b)=>String(b.startedAt).localeCompare(String(a.startedAt)));
 }
 function nextProgress(e,f,gi,ei){
  const sets=(e.sets||[]).filter(v=>v.ok);
  if(sets.length)return progressionAdvice(sets,e,false).detail;
  const last=progressionHistory(getHistory(),f,e,Number(e.opcaoAtiva)||0).find(x=>x.finished);
  if(!last)return 'Registre suas séries para receber sugestões de progressão com base no desempenho real.';
  return 'Último treino encerrado ('+dataBR(last.date)+'): '+progressionAdvice(last.sets,e,true).detail;
 }
 function consultProgress(f,e,option=0){
  const matches=progressionHistory(getHistory(),f,e,option),last=matches[0];
  if(!last)return {summary:'Nenhuma série com carga registrada no histórico desta opção.',detail:'Registre séries para gerar uma recomendação.',ready:false};
  const before=matches.slice(1).find(x=>x.finished),items=progressionSets(last.sets),best=Math.max(...items.map(s=>Number(s.kg)));
  const previous=before?progressionSets(before.sets):[],previousBest=previous.length?Math.max(...previous.map(s=>Number(s.kg))):null;
  const volume=items.reduce((n,s)=>n+Number(s.kg)*Number(s.reps),0),prevVolume=previous.reduce((n,s)=>n+Number(s.kg)*Number(s.reps),0);
  const comparison=previousBest===null?'': ' · anterior: '+money(previousBest)+' kg; volume '+money(prevVolume)+' kg × rep.';
  const advice=progressionAdvice(last.sets,e,last.finished);
  return {summary:dataBR(last.date)+' · '+(last.finished?'Encerrada':'Em andamento')+' · '+items.length+' séries · melhor carga '+money(best)+' kg · volume '+money(volume)+' kg × rep.'+comparison,...advice};
 }
function fillAdvancedProgress(){
 const select=$('#mt3ProgressSelect'),host=$('#mt3ProgressInfo');if(!select||!host)return;
 select.replaceChildren();
 for(let di=0;di<getCurrent().length;di++){
  const f=getCurrent()[di];
  for(let gi=0;gi<(f.grupos||[]).length;gi++)for(let ei=0;ei<(f.grupos[gi].ex||[]).length;ei++){
   const e=f.grupos[gi].ex[ei];
   const opts=typeof opcoesExercicio==='function'?opcoesExercicio(e):[{nome:e.nome}];
   for(let ai=0;ai<opts.length;ai++){
    if(ai>0&&Number(e.opcaoAtiva)!==ai&&!(e.abasVisiveis||[]).includes(ai)&&!getHistory().some(h=>h.fichaUid===f.uid&&(h.exercises||[]).some(x=>registroDoExercicio(x,e,ai))))continue;
    const option=document.createElement('option');
    option.value=[di,gi,ei,ai].join('|');
    option.textContent=(typeof rotuloTreino==='function'?rotuloTreino(di):'Ficha '+(di+1))+' · '+opts[ai].nome;
    select.appendChild(option);
   }
  }
 }
 if(!select.options.length){host.textContent='Cadastre exercícios para consultar a progressão.';return}
 select.onchange=()=>{
  const [di,gi,ei,ai]=select.value.split('|').map(Number);
  const f=getCurrent()[di],e=f?.grupos?.[gi]?.ex?.[ei];
  if(!e){host.textContent='Exercício não encontrado.';return}
  const result=consultProgress(f,e,ai);
  host.replaceChildren();
  const first=document.createElement('strong');first.textContent=result.summary;
  const info=document.createElement('p');info.textContent=result.detail;
  host.append(first,info);
  updateAdvancedRest();
 };
 select.onchange();
}
function restAdvice(f,e,ai=0){
 const group=(f.grupos||[]).find(g=>(g.ex||[]).includes(e))?.nome||'';
 const options=typeof opcoesExercicio==='function'?opcoesExercicio(e):[{nome:e.nome}];
 const op=options[ai]||options[0];
 const existing=typeof descansoDaOpcao==='function'?descansoDaOpcao(e,op.nome,group,ai):{series:Number(e.desc)||120,troca:Number(e.descTroca)||90};
 let bump=0;
 const notes=[];
 const rec=recoveryContext(read(R,{})[hoje()]||{},diaryRecovery());
 if(Number(rec.energia)>0&&Number(rec.energia)<=2||Number(rec.sono)>0&&Number(rec.sono)<=2||Number(rec.dor)>=4){bump+=30;notes.push('recuperação limitada')}
 const legs=/quadriceps|posterior|gluteo|perna|panturrilha|adutor|abdutor/.test(norm(group));
 if(legs&&(rec.corrida==='forte'||rec.corrida==='moderada')){bump+=30;notes.push('corrida recente antes de pernas')}
 const hist=getHistory().filter(h=>h.fichaUid===f.uid).sort((a,b)=>String(b.startedAt||b.updatedAt||b.date).localeCompare(String(a.startedAt||a.updatedAt||a.date)));
 const last=hist.map(h=>(h.exercises||[]).find(x=>registroDoExercicio(x,e,ai)&&(x.sets||[]).length>=2)).find(Boolean);
 if(last){
  const items=last.sets.filter(x=>x.kg>0&&x.reps>0);
  if(items.length>=2){
   const first=items[0],lastSet=items[items.length-1];
   if(Math.abs(lastSet.kg-first.kg)<.01&&lastSet.reps<first.reps*.8){bump+=30;notes.push('queda de repetições com a mesma carga')}
  }
  if(items.some(x=>x.rir===0)){bump+=15;notes.push('série próxima da falha')}
 }
 const recommended=Math.min(360,Math.max(existing.series,existing.series+bump));
 return {series:existing.series,troca:existing.troca,recommended,
  reason:notes.length?'Ajuste sugerido por '+notes.join(', ')+'.':'Sem indicadores suficientes de queda de rendimento; manter o intervalo atual é uma boa referência.',
  changed:recommended>existing.series};
}
function updateAdvancedRest(){
 const select=$('#mt3ProgressSelect'),host=$('#mt3RestInfo'),button=$('#mt3ApplyRest');if(!select||!host||!button)return;
 const [di,gi,ei,ai]=select.value.split('|').map(Number);
 const f=getCurrent()[di],e=f?.grupos?.[gi]?.ex?.[ei];if(!e){host.textContent='Exercício indisponível.';button.disabled=true;return}
 const outcome=restAdvice(f,e,ai);
 host.textContent='Entre séries: '+outcome.series+' s · Sugestão: '+outcome.recommended+' s. '+outcome.reason;
 button.disabled=!outcome.changed;
 button.textContent=outcome.changed?'Aplicar '+outcome.recommended+' s entre séries':'Manter descanso atual';
 button.onclick=()=>{
  if(!outcome.changed)return;
  if(!confirm('Atualizar somente o intervalo entre séries deste exercício para '+outcome.recommended+' segundos?'))return;
  if(ai===0)e.desc=outcome.recommended;
  else{
   e.descansosOpcoes ||= {};
   e.descansosOpcoes[String(ai)]={series:outcome.recommended,troca:outcome.troca};
  }
  e.descansoPlanoVersao=typeof DESCANSO_VERSAO==='number'?DESCANSO_VERSAO:1;
  salvar();render();drawPanel();
 };
}
 function injectStyle(){
  if($('#mt3Styles'))return;
  const st=document.createElement('style');st.id='mt3Styles';
  st.textContent=`
  .mt3-wrap{background:#121f35;border:1px solid #365073;border-radius:17px;margin:18px 0;padding:14px;color:#e2e8f0}
  .mt3-wrap>summary{font-size:16px;font-weight:800;cursor:pointer;color:#eef5ff}
  .mt3-wrap h3{font-size:14px;margin:15px 0 8px;color:#dceaff}
  .mt3-wrap p,.mt3-wrap small{font-size:12px;color:#a9bbd5;line-height:1.5}
  .mt3-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:11px 0}
  .mt3-metric{border:1px solid #314561;border-radius:11px;padding:11px;background:#0b1729}
  .mt3-metric strong{display:block;font-size:22px;color:#fff;margin:5px 0}
  .mt3-metric span{font-size:11px;color:#9bb4d8}
  .mt3-bar{margin:7px 0 11px}.mt3-bar>div{height:7px;background:#293b56;border-radius:99px;overflow:hidden}.mt3-bar i{display:block;height:7px;background:#467deb;border-radius:99px}
  .mt3-row{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12px;margin:6px 0}
  .mt3-subpanel{margin:9px 0;padding:9px;border:1px solid #2d4464;border-radius:10px;background:#0b182b}
  .mt3-subpanel summary{font-size:12px;cursor:pointer;font-weight:700}
  .mt3-subpanel button{font-size:12px;padding:9px;border-radius:8px}
  .mt3-subpanel button:disabled{opacity:.48}
  .mt3-actions{display:flex;flex-wrap:wrap;gap:7px;margin:9px 0}
  .mt3-actions button{font-size:12px;padding:9px 10px;border-radius:9px}
  .mt3-wrap label{display:grid;gap:4px;font-size:12px;margin:7px 0;color:#bfcfe5}
  .mt3-wrap input,.mt3-wrap select{width:100%;box-sizing:border-box;background:#0b1729;color:white;border:1px solid #405878;border-radius:8px;padding:9px}
  .mt3-note{border:1px solid #34516a;border-radius:9px;background:#0a182a;padding:9px;margin:8px 0;font-size:12px;line-height:1.45}
  .mt3-history{max-height:300px;overflow:auto}.mt3-history-item{padding:8px;border-bottom:1px solid #30435f;font-size:12px}
  .mt3-cal{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:8px 0}
  .mt3-date{text-align:center;padding:7px 0;font-size:10px;border:1px solid #2a405f;border-radius:6px;color:#6d83a5}
  .mt3-date.done{background:#215c91;border-color:#75b9fc;color:white}
  .mt3-readiness{font-size:12px;color:#bfdbfe;margin-top:7px}
  /* O RIR ocupa a quarta coluna da mesma linha; em branco até ser preenchido. */
  .mt3-rir{display:block;width:100%;min-width:0;height:44px;margin:0;white-space:nowrap;
    background:#0d1728;border:1px solid #3e526c;border-radius:11px;color:#f1f5f9;
    font-size:15px;padding:6px 5px;box-sizing:border-box}
  .mt3-order-block{margin:10px 0 5px;padding:8px;border:1px solid #314968;border-radius:10px}
  .mt3-order-block>summary{font-size:12px;font-weight:650;cursor:pointer;color:#b6c9e7}
  .mt3-order-content{padding:6px 0}
  .mt3-order-content h4{font-size:11px;color:#8fb0d9;margin:10px 0 7px}
  .mt3-order-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:5px 0;padding:5px 7px;border-radius:8px;background:#0e1c30}
  .mt3-order-row>span{font-size:12px;line-height:1.3;flex:1;min-width:0;overflow-wrap:anywhere}
  .mt3-order-buttons{display:flex;gap:5px;flex-shrink:0}
  .mt3-order-buttons button{font-size:16px;min-width:34px;min-height:34px;padding:3px 7px;background:#263a56;border:1px solid #395475;border-radius:7px;color:#dceaff}
  .mt3-order-buttons button:disabled{opacity:.3}
  .mt3-order-status{font-size:11px;color:#b8cee8;min-height:12px;margin:6px 0}
  .mt3-chart{width:100%;height:175px;display:block;background:#0c192c;border:1px solid #304660;border-radius:11px;margin:8px 0}
  .mt3-muscle-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:10px 0}
  .mt3-muscle-side{background:#0a1728;border:1px solid #2e4562;border-radius:12px;padding:10px}
  .mt3-muscle-side h4{font-size:12px;color:#e2e8f0;margin:0 0 10px}
  .mt3-heat-line{margin:9px 0}
  .mt3-heat-caption{font-size:10px;color:#e0e9f6;display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap}
  .mt3-heat-caption small{font-size:9px;color:#91a9c7}
  .mt3-heat-track{height:7px;background:#22334b;border-radius:10px;overflow:hidden;margin-top:4px}
  .mt3-heat-track i{height:100%;display:block;border-radius:10px}
  .mt3-heat-level-0{background:transparent}.mt3-heat-level-1{background:#547ca8}.mt3-heat-level-2{background:#529cda}.mt3-heat-level-3{background:#497ce3}.mt3-heat-level-4{background:#f28c55}
  @media(max-width:390px){.mt3-muscle-grid{grid-template-columns:1fr}}
  .mt3-gallery{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0}
  .mt3-gallery figure{margin:0;padding:6px;background:#0a1728;border:1px solid #2e4562;border-radius:10px}
  .mt3-gallery img{width:100%;max-height:180px;object-fit:contain;display:block}
  .mt3-gallery figcaption{font-size:10px;color:#b5cae6;line-height:1.35;margin-top:5px}

  @media (max-width:370px){.mt3-grid{grid-template-columns:1fr}}
  `;
  document.head.appendChild(st);
 }
 function makePanel(){
  if($('#mt3Painel'))return;
  injectStyle();
  const app=$('#app');if(!app)return;
  const panel=document.createElement('details');panel.className='mt3-wrap';panel.id='mt3Painel';
  panel.innerHTML='<summary>📈 Evolução e treino inteligente</summary><div id="mt3Body"><p>Abra este painel para ver seus dados e recomendações.</p></div>';
  app.parentNode.insertBefore(panel,app);
  panel.addEventListener('toggle',()=>{
   if(!panel.open)return;
   try{drawPanel()}catch(err){
    const host=$('#mt3Body');if(!host)return;
    host.replaceChildren();
    const warning=document.createElement('p');
    warning.textContent='⚠️ O painel não conseguiu ler os registros: '+err.message+' Os dados existentes não serão substituídos.';
    const action=document.createElement('button');action.type='button';
    action.textContent='Abrir Ajustes para exportar backup';
    action.onclick=()=>$('#abrirAjustes')?.click();
    host.append(warning,action);
   }
  });
 }
function weeklyMuscleActivation(days=7){
 const cutoff=new Date();cutoff.setDate(cutoff.getDate()-days+1);
 const min=cutoff.getFullYear()+'-'+String(cutoff.getMonth()+1).padStart(2,'0')+'-'+String(cutoff.getDate()).padStart(2,'0');
 const result={};
 const add=(key,kind,sets)=>{
  if(!key)return;
  const slot=result[key]||(result[key]={key,principal:0,auxiliar:0,total:0});
  slot[kind]+=sets;slot.total+=kind==='auxiliar'?sets*.35:sets;
 };
 for(const h of getHistory()){
  if(h.date<min)continue;
  for(const e of h.exercises||[]){
   const count=(e.sets||[]).filter(s=>s.ok).length;
   if(!count)continue;
   const m=typeof musculosDoExercicio==='function'?musculosDoExercicio(e.nome,e.grupo):{principais:[norm(e.grupo).replace(/\s+/g,'_')],indiretos:[]};
   for(const key of m.principais||[])add(key,'principal',count);
   for(const key of m.indiretos||[])add(key,'auxiliar',count);
   const name=norm(e.nome);
   if((m.principais||[]).includes('peito')){
    const key=/inclinado|superior/.test(name)?'peito_superior':/declinado|inferior/.test(name)?'peito_inferior':'peito_medio';
    add(key,'principal',count);
   }
  }
 }
 return result;
}
function renderMuscleHeatmap(){
 const host=$('#mt3MuscleDetail');if(!host)return;
 host.replaceChildren();
 const values=weeklyMuscleActivation(7);
 const labels={peito:'Peitoral total',peito_superior:'Peitoral superior (ênfase)',peito_medio:'Peitoral médio (ênfase)',peito_inferior:'Peitoral inferior (ênfase)',deltoide_anterior:'Deltoide anterior',deltoide_lateral:'Deltoide lateral',deltoide_posterior:'Deltoide posterior',biceps:'Bíceps',triceps:'Tríceps',braquiorradial:'Braquiorradial',reto_abdominal:'Reto abdominal',obliquos:'Oblíquos',quadriceps:'Quadríceps',adutores:'Adutores',dorsais:'Grande dorsal',romboides:'Romboides',trapezio:'Trapézio',eretores:'Eretores da coluna',gluteos:'Glúteos',posterior:'Posteriores da coxa',panturrilhas:'Panturrilhas',tibial:'Tibial'};
 const anterior=['peito','peito_superior','peito_medio','peito_inferior','deltoide_anterior','deltoide_lateral','biceps','triceps','braquiorradial','reto_abdominal','obliquos','quadriceps','adutores'];
 const posterior=['dorsais','romboides','trapezio','deltoide_posterior','eretores','gluteos','posterior','panturrilhas','tibial'];
 const max=Math.max(1,...Object.values(values).map(m=>m.total));
 for(const [title,keys] of [['Frente / regiões anteriores',anterior],['Costas / regiões posteriores',posterior]]){
  const part=document.createElement('section');part.className='mt3-muscle-side';
  const heading=document.createElement('h4');heading.textContent=title;part.appendChild(heading);
  for(const key of keys){
   const v=values[key]||{principal:0,auxiliar:0,total:0};
   const block=document.createElement('div');block.className='mt3-heat-line';
   const cap=document.createElement('div');cap.className='mt3-heat-caption';
   const name=document.createElement('span');name.textContent=labels[key]||key.replace(/_/g,' ');
   const nums=document.createElement('small');nums.textContent=v.principal+' principais'+(v.auxiliar?' · '+v.auxiliar+' auxiliares':'');
   cap.append(name,nums);
   const track=document.createElement('div');track.className='mt3-heat-track';
   const fill=document.createElement('i');fill.style.width=(v.total?Math.max(3,Math.round(100*v.total/max)):0)+'%';
   const strength=Math.max(0,Math.min(4,Math.ceil(v.total/max*4)));fill.className='mt3-heat-level-'+strength;
   track.appendChild(fill);block.append(cap,track);part.appendChild(block);
  }
  host.appendChild(part);
 }
}
 function contaFoco(sets,foco){
  const f=norm(foco),group=norm(sets.grupo),name=norm(sets.nome);
  if(f.includes('peitoral superior'))return group.includes('peito')&&name.includes('inclinado');
  if(f.includes('deltoide lateral'))return name.includes('elevacao lateral')||name.includes('deltoide lateral');
  if(f.includes('braco'))return group.includes('biceps')||group.includes('triceps');
  const simpl=f.slice(0,5);
  return group.includes(simpl)||name.includes(simpl);
 }
// Read the diary without altering it. Missing time or effort is not estimated.
function recentRuns(entries,now=Date.now()){
 const limit=now-86400000, known=[],uncertain=[],seen=new Set();
 if(!Array.isArray(entries))return {known,uncertain,km:0,seconds:0,intensity:'',available:false};
 const today=new Date(now),yesterday=new Date(now-86400000);
 const day=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 for(const e of entries){
  if(!e||e.type!=='corrida'||typeof e.id!=='string'||seen.has(e.id)||typeof e.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(e.date))continue;
  seen.add(e.id);
  if(e.date>day(today))continue;
  const validTime=typeof e.at==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(e.at);
  const seconds=typeof e.seconds==='number'&&Number.isFinite(e.seconds)&&e.seconds>0?e.seconds:null;
  const km=typeof e.km==='number'&&Number.isFinite(e.km)&&e.km>0?e.km:null;
  const intensity=['leve','moderada','forte'].includes(e.intensity)?e.intensity:'';
  // Use the diary's editable date/time; do not silently override it with imported metadata.
  const start=validTime?new Date(e.date+'T'+e.at+':00').getTime():NaN;
  const item={id:e.id,date:e.date,km,seconds,intensity};
  if(!Number.isFinite(start)){if(e.date>=day(yesterday))uncertain.push(item);continue}
  if(start>now)continue;
  if(seconds===null){if(start>=limit)uncertain.push(item);continue}
  const end=start+seconds*1000;
  if(end>now){uncertain.push(item);continue}
  if(end>=limit)known.push(item);
 }
 const rank={leve:1,moderada:2,forte:3};
 const intensity=known.reduce((best,e)=>rank[e.intensity]>(rank[best]||0)?e.intensity:best,'');
 return {known,uncertain,km:known.reduce((n,e)=>n+(e.km||0),0),seconds:known.reduce((n,e)=>n+(e.seconds||0),0),intensity,available:true};
}
function diaryRecovery(now=Date.now()){
 try{const raw=localStorage.getItem(DIARY);return recentRuns(raw===null?[]:JSON.parse(raw),now)}
 catch{return recentRuns(null,now)}
}
function recoveryContext(r,diary){
 const rank={nao:0,leve:1,moderada:2,forte:3};
 const recorded=Object.prototype.hasOwnProperty.call(rank,r.corrida)?r.corrida:'';
 const run=(rank[diary.intensity]||0)>(rank[recorded]||0)?diary.intensity:recorded;
 return {...r,corrida:run,diaryRecent:diary.known.length,diaryUncertain:diary.uncertain.length,diaryAvailable:diary.available};
}
function recoveryAdvice(r={},groups=[]){
 if(!r.energia&&!r.sono&&!r.dor&&!r.corrida&&!r.diaryRecent&&!r.diaryUncertain)return 'Registre energia, sono, dor muscular e eventual corrida. Esses dados servem como contexto, não como diagnóstico.';
 const energy=Number(r.energia)||3,sleep=Number(r.sono)||3,soreness=Number(r.dor)||1;
 const run=r.corrida||'nao';
 const legs=groups.some(g=>/quadriceps|posterior|perna|gluteo|panturrilha|adutor|abdutor/.test(norm(g)));
 const reasons=[];
 if(energy<=2)reasons.push('energia baixa');
 if(sleep<=2)reasons.push('sono ruim');
 if(soreness>=4)reasons.push('dor muscular elevada');
 if(run==='forte')reasons.push('corrida exigente nas últimas 24 horas');
 if(run==='moderada'&&legs)reasons.push('corrida recente antes do treino de pernas');
 if(reasons.length){
  return 'Recuperação merece atenção ('+reasons.join(', ')+'). Considere menos séries exigentes, técnica mais conservadora e/ou descansos maiores; observe a evolução.';
 }
 if((r.diaryRecent||r.diaryUncertain)&&!['leve','moderada','forte'].includes(run))return 'Há corridas recentes ou com horário/duração incompletos no diário. Confira o esforço percebido e a recuperação antes de progredir.';
 if(run==='leve')return 'Corrida leve registrada. Verifique como as pernas respondem antes de aumentar carga ou volume.';
 return 'Sem sinais relevantes de recuperação limitada nos registros informados. Continue observando desempenho, esforço e técnica.';
}

 function comparativoSessao(h){
  const anterior=getHistory().filter(x=>x.fichaUid===h.fichaUid&&x.key!==h.key&&x.finishedAt&&String(x.startedAt||x.updatedAt||x.date)<String(h.startedAt||h.updatedAt||h.date)).sort((a,b)=>String(b.startedAt||b.updatedAt||b.date).localeCompare(String(a.startedAt||a.updatedAt||a.date)));
  const linhas=[];
  for(const e of h.exercises||[]){
   const current=(e.sets||[]).filter(s=>s.kg>0&&s.reps>0);
   if(!current.length)continue;
   const previous=anterior.map(x=>(x.exercises||[]).find(z=>z.baseId===e.baseId&&z.opcao===e.opcao&&(z.sets||[]).some(s=>s.kg>0&&s.reps>0))).find(Boolean);
   const now=Math.max(...current.map(s=>s.kg));
   const prev=previous?Math.max(...previous.sets.filter(s=>s.kg>0&&s.reps>0).map(s=>s.kg)):null;
   const change=prev>0?(now-prev)/prev*100:null;
   linhas.push({nome:e.nome,now,prev,change});
  }
  return linhas;
 }
 function htmlAdaptacaoSessao(h){
  const r=h.adaptacao;if(!r)return '';
  const pct=r.previstas?Math.round(100*r.cobertas/r.previstas):0;
  const title=h.finishedAt?(r.realizadas===0?'Sem execução':r.cobertas>=r.previstas?'Completa':'Parcial'):'Em andamento';
  const detalhes=(r.itens||[]).filter(e=>e.puladas?.length||e.realizadas||e.pendentes).map(e=>{
   const skips=e.puladas?.length?'<small>'+e.puladas.map(p=>'S'+p.numero+': '+esc(p.motivo)).join(' · ')+'</small>':'';
   return '<div class="mt3-history-item"><b>'+esc(e.nome)+'</b> · '+e.realizadas+' realizadas de '+e.previstas+' previstas'+(e.puladas?.length?' · '+e.puladas.length+' puladas':'')+(e.pendentes?' · '+e.pendentes+(h.finishedAt?' não realizadas':' pendentes'):'')+' '+skips+'</div>';
  }).join('');
  const comps=comparativoSessao(h).map(e=>'<div class="mt3-history-item">'+esc(e.nome)+' · '+(e.prev===null?'Sem referência anterior':money(e.prev)+' → ') +money(e.now)+' kg'+(e.change===null?'':' · '+(e.change>0?'+':'')+e.change.toFixed(1).replace('.',',')+'%')+'</div>').join('');
  return '<details class="mt3-subpanel"><summary>'+esc(title)+' · '+pct+'% das posições previstas realizadas</summary><p>'+r.realizadas+' séries realizadas · '+r.previstas+' previstas · '+r.puladas+' puladas · '+r.pendentes+(h.finishedAt?' não realizadas':' pendentes')+'</p>'+detalhes+(comps?'<h4>Maior carga: sessão anterior → atual</h4>'+comps+'<small>Comparação da mesma opção e exercício; não é uma estimativa de ganho muscular.</small>':'')+'</details>';
 }
 // Only explicitly entered fields for today's record; preserve all other history.
 function mergeBodyMeasure(rows,date,fields){
  if(!Array.isArray(rows)||rows.some(x=>!x||typeof x!=='object'||Array.isArray(x)||typeof x.data!=='string'))throw Error('Histórico de medidas inválido. Cópia preservada.');
  const matches=rows.filter(x=>x.data===date);if(matches.length>1)throw Error('Há medidas conflitantes nesta data. Confira o backup.');
  const patch={};for(const k of ['peso','cintura','peito','braco']){
   const v=String(fields[k]??'').trim();if(!v)continue;
   const n=Number(v.replace(',','.'));if(!Number.isFinite(n)||n<=0||n>500)throw Error('Informe uma medida positiva válida.');
   patch[k]=n;
  }
  if(!Object.keys(patch).length)throw Error('Informe pelo menos uma medida.');
  return matches.length?rows.map(x=>x.data===date?{...x,...patch}:x):[...rows,{data:date,...patch}];
 }
 // Consolidated advice, not a prescription: no training or health data is written.
 function trainingOverview(f,history,recovery,diary){
  const groups=(f?.grupos||[]).map(g=>g.nome);
  const context=recoveryContext(recovery,diary);
  const legs=groups.some(g=>/quadriceps|posterior|perna|gluteo|panturrilha|adutor|abdutor/.test(norm(g)));
  const reasons=[];
  const known=v=>v!==null&&v!==undefined&&v!==''&&Number.isInteger(Number(v))&&Number(v)>=1&&Number(v)<=5;
  if(known(context.energia)&&Number(context.energia)<=2)reasons.push('energia baixa');
  if(known(context.sono)&&Number(context.sono)<=2)reasons.push('sono ruim');
  if(known(context.dor)&&Number(context.dor)>=4)reasons.push('dor muscular elevada');
  if(context.corrida==='forte'||(legs&&context.corrida==='moderada'))reasons.push('corrida recente exigente para a ficha');
  const missing=['energia','sono','dor'].filter(k=>!known(context[k]));
  const runUncertain=!diary.available||diary.uncertain.length>0||diary.known.some(x=>!x.intensity);
  const review=missing.length>0||runUncertain;
  const exercises=[];
  for(const g of f?.grupos||[])for(const e of g.ex||[]){
   const options=typeof opcoesExercicio==='function'?opcoesExercicio(e):[{nome:e.nome}];
   const option=Math.max(0,Math.min(options.length-1,Number(e.opcaoAtiva)||0));
   const last=progressionHistory(history,f,e,option)[0];
   const active=(e.sets||[]).some(s=>s.ok);
   const advice=last?progressionAdvice(last.sets,e,last.finished):null;
   let status='manter',detail=advice?.detail||'Registre séries, carga e RIR para obter uma referência.';
   if(!last&&!active)status='sem-dados';
   else if(active||last&&!last.finished){status='em-andamento';detail='Conclua a sessão antes de avaliar nova progressão.';}
   else if(advice?.ready){
    if(reasons.length){status='recuperar';detail='Meta anterior atingida; priorize recuperação antes de subir carga.';}
    else if(review){status='conferir';detail='Meta anterior atingida; confira os dados de recuperação e corrida antes de decidir.';}
    else{status='considerar';detail=advice.detail;}
   }
   exercises.push({nome:options[option]?.nome||e.nome||'Exercício',grupo:g.nome,status,detail});
  }
  return {exercises,reasons,missing,runUncertain,level:reasons.length?'atenção':review?'conferir':'contexto registrado'};
 }
 function trainingOverviewHTML(result){
  const labels={'manter':'Consolidar carga','sem-dados':'Sem histórico suficiente','em-andamento':'Sessão em andamento','recuperar':'Priorizar recuperação','conferir':'Conferir recuperação','considerar':'Pode considerar progressão'};
  const count=k=>result.exercises.filter(x=>x.status===k).length;
  return '<div class="mt3-note"><b>Ficha exibida · '+esc(result.level)+'</b><p>'+esc(result.reasons.length?result.reasons.join(' · '):result.missing.length?'Complete o registro de recuperação.':'Observe técnica, esforço e recuperação.')+'</p>'+(result.runUncertain?'<p>Dados de corrida incompletos ou indisponíveis; não presumimos intensidade.</p>':'')+'<div class="mt3-grid">'+[['Possível progressão',count('considerar')],['Consolidar / conferir',count('manter')+count('recuperar')+count('conferir')],['Sem referência',count('sem-dados')],['Em andamento',count('em-andamento')]].map(([n,v])=>'<div class="mt3-metric"><span>'+n+'</span><strong>'+v+'</strong></div>').join('')+'</div><details class="mt3-subpanel"><summary>Conferir exercício por exercício</summary>'+result.exercises.map(x=>'<div class="mt3-history-item"><b>'+esc(x.nome)+'</b> · '+esc(x.grupo)+'<p>'+labels[x.status]+' — '+esc(x.detail)+'</p></div>').join('')+'</details><small>Sugestões baseadas nos registros disponíveis, não em diagnóstico. Nenhuma carga, série ou divisão é alterada. Consulte a evolução corporal no painel de pesagens; ela não determina sozinha a progressão.</small></div>';
 }
 function drawPanel(){
  const host=$('#mt3Body');if(!host)return;
  const weekly=allSets(7),monthly=allSets(28),records=getHistory().filter(h=>(h.exercises||[]).some(x=>x.sets.length));
  const adaptiveRecords=getHistory().filter(h=>(h.exercises||[]).some(x=>x.sets.length)||h.adaptacao?.puladas);
  const byGroup={};
  for(const s of weekly)byGroup[s.grupo]=(byGroup[s.grupo]||0)+1;
  const rows=Object.entries(byGroup).sort((a,b)=>b[1]-a[1]).slice(0,14);
  const max=rows.length?Math.max(...rows.map(r=>r[1])):1;
  const bestByName=new Map();
  for(const s of allSets(3650)){
   if(s.kg<=0)continue;
   const key=norm(s.nome);
   const other=bestByName.get(key);if(!other||other.kg<s.kg)bestByName.set(key,s);
  }
  const leaderboard=[...bestByName.values()].sort((a,b)=>b.kg-a.kg).slice(0,8).map(x=>'<div class="mt3-row"><b>'+esc(x.nome)+'</b><span>'+money(x.kg)+' kg · '+x.reps+' rep.</span></div>').join('')||'<p>Ainda não há cargas registradas no histórico.</p>';
  const weekVol=weekly.reduce((a,s)=>a+s.kg*s.reps,0);
  const currentPhase=read(P,null);
  const focusDone=currentPhase?weekly.filter(x=>contaFoco(x,currentPhase.focus)).length:0;
  const recovery=read(R,{})[hoje()]||{};
  const currentGroupNames=(getCurrent()[typeof vistaTreino==='number'?vistaTreino:0]?.grupos||[]).map(g=>g.nome);
  const diary=diaryRecovery(),readiness=recoveryAdvice(recoveryContext(recovery,diary),currentGroupNames);
  const overview=trainingOverview(getCurrent()[typeof vistaTreino==='number'?vistaTreino:0],getHistory(),recovery,diary);
  const measures=read(M,[]);const lastMeasure=Array.isArray(measures)?measures.find(x=>x?.data===hoje()):null;
  const todaySessions=records.filter(h=>h.date===hoje()).length;
  const x=adaptiveRecords.slice().sort((a,b)=>String(b.updatedAt||b.date).localeCompare(String(a.updatedAt||a.date))).slice(0,12);
  const calDone=new Set(records.map(h=>h.date));
  const today=new Date();const days=[];
  for(let k=34;k>=0;k--){const d=new Date(today);d.setDate(today.getDate()-k);const str=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;days.push({date:str,label:String(d.getDate()),done:calDone.has(str)})}
  const opts=['Peitoral superior','Peito','Deltoide lateral','Ombros','Costas','Bíceps','Tríceps','Glúteos','Quadríceps','Posterior','Panturrilhas','Abdômen'];
  const phaseDays=currentPhase?Math.max(0,Math.floor((new Date(hoje()+'T12:00')-new Date(currentPhase.start+'T12:00'))/86400000)):0;
  host.innerHTML=`
    <h3>Assistente de treino · hoje</h3>
    ${trainingOverviewHTML(overview)}
    <div class="mt3-grid">
     <div class="mt3-metric"><span>Séries concluídas · 7 dias</span><strong>${weekly.length}</strong><span>${Object.keys(byGroup).length} grupos estimulados</span></div>
     <div class="mt3-metric"><span>Sessões com registros</span><strong>${records.length}</strong><span>${todaySessions} hoje</span></div>
     <div class="mt3-metric"><span>Volume registrado · 7 dias</span><strong>${money(weekVol)}</strong><span>kg × repetições (estimativa)</span></div>
     <div class="mt3-metric"><span>Exercícios com carga registrada</span><strong>${bestByName.size}</strong><span>exercícios com cargas registradas</span></div>
    </div>
    <h3>Melhores cargas registradas</h3>
    <div class="mt3-note">${leaderboard}</div>
    <small>Registros históricos de carga. Compare exercícios de mesmo tipo e equipamento.</small>
    <h3>Progressão de cargas</h3>
    <label>Escolher exercício<select id="mt3ProgressSelect"></select></label>
    <div id="mt3ProgressInfo" class="mt3-note" aria-live="polite"></div>
    <details class="mt3-subpanel"><summary>⏱ Descanso adaptativo (opcional)</summary>
     <div id="mt3RestInfo" class="mt3-note" aria-live="polite"></div>
     <button type="button" id="mt3ApplyRest" disabled>Aplicar sugestão de descanso</button>
    </details>
    <h3>Séries por grupo · últimos 7 dias</h3>
    ${rows.length?rows.map(([name,n])=>`<div class="mt3-bar"><div class="mt3-row"><b>${esc(name)}</b><span>${n} séries</span></div><div><i style="width:${Math.round(100*n/max)}%"></i></div></div>`).join(''):'<p>Ainda não há séries concluídas no histórico. Registre um treino para começar.</p>'}
    <small>As séries são atribuídas ao grupo cadastrado no exercício. É um indicador de volume, não uma medida exata de estímulo por músculo.</small>
    <h3>Mapa muscular semanal · ênfase e participação</h3>
    <p>Regiões anteriores e posteriores, separando séries principais das auxiliares. Intensidade relativa calculada a partir das séries realizadas.</p>
    <div id="mt3MuscleDetail" class="mt3-muscle-grid"></div>
    <small>O resumo combina séries concluídas com imagens anatômicas já cadastradas por você.</small>
    <div id="mt3Gallery" class="mt3-gallery"><small>Carregando imagens anatômicas da semana...</small></div>
    <h3>Calendário · últimos 35 dias</h3>
    <div class="mt3-cal">${days.map(d=>`<div class="mt3-date ${d.done?'done':''}" title="${dataBR(d.date)}">${d.label}</div>`).join('')}</div>
    <h3>Gráficos de evolução por exercício</h3>
    <label>Exercício<select id="mt3ChartSelect"></select></label>
    <small>Melhor carga registrada por dia (kg)</small><canvas id="mt3ChartLoad" class="mt3-chart" aria-label="Evolução da carga por sessão"></canvas>
    <small>Total de repetições registradas por dia</small><canvas id="mt3ChartReps" class="mt3-chart" aria-label="Evolução das repetições por sessão"></canvas>
    <h3>Treino adaptativo · ficha exibida</h3>
    ${typeof resumoAdaptativoFicha==='function'?(()=>{
     const f=getCurrent()[typeof vistaTreino==='number'?vistaTreino:0],r=resumoAdaptativoFicha(f);
     return '<div class="mt3-grid">'+[['Previstas',r.previstas],['Realizadas',r.realizadas],['Puladas',r.puladas],['Pendentes',r.pendentes]].map(([n,v])=>'<div class="mt3-metric"><span>'+n+'</span><strong>'+v+'</strong></div>').join('')+'</div><small>Você não precisa atingir 100%. As alternativas não duplicam o número de séries previstas.</small>';
    })():''}
    <h3>Últimas sessões</h3>
    <div class="mt3-actions"><button type="button" id="mt3CloseSession">✓ Encerrar sessão da ficha exibida</button></div>
    <div class="mt3-history">${x.length?x.map(h=>{
      const done=h.exercises.reduce((a,e)=>a+e.sets.length,0);
      const time=h.startedAt?new Date(h.startedAt).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'';
      return `<div class="mt3-history-item">${esc(dataBR(h.date))} ${esc(time)} · ${esc(h.fichaNome)} · <b>${done} séries</b> · ${h.exercises.length} exercícios · ${h.finishedAt?'Encerrada':'Em andamento'}${htmlAdaptacaoSessao(h)}</div>`
     }).join(''):'<p>Nenhuma sessão registrada ainda.</p>'}</div>
    <div class="mt3-actions"><button type="button" id="mt3CSV">↓ Exportar histórico CSV</button><button type="button" id="mt3HistoryJson">↓ Histórico JSON</button><button type="button" id="mt3HistoryCheck">✓ Conferir histórico</button><button type="button" id="mt3Snapshot">📦 Guardar versão dos registros</button><button type="button" id="mt3Validate">✓ Conferir backup JSON</button></div>
    <input type="file" id="mt3BackupInput" accept=".json,application/json" hidden>
    <div id="mt3Status" class="mt3-readiness" role="status"></div>
    <h3>Fase de especialização</h3>
    <p>Escolha uma região prioritária. O sistema acompanha as séries realizadas; não muda automaticamente sua divisão ou cargas.</p>
    <div class="mt3-grid">
     <label>Foco muscular<select id="mt3Focus">${opts.map(o=>`<option value="${esc(o)}" ${currentPhase?.focus===o?'selected':''}>${esc(o)}</option>`).join('')}</select></label>
     <label>Duração<select id="mt3Weeks">${[4,6,8].map(n=>`<option value="${n}" ${currentPhase?.weeks===n?'selected':''}>${n} semanas</option>`).join('')}</select></label>
    </div>
    <label>Meta semanal de séries (opcional)<input type="number" id="mt3Target" min="1" max="40" step="1" placeholder="Defina conforme sua recuperação" value="${esc(currentPhase?.target||'')}"></label>
    <div class="mt3-actions"><button type="button" id="mt3StartPhase">${currentPhase?'Reiniciar fase':'Iniciar fase'}</button><button type="button" id="mt3EndPhase" ${!currentPhase?'disabled':''}>Encerrar fase</button></div>
    <div class="mt3-note">${currentPhase?`Foco: <b>${esc(currentPhase.focus)}</b> · Dia ${phaseDays+1} de ${currentPhase.weeks*7}. Séries estimadas para o foco nos últimos 7 dias: ${focusDone}${currentPhase.target?' / '+esc(currentPhase.target):''}. Observe também sua recuperação.`:'Sem fase ativa. Você pode continuar suas fichas normalmente.'}</div>
    <h3>Corrida e recuperação · últimas 24h</h3>
    <div class="mt3-note">${!diary.available?'Diário indisponível; confira seus registros.':diary.known.length?`${diary.known.length} corrida(s) com término estimado dentro da janela · ${money(diary.km)} km registrados · ${money(diary.seconds/60)} min registrados. Intensidade percebida mais alta informada: ${esc(diary.intensity||'não informada')}.`:'Nenhuma corrida com horário e duração confirmáveis nesta janela.'}${diary.uncertain.length?`<p>${diary.uncertain.length} registro(s) sem horário/duração suficiente ou ainda em andamento. Não incluídos nos totais.</p>`:''}<small>Leitura do diário, sem duplicar atividades ou alterar a recuperação manual. Totais parciais quando houver campos ausentes; intensidade não inferida pelo pace ou FC.</small></div>
    <h3>Recuperação de hoje</h3>
    <div class="mt3-grid">
      <label>Energia<select id="mt3Energy">${[1,2,3,4,5].map(n=>`<option value="${n}" ${Number(recovery.energia||3)===n?'selected':''}>${n}/5</option>`).join('')}</select></label>
      <label>Qualidade do sono<select id="mt3Sleep">${[1,2,3,4,5].map(n=>`<option value="${n}" ${Number(recovery.sono||3)===n?'selected':''}>${n}/5</option>`).join('')}</select></label>
      <label>Dor muscular<select id="mt3Soreness">${[1,2,3,4,5].map(n=>`<option value="${n}" ${Number(recovery.dor||1)===n?'selected':''}>${n}/5</option>`).join('')}</select></label>
    </div>
    <div class="mt3-grid">
     <label>Corrida nas últimas 24h<select id="mt3Run"><option value="nao" ${!recovery.corrida||recovery.corrida==='nao'?'selected':''}>Não corri</option><option value="leve" ${recovery.corrida==='leve'?'selected':''}>Leve</option><option value="moderada" ${recovery.corrida==='moderada'?'selected':''}>Moderada</option><option value="forte" ${recovery.corrida==='forte'?'selected':''}>Forte / intervalada</option></select></label>
     <label>Distância da corrida (km)<input type="number" id="mt3RunKm" min="0" max="100" step="0.1" value="${esc(recovery.km||'')}"></label>
    </div>
    <div class="mt3-actions"><button type="button" id="mt3SaveRecovery">Salvar recuperação</button></div>
    <div class="mt3-note">${esc(readiness)}</div>
    <h3>Medidas corporais</h3>
    <div class="mt3-grid">
      <label>Peso (kg)<input id="mt3Weight" type="number" min="0" step="0.1" value="${esc(lastMeasure?.peso||'')}"></label>
      <label>Cintura (cm)<input id="mt3Waist" type="number" min="0" step="0.1" value="${esc(lastMeasure?.cintura||'')}"></label>
      <label>Peito (cm)<input id="mt3Chest" type="number" min="0" step="0.1" value="${esc(lastMeasure?.peito||'')}"></label>
      <label>Braço (cm)<input id="mt3Arm" type="number" min="0" step="0.1" value="${esc(lastMeasure?.braco||'')}"></label>
    </div>
    <div class="mt3-actions"><button type="button" id="mt3SaveMeasure">Salvar medidas de hoje</button></div>
    <small>Registros: ${Array.isArray(measures)?measures.length:'indisponíveis'}. Informe somente as medidas de hoje; campos vazios preservam medidas já registradas na data. Consulte a evolução de 30 e 90 dias em Peso corporal e treino integrado.</small>
    <h3>Armazenamento e mídias</h3>
    <div class="mt3-actions"><button type="button" id="mt3Storage">Verificar espaço</button><button type="button" id="mt3Duplicates">Verificar mídias repetidas</button><button type="button" id="mt3MediaLinks">Auditar mídias</button><button type="button" id="mt3Versions">Versões salvas</button></div>
    <div id="mt3StorageResult" class="mt3-note">A verificação é somente leitura: nenhuma foto ou vídeo será excluído.</div>
    <p>Faça regularmente o backup completo em <b>Ajustes → Exportar backup</b>. As versões internas deste painel guardam registros e metas, não cópias de vídeos ou imagens.</p>
  `;
  fillAdvancedProgress();
  const chartSelect=$('#mt3ChartSelect');
  for(const name of [...new Set(allSets(3650).map(s=>s.nome))].sort((a,b)=>a.localeCompare(b,'pt-BR'))){
   const opt=document.createElement('option');opt.value=name;opt.textContent=name;chartSelect?.appendChild(opt);
  }
  chartSelect?.addEventListener('change',drawCharts);
  drawCharts();renderMuscleHeatmap();renderAnatomicalGallery();
  $('#mt3CloseSession')?.addEventListener('click',()=>{
   const uid=getCurrent()[typeof vistaTreino==='number'?vistaTreino:0]?.uid;
   if(!uid)return;
   if(!getActive()[uid]){status('Não há uma sessão desta ficha em andamento.');return}
   if(!confirm('Encerrar a sessão, inclusive se estiver parcial? As séries realizadas, puladas e não realizadas serão arquivadas. A ficha e as mídias permanecem intactas.'))return;
   try{const qty=encerrarSessaoDaFicha(uid);render();drawPanel();status('✓ Sessão encerrada com '+qty+' série(s).')}
   catch(err){status(err.message,true)}
  });
  $('#mt3CSV')?.addEventListener('click',downloadCSV);
  $('#mt3HistoryJson')?.addEventListener('click',exportHistoryJson);
  $('#mt3HistoryCheck')?.addEventListener('click',()=>{
   try{
    const c=validateHistory();
    status(c.ok?'✓ '+c.records+' sessões verificadas ('+c.completed+' encerradas, '+c.active+' em andamento). Chaves e vínculos consistentes.':
     '⚠️ Histórico com inconsistências: '+c.dups.length+' chaves duplicadas, '+c.invalid.length+' registros incompletos e '+c.wrongActive.length+' sessões ativas inválidas. Exporte um backup antes de reparar.',!c.ok);
   }catch(err){status('⚠️ '+err.message,true)}
  });
  $('#mt3Snapshot')?.addEventListener('click',async()=>{try{await createVersion('Versão manual');status('✓ Versão de registros guardada, sem mídias.')}catch(e){status(e.message,true)}});
  $('#mt3Validate')?.addEventListener('click',()=>$('#mt3BackupInput')?.click());
  $('#mt3BackupInput')?.addEventListener('change',async e=>{
   const file=e.target.files?.[0];if(!file)return;
   try{
    const obj=JSON.parse(await file.text());
    if(typeof conferirObjetoBackup==='function')conferirObjetoBackup(obj);
    status(`✓ Backup compatível: ${obj.midias?.length||0} mídias e registros JSON válidos. Nenhum dado foi substituído.`);
   }catch(err){status('Não foi possível validar: '+err.message,true)}
   e.target.value='';
  });
  $('#mt3StartPhase')?.addEventListener('click',()=>{
   save(P,{focus:$('#mt3Focus').value,weeks:Number($('#mt3Weeks').value),target:Math.max(0,Math.min(40,toInt($('#mt3Target').value))),start:hoje()});salvar();drawPanel();
  });
  $('#mt3EndPhase')?.addEventListener('click',()=>{if(confirm('Encerrar esta fase de especialização?')){localStorage.removeItem(P);salvar();drawPanel()}});
  $('#mt3SaveRecovery')?.addEventListener('click',()=>{
   const a=read(R,{});
   a[hoje()]={energia:Number($('#mt3Energy').value),sono:Number($('#mt3Sleep').value),dor:Number($('#mt3Soreness').value),corrida:$('#mt3Run').value,km:Math.max(0,Math.min(100,num($('#mt3RunKm').value)))};
   save(R,a);salvar();drawPanel();
  });
  $('#mt3SaveMeasure')?.addEventListener('click',()=>{
   try{
    const raw=localStorage.getItem(M),a=raw===null?[]:JSON.parse(raw);
    const fields={peso:$('#mt3Weight').value,cintura:$('#mt3Waist').value,peito:$('#mt3Chest').value,braco:$('#mt3Arm').value};
    const next=mergeBodyMeasure(a,hoje(),fields);
    if(localStorage.getItem(M)!==raw)throw Error('Medidas alteradas em outra aba. Reabra o painel.');
    save(M,next);sinalizarMudancaDados();drawPanel();status('Medidas de hoje salvas.');
   }catch(err){status('Medidas não salvas: '+err.message,true)}
  });
  $('#mt3Storage')?.addEventListener('click',checkStorage);
  $('#mt3Duplicates')?.addEventListener('click',checkDuplicates);
  $('#mt3MediaLinks')?.addEventListener('click',auditMediaLinks);
  $('#mt3Versions')?.addEventListener('click',showVersions);
  if(lastError)status(lastError,true);
 }
function drawCharts(){
 const target=$('#mt3ChartSelect')?.value;
 const all=allSets(3650).filter(x=>x.nome===target);
 const groups=new Map();
 for(const x of all){
  const cur=groups.get(x.date)||{day:x.date,kg:0,reps:0};
  cur.kg=Math.max(cur.kg,x.kg);cur.reps+=x.reps;groups.set(x.date,cur);
 }
 const ordered=[...groups.values()].sort((a,b)=>a.day.localeCompare(b.day)).slice(-12);
 for(const [id,key,color] of [['mt3ChartLoad','kg','#76a5ff'],['mt3ChartReps','reps','#72dfb2']]){
  const canvas=$('#'+id);if(!canvas)continue;
  const box=canvas.getBoundingClientRect(),width=Math.max(270,Math.floor(box.width||310)),height=175;
  const ratio=Math.min(2,window.devicePixelRatio||1);
  canvas.width=width*ratio;canvas.height=height*ratio;
  const ctx=canvas.getContext('2d');if(!ctx)continue;ctx.scale(ratio,ratio);
  ctx.fillStyle='#0c192c';ctx.fillRect(0,0,width,height);
  ctx.font='11px Arial';ctx.fillStyle='#aec2de';
  if(!ordered.length){ctx.fillText('Registre séries para ver a evolução.',16,75);continue}
  const left=35,right=12,top=16,bottom=29,area=width-left-right,plot=height-top-bottom;
  const vals=ordered.map(x=>x[key]);const max=Math.max(1,...vals);
  ctx.strokeStyle='#2c4569';ctx.lineWidth=1;
  for(let n=0;n<=3;n++){
   const y=top+plot*n/3;ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(width-right,y);ctx.stroke();
   ctx.fillStyle='#a6bdd8';ctx.fillText(String(Math.round(max*(1-n/3))),2,y+3);
  }
  ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=2.5;
  ordered.forEach((x,i)=>{
   const px=left+(ordered.length===1?area/2:area*i/(ordered.length-1));
   const py=top+plot*(1-x[key]/max);
   if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
  });ctx.stroke();
  ordered.forEach((x,i)=>{
   const px=left+(ordered.length===1?area/2:area*i/(ordered.length-1));
   const py=top+plot*(1-x[key]/max);
   ctx.beginPath();ctx.fillStyle=color;ctx.arc(px,py,3.5,0,Math.PI*2);ctx.fill();
  });
  ctx.fillStyle='#a6bdd8';
  ctx.fillText(ordered[0].day.slice(5),left,height-7);
  if(ordered.length>1)ctx.fillText(ordered.at(-1).day.slice(5),width-right-35,height-7);
 }
}
async function renderAnatomicalGallery(){
 for(const url of galleryUrls)URL.revokeObjectURL(url);galleryUrls=[];
 const host=$('#mt3Gallery');if(!host)return;
 const cutoff=new Date();cutoff.setDate(cutoff.getDate()-6);
 const dateMin=cutoff.getFullYear()+'-'+String(cutoff.getMonth()+1).padStart(2,'0')+'-'+String(cutoff.getDate()).padStart(2,'0');
 const workouts=getHistory().filter(h=>h.date>=dateMin);
 const performed=new Set(workouts.flatMap(h=>(h.exercises||[]).map(e=>h.fichaUid+'|'+e.baseId+'|'+e.opcao)));
 const hits=[];
 for(let di=0;di<getCurrent().length;di++){
  const f=getCurrent()[di];
  for(let gi=0;gi<(f.grupos||[]).length;gi++)for(let ei=0;ei<(f.grupos[gi].ex||[]).length;ei++){
   const e=f.grupos[gi].ex[ei];
   const opts=typeof opcoesExercicio==='function'?opcoesExercicio(e):[{nome:e.nome}];
   for(let opt=0;opt<opts.length;opt++){
    if(!idsExercicio(e).some(id=>performed.has(f.uid+'|'+id+'|'+opt)))continue;
    hits.push({id:typeof idMidiaOpcao==='function'?idMidiaOpcao('anatomia',di+'-'+gi+'-'+ei,opt):null,nome:opts[opt].nome});
   }
  }
 }
 host.replaceChildren();
 if(!hits.length){host.textContent='Sem exercícios com anatomia registrados nesta semana.';return}
 let rendered=0;
 for(const item of hits){
  if(rendered>=4)break;
  try{
   const blob=await obterFoto(item.id);
   if(!blob||!blob.type?.startsWith('image/'))continue;
   const url=URL.createObjectURL(blob);galleryUrls.push(url);
   if(!host.isConnected){URL.revokeObjectURL(url);return}
   const figure=document.createElement('figure');
   const img=document.createElement('img');img.src=url;img.loading='lazy';img.alt='Anatomia: '+item.nome;
   const cap=document.createElement('figcaption');cap.textContent=item.nome;figure.append(img,cap);host.appendChild(figure);rendered++;
  }catch(err){console.warn('Anatomia não disponível',err)}
 }
 if(!rendered)host.textContent='As imagens anatômicas da semana ainda não estão cadastradas.';
}
let galleryUrls=[];
function validateHistory(){
 const records=getHistory(),active=getActive(),keys=new Set(),dups=[],invalid=[],wrongActive=[];
 records.forEach((h,i)=>{
  if(!h||typeof h.key!=='string'||!h.date||!h.fichaUid||!Array.isArray(h.exercises))invalid.push(i+1);
  if(keys.has(h?.key))dups.push(h.key);else keys.add(h?.key);
 });
 for(const [uid,key] of Object.entries(active)){
  const h=records.find(x=>x.key===key);
  if(!h||h.fichaUid!==uid||h.finishedAt)wrongActive.push(uid);
 }
 const ok=!dups.length&&!invalid.length&&!wrongActive.length;
 return {ok,records:records.length,completed:records.filter(h=>h.finishedAt).length,
  active:Object.keys(active).length,dups,invalid,wrongActive};
}
function exportHistoryJson(){
 const obj={formato:'meu-treino-historico',versao:1,exportadoEm:stamp(),
  sessoes:getHistory(),sessoesAtivas:getActive(),recuperacao:read(R,{}),fase:read(P,null),medidas:read(M,[]),diario:read(DIARY,[]),pesagens:read(WEIGHTS,[])};
 const url=URL.createObjectURL(new Blob([JSON.stringify(obj)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='historico-meu-treino-'+hoje()+'.json';
 document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),120000);
 status('✓ Histórico exportado em JSON. O backup completo em Ajustes continua necessário para guardar as mídias.');
}
 function downloadCSV(){
  const lines=[['Data','Ficha','Grupo','Exercício','Série','Carga (kg)','Repetições','RIR']];
  for(const s of allSets(36500))lines.push([s.date,s.ficha,s.grupo,s.nome,s.numero,s.kg,s.reps,s.rir??'']);
  const csv='\uFEFF'+lines.map(row=>row.map(x=>'"'+String(x??'').replace(/"/g,'""')+'"').join(';')).join('\r\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='historico-meu-treino-'+hoje()+'.csv';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
 }
 function decorateExercise(){
  const current=getCurrent()[typeof vistaTreino==='number'?vistaTreino:0];
  if(!current)return;
  $$('#app .group').forEach((groupEl,gi)=>{
   const group=current.grupos?.[gi];if(!group)return;
   $$('.exercise',groupEl).forEach((el,ei)=>{
    const e=group.ex?.[ei];if(!e)return;
    const rowList=$$('.series',el);
    rowList.forEach((row,i)=>{
     if($('.mt3-rir',row)||!e.sets?.[i])return;
     const select=document.createElement('select');
     select.className='mt3-rir';
     select.setAttribute('aria-label','RIR da série '+(i+1)+' (repetições em reserva)');
     select.title='Repetições que você ainda conseguiria fazer após a série';
     const empty=document.createElement('option');
     empty.value='';empty.textContent='';select.appendChild(empty);
     for(let n=0;n<=5;n++){
      const opt=document.createElement('option');opt.value=String(n);
      opt.textContent=n===5?'5+':String(n);
      select.appendChild(opt);
     }
     select.value=e.sets[i].rir==null?'':String(Math.min(5,toInt(e.sets[i].rir)));
     select.addEventListener('change',()=>{
      e.sets[i].rir=select.value===''?null:Number(select.value);
      try{salvar()}catch(err){status('Não foi possível salvar RIR: '+err.message,true)}
     });
     row.appendChild(select);
    });
   });
   // Reordenação avançada fica recolhida em "Gerenciar este grupo".
   const tools=$('.group-tools',groupEl);
   if(tools&&!$('.mt3-order-block',tools)){
    montarOrganizador(tools,typeof vistaTreino==='number'?vistaTreino:0,gi,group);
   }
  });
 }
 function montarOrganizador(gerenciar,di,gi,grupo){
  const root=document.createElement('details');root.className='mt3-order-block';
  const summary=document.createElement('summary');summary.textContent='↕ Organizar grupos e exercícios';root.appendChild(summary);
  const content=document.createElement('div');content.className='mt3-order-content';
  const title=document.createElement('h4');title.textContent='Posição do grupo muscular';content.appendChild(title);
  const grupoRow=document.createElement('div');grupoRow.className='mt3-order-row';
  const label=document.createElement('span');label.textContent=grupo.nome;grupoRow.appendChild(label);
  const groupButtons=document.createElement('div');groupButtons.className='mt3-order-buttons';
  for(const direction of [-1,1]){
   const b=document.createElement('button');b.type='button';b.textContent=direction<0?'↑':'↓';
   b.disabled=gi+direction<0||gi+direction>=getCurrent()[di].grupos.length;
   b.title=(direction<0?'Subir':'Descer')+' grupo '+grupo.nome;
   b.setAttribute('aria-label',b.title);
   b.onclick=()=>reordenarItemSeguro('grupo',di,gi,0,direction);
   groupButtons.appendChild(b);
  }
  grupoRow.appendChild(groupButtons);content.appendChild(grupoRow);
  if(grupo.ex.length>1){
   const exTitle=document.createElement('h4');exTitle.textContent='Posição dos exercícios';content.appendChild(exTitle);
   for(let ei=0;ei<grupo.ex.length;ei++){
    const e=grupo.ex[ei],row=document.createElement('div');row.className='mt3-order-row';
    const name=document.createElement('span');
    const options=typeof opcoesExercicio==='function'?opcoesExercicio(e):[{nome:e.nome}];
    const active=typeof indiceOpcao==='function'?indiceOpcao(e,options):0;
    name.textContent=options[active]?.nome||e.nome;row.appendChild(name);
    const actions=document.createElement('div');actions.className='mt3-order-buttons';
    for(const direction of [-1,1]){
     const b=document.createElement('button');b.type='button';b.textContent=direction<0?'↑':'↓';
     b.disabled=ei+direction<0||ei+direction>=grupo.ex.length;
     b.title=(direction<0?'Subir':'Descer')+' exercício '+name.textContent;
     b.setAttribute('aria-label',b.title);
     b.onclick=()=>reordenarItemSeguro('exercicio',di,gi,ei,direction);
     actions.appendChild(b);
    }
    row.appendChild(actions);content.appendChild(row);
   }
  }
  const message=document.createElement('p');message.className='mt3-order-status';
  message.setAttribute('role','status');message.setAttribute('aria-live','polite');
  content.appendChild(message);root.appendChild(content);gerenciar.appendChild(root);
 }
 let ordenacaoOcupada=false;
 function destinoDeMidia(id,di,kind,gi,from,to){
  const m=typeof midiaPosicional==='function'?midiaPosicional(id,getCurrent().length):null;
  if(!m||m.dia!==di)return null;
  const parts=/^-(\d+)-(\d+)(.*)$/.exec(m.sufixo);
  if(!parts)return null;
  const group=Number(parts[1]),ex=Number(parts[2]),rest=parts[3];
  if(kind==='grupo'){
   if(group!==from&&group!==to)return null;
   return m.prefixo+di+'-'+(group===from?to:from)+'-'+ex+rest;
  }
  if(group!==gi||(ex!==from&&ex!==to))return null;
  return m.prefixo+di+'-'+gi+'-'+(ex===from?to:from)+rest;
 }
 async function capturarMidiasOrdenacao(db,di,kind,gi,from,to){
  return new Promise((resolve,reject)=>{
   const tx=db.transaction(FOTO_STORE,'readonly'),store=tx.objectStore(FOTO_STORE),result=[];
   const req=store.openCursor();
   req.onsuccess=()=>{
    const cursor=req.result;
    if(!cursor)return;
    const novo=destinoDeMidia(cursor.key,di,kind,gi,from,to);
    if(novo&&novo!==cursor.key)result.push({antes:cursor.key,depois:novo,blob:cursor.value});
    cursor.continue();
   };
   req.onerror=()=>reject(req.error||new Error('Falha ao ler as mídias'));
   tx.oncomplete=()=>resolve(result);
   tx.onerror=()=>reject(tx.error||new Error('Erro na leitura das mídias'));
   tx.onabort=()=>reject(tx.error||new Error('Leitura de mídias cancelada'));
  });
 }
 function transacaoMidiasOrdenacao(db,apagadas,gravadas){
  return new Promise((resolve,reject)=>{
   let tx;
   try{
    tx=db.transaction(FOTO_STORE,'readwrite');
    const store=tx.objectStore(FOTO_STORE);
    for(const id of apagadas)store.delete(id);
    for(const [id,blob] of gravadas)store.put(blob,id);
   }catch(err){reject(err);return}
   tx.oncomplete=resolve;
   tx.onerror=()=>reject(tx.error||new Error('Falha ao gravar as mídias'));
   tx.onabort=()=>reject(tx.error||new Error('Transação de mídias cancelada'));
  });
 }
 function mudarIdCronometro(kind,di,gi,from,to){
  if(typeof T==='undefined'||!T.id)return;
  const p=/^(\d+)-(\d+)-(\d+)$/.exec(T.id);if(!p||Number(p[1])!==di)return;
  const grp=Number(p[2]),ex=Number(p[3]);
  if(kind==='grupo'){
   if(grp===from||grp===to)T.id=di+'-'+(grp===from?to:from)+'-'+ex;
  }else if(grp===gi&&(ex===from||ex===to)){
   T.id=di+'-'+gi+'-'+(ex===from?to:from);
  }
 }
 async function reordenarItemSeguro(kind,di,gi,indice,direction){
  if(ordenacaoOcupada||!['grupo','exercicio'].includes(kind)||![-1,1].includes(direction))return;
  const ficha=getCurrent()[di];if(!ficha)return;
  const list=kind==='grupo'?ficha.grupos:ficha.grupos[gi]?.ex;
  const from=kind==='grupo'?gi:indice,to=from+direction;
  if(!list||to<0||to>=list.length)return;
  const oldJson=localStorage.getItem(PRIMARY),snapshot=JSON.stringify(getCurrent());
  const originalScroll=window.scrollY;
  const actions=[...document.querySelectorAll('.mt3-order-block button')];
  const estadosBotoes=actions.map(b=>[b,b.disabled]);
  const status=[...document.querySelectorAll('.mt3-order-status')].find(x=>x.isConnected);
  ordenacaoOcupada=true;actions.forEach(b=>b.disabled=true);
  if(status)status.textContent='Preservando a posição, as imagens e os vídeos...';
  let movidas=[],transacionou=false,trocou=false,salvou=false,rollbackErro=null;
  try{
   if(typeof midiaSomenteLocal!=='undefined'&&midiaSomenteLocal||
       typeof chavesMidiaLocal==='function'&&chavesMidiaLocal().length)
    throw new Error('Existem mídias no armazenamento de compatibilidade. Faça backup e restaure via HTTPS antes de reorganizar.');
   const db=await bancoFotos();
   movidas=await capturarMidiasOrdenacao(db,di,kind,gi,from,to);
   if(snapshot!==JSON.stringify(getCurrent()))throw new Error('A ficha mudou durante a operação. Tente novamente.');
   const destino=new Set(movidas.map(x=>x.depois));
   if(destino.size!==movidas.length)throw new Error('Há identificadores de mídia duplicados na troca.');
   if(movidas.length){
    await transacaoMidiasOrdenacao(db,movidas.map(x=>x.antes),movidas.map(x=>[x.depois,x.blob]));
    transacionou=true;
   }
   if(snapshot!==JSON.stringify(getCurrent()))throw new Error('A ficha mudou durante a gravação. Tente novamente.');
   [list[from],list[to]]=[list[to],list[from]];trocou=true;
   salvar();salvou=true;
   mudarIdCronometro(kind,di,gi,from,to);
   if(movidas.length)window.dispatchEvent(new Event('meu-treino-midias-alteradas'));
   render();
   // Reabre os controles sem expor ferramentas durante a execução do treino.
   const finalGi=kind==='grupo'?to:gi,groupEl=document.querySelectorAll('#app .group')[finalGi];
   const panel=$('.group-tools',groupEl);
   if(panel){
    panel.open=true;
    const organizer=$('.mt3-order-block',panel);if(organizer)organizer.open=true;
   }
   window.requestAnimationFrame?.(()=>window.scrollTo(0,originalScroll));
  }catch(err){
   if(!salvou){
    if(trocou)[list[from],list[to]]=[list[to],list[from]];
    if(transacionou){
     try{
      const db=await bancoFotos();
      await transacaoMidiasOrdenacao(db,movidas.map(x=>x.depois),movidas.map(x=>[x.antes,x.blob]));
     }catch(e){rollbackErro=e}
    }
    try{
     if(oldJson===null)localStorage.removeItem(PRIMARY);
     else localStorage.setItem(PRIMARY,oldJson);
    }catch(e){rollbackErro ||= e}
   }
   if(salvou){
    alert('A ordem foi salva, mas a tela não atualizou: '+err.message+'. Atualize a página para ver a mudança.');
   }else{
    alert('Não foi possível '+(kind==='grupo'?'mover o grupo':'mover o exercício')+': '+err.message+
     (rollbackErro?' ATENÇÃO: a recuperação automática falhou. Não reorganize mais arquivos; confira seu backup completo.':' A operação foi revertida.'));
   }
   if(rollbackErro)console.error('Falha ao reverter ordenação',rollbackErro);
  }finally{
   ordenacaoOcupada=false;estadosBotoes.forEach(([b,wasDisabled])=>{if(b.isConnected)b.disabled=wasDisabled});
   if(status?.isConnected)status.textContent='';
  }
 }
 async function moveExercise(di,gi,index,dir){
  return reordenarItemSeguro('exercicio',di,gi,index,dir);
 }
 async function moveGroup(di,gi,dir){
  return reordenarItemSeguro('grupo',di,gi,0,dir);
 }
 function openVersionsDb(){
  return new Promise((resolve,reject)=>{
   if(!('indexedDB' in window)){reject(new Error('IndexedDB indisponível'));return}
   const req=indexedDB.open(VERSION_DB,1);
   req.onupgradeneeded=()=>req.result.createObjectStore('versoes',{keyPath:'id'});
   req.onsuccess=()=>resolve(req.result);
   req.onerror=()=>reject(req.error||new Error('Falha ao abrir histórico de versões'));
  });
 }
 async function createVersion(label='Registros'){
  const db=await openVersionsDb();
  const keys=[...KEYS],data={};
  for(const k of keys)data[k]=localStorage.getItem(k);
  const id=stamp();
  await new Promise((resolve,reject)=>{
   const tx=db.transaction('versoes','readwrite'),store=tx.objectStore('versoes');
   store.put({id,label,data});
   tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error('Falha ao salvar versão'));
  });
  const all=await listVersions(db);
  if(all.length>7)await new Promise((resolve,reject)=>{
   const tx=db.transaction('versoes','readwrite'),store=tx.objectStore('versoes');
   for(const x of all.slice(0,-7))store.delete(x.id);
   tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);
  });
  db.close();
 }
 async function listVersions(db){
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('versoes','readonly'),req=tx.objectStore('versoes').getAll();
   req.onsuccess=()=>resolve((req.result||[]).sort((a,b)=>a.id.localeCompare(b.id)));
   req.onerror=()=>reject(req.error);
  });
 }
 async function showVersions(){
  const el=$('#mt3StorageResult');if(!el)return;
  try{
   const db=await openVersionsDb(),all=await listVersions(db);db.close();
   el.replaceChildren();
   const title=document.createElement('div');title.textContent='Versões internas de histórico e metas (sem mídias):';el.appendChild(title);
   for(const item of all.slice().reverse()){
    const btn=document.createElement('button');btn.type='button';btn.textContent='Restaurar registros · '+new Date(item.id).toLocaleString('pt-BR');
    btn.style.cssText='display:block;margin:6px 0;font-size:11px';
    btn.onclick=async()=>{
     if(!confirm('Restaurar histórico, recuperação, fase, medidas, diário e pesagens quando presentes nesta versão? Fichas, fotos e vídeos não serão alterados.'))return;
     try{
      await createVersion('Antes de restaurar registros');
      for(const k of KEYS){if(!Object.prototype.hasOwnProperty.call(item.data,k))continue;const val=item.data[k];if(val==null)localStorage.removeItem(k);else localStorage.setItem(k,val)}
      migrarHistorico();sinalizarMudancaDados();drawPanel();
     }catch(err){status('Falha ao restaurar registros: '+err.message,true)}
    };
    el.appendChild(btn);
   }
   if(!all.length)el.textContent='Nenhuma versão interna. Use Guardar versão dos registros.';
  }catch(err){el.textContent='Versões indisponíveis: '+err.message}
 }
 async function checkStorage(){
  const el=$('#mt3StorageResult');if(!el)return;
  el.textContent='Verificando armazenamento...';
  try{
   const estimate=await navigator.storage?.estimate?.();
   const all=await lerTodasAsMidias();
   const bytes=all.reduce((a,x)=>a+(x.blob?.size||0),0);
   const videos=all.filter(x=>x.blob?.type?.startsWith('video/')).length;
   const quota=estimate?.quota?money(estimate.quota/1048576)+' MB':'não informado';
   const used=estimate?.usage?money(estimate.usage/1048576)+' MB':'não informado';
   el.textContent=`${all.length} mídias (${videos} vídeos) · ${money(bytes/1048576)} MB de arquivos. Uso do navegador: ${used}; capacidade estimada: ${quota}.`;
  }catch(err){el.textContent='Não foi possível verificar: '+err.message}
 }
async function auditMediaLinks(){
 const el=$('#mt3StorageResult');if(!el)return;
 el.textContent='Conferindo vínculos de fotos e vídeos, sem modificar arquivos...';
 try{
  const used=new Set(),all=await lerTodasAsMidias();
  for(let di=0;di<getCurrent().length;di++){
   const f=getCurrent()[di];
   for(let gi=0;gi<(f.grupos||[]).length;gi++)for(let ei=0;ei<(f.grupos[gi].ex||[]).length;ei++){
    const ex=f.grupos[gi].ex[ei],base=di+'-'+gi+'-'+ei;
    const opts=typeof opcoesExercicio==='function'?opcoesExercicio(ex):[{nome:ex.nome}];
    for(let op=0;op<opts.length;op++)
     for(const type of ['foto','video','anatomia'])
      used.add(typeof idMidiaOpcao==='function'?idMidiaOpcao(type,base,op):(type+'-'+base));
    if(typeof referenciasVideosExtras==='function'&&typeof idVideoExtra==='function')
     for(const ref of referenciasVideosExtras(ex))used.add(idVideoExtra(base,ref.indice,ref.token));
   }
  }
  const candidates=all.filter(x=>
   /^(?:foto|video|anatomia)(?:-alt)?-\d+-\d+-\d+/.test(x.id)&&!used.has(x.id));
  const large=all.filter(x=>x.blob?.size>=15*1048576).sort((a,b)=>b.blob.size-a.blob.size);
  const summary=[all.length+' arquivos cadastrados',
    used.size+' vínculos possíveis nas fichas',
    candidates.length+' arquivo(s) sem vínculo evidente (apenas suspeitos)',
    large.length+' arquivo(s) com 15 MB ou mais'];
  el.replaceChildren();
  const title=document.createElement('strong');title.textContent=summary.join(' · ');el.appendChild(title);
  function append(title,files){
   const h=document.createElement('p');h.textContent=title;el.appendChild(h);
   const list=document.createElement('ul');
   for(const item of files.slice(0,12)){
    const li=document.createElement('li');
    li.textContent=item.id+' — '+money((item.blob?.size||0)/1048576)+' MB';
    list.appendChild(li);
   }
   if(files.length>12){const li=document.createElement('li');li.textContent='... e mais '+(files.length-12)+' arquivos';list.appendChild(li)}
   el.appendChild(list);
  }
  if(candidates.length)append('Possivelmente sem vínculo (não excluir sem conferir todas as abas e backups):',candidates);
  if(large.length)append('Arquivos grandes: use o menu individual de mídia para substituir por versões menores:',large);
  const note=document.createElement('p');
  note.textContent='Auditoria somente leitura. Bibliotecas de grupos e vídeos de alternativas são preservados. Faça backup completo antes de qualquer limpeza manual.';
  el.appendChild(note);
 }catch(err){el.textContent='Falha na auditoria de mídias: '+err.message}
}
 async function checkDuplicates(){
  const el=$('#mt3StorageResult');if(!el)return;
  el.textContent='Verificando possíveis duplicatas sem excluir nada...';
  try{
   const all=await lerTodasAsMidias(),candidates=new Map(),matches=[];
   for(const it of all){
    const b=it.blob;if(!b||b.size>40*1048576)continue;
    const key=b.size+'|'+b.type;
    const list=candidates.get(key)||[];list.push(it);candidates.set(key,list);
   }
   for(const group of candidates.values()){
    if(group.length<2)continue;
    const byHash=new Map();
    for(const it of group){
     const digest=await crypto.subtle.digest('SHA-256',await it.blob.arrayBuffer());
     const hash=[...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,'0')).join('');
     const prev=byHash.get(hash)||[];prev.push(it.id);byHash.set(hash,prev);
    }
    for(const list of byHash.values())if(list.length>1)matches.push(list);
   }
   el.textContent=matches.length?`Foram encontrados ${matches.length} grupos com arquivos idênticos (até 40 MB cada). Nenhum arquivo foi removido. IDs: `+matches.map(g=>g.join(' / ')).join(' | '):'Nenhuma duplicata idêntica encontrada entre arquivos até 40 MB. Vídeos maiores não foram analisados.';
  }catch(err){el.textContent='Não foi possível conferir duplicatas: '+err.message}
 }
 function decorate(){
  if(decorating)return;
  decorating=true;
  try{makePanel();decorateExercise()}
  finally{decorating=false}
 }
 if(typeof salvar!=='function'||typeof render!=='function'||typeof dados==='undefined')return;
 ensureIds();
 try{migrarHistorico()}catch(err){console.warn('Não foi possível migrar histórico:',err)}
 const oldSave=salvar;
 salvar=function(...args){
  ensureIds();
  const value=oldSave.apply(this,args);
  try{captureCompleted()}catch(err){console.warn('Falha no histórico',err)}
  return value;
 };
 const oldRender=render;
 render=function(...args){
  ensureIds();
  const value=oldRender.apply(this,args);
  try{decorate()}catch(err){console.error('Painel indisponível',err)}
  return value;
 };
 try{captureCompleted()}catch(err){console.warn('Histórico protegido contra sobrescrita',err)}
 try{decorate()}catch(err){console.warn('Painel de treino não iniciado',err)}
 // Visão somente leitura da última sessão encerrada de hoje, para as cores da ficha.
 window.MeuTreinoResultadosDeHoje=()=>{
  const resultados=new Map();
  try{
   const data=hoje();
   for(const h of getHistory())if(h.date===data&&h.finishedAt&&h.adaptacao?.previstas>0){
    const anterior=resultados.get(h.fichaUid);
    if(!anterior||h.finishedAt>=anterior.hora)resultados.set(h.fichaUid,{...h.adaptacao,hora:h.finishedAt});
   }
  }catch(err){console.warn('Estado de treinos encerrados indisponível',err)}
  return resultados;
 };
 if(typeof atualizarProgressoTreino==='function')atualizarProgressoTreino();
 const advance=$('#avancarTreino');
 if(advance){
  const oldAdvance=advance.onclick;
  advance.onclick=function(event){
   try{
    const indice=typeof posicaoAtual==='function'?posicaoAtual():vistaTreino;
    const f=getCurrent()[indice];
    if(typeof resumoAdaptativoFicha==='function'){
     const r=resumoAdaptativoFicha(f);
     if(r.previstas>0&&r.cobertas<r.previstas&&!confirm('Encerrar '+(typeof rotuloTreino==='function'?rotuloTreino(indice):'treino')+' com '+r.realizadas+' séries realizadas, '+r.puladas+' puladas e '+r.pendentes+' pendentes? O treino parcial será registrado se houver séries realizadas ou puladas.'))return;
    }
    encerrarSessaoDaFicha(f?.uid);
   }catch(err){
    alert('Não foi possível encerrar a sessão com segurança: '+err.message+'; o avanço foi cancelado.');
    return;
   }
   createVersion('Fim da sessão').catch(err=>console.warn('Versão não gravada:',err));
   return oldAdvance?.call(this,event);
  };
 }
 window.addEventListener('meu-treino-diario-alterado',()=>{try{if($('#mt3Painel')?.open)drawPanel()}catch(err){console.warn('Painel de recuperação indisponível',err)}});
 window.addEventListener('meu-treino-restaurado',()=>{
  try{migrarHistorico();ensureIds();drawPanel()}catch(err){console.warn('Migração após restauração não concluída',err)}
 });
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&typeof T!=='undefined'&&T.rodando&&typeof tick==='function')tick()});
 // As versões internas guardam dados de acompanhamento; backup completo continua em Ajustes.
 const last=read('mt3_snapshot_ultimo',null);
 if(!last||Date.now()-Number(last)>24*3600*1000){
  createVersion('Registro periódico').then(()=>localStorage.setItem('mt3_snapshot_ultimo',String(Date.now()))).catch(err=>console.warn('Versões indisponíveis',err));
 }
})();
