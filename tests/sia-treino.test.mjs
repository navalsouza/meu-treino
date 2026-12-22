import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=path=>readFileSync(new URL('../janelas/'+path,import.meta.url),'utf8');
const html=read('index.html'),js=read('sia-actions.js'),diary=read('diary.js'),sw=read('sw.js');
for(const id of ['siaMenu','siaStatus','siaFile','siaAddFile','siaWeight','siaActivity','siaBackup','siaSheets','abrirAjustes','backupArquivo'])assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1);
assert.match(html,/src="\.\/sia-actions\.js"/);assert.match(sw,/sia-actions\.js/);
assert.match(diary,/window\.MeuTreinoImportRuns=importRuns/);
const ids=new Map(),calls=[];
const get=id=>{if(!ids.has(id))ids.set(id,{id,tagName:['mtDiary','mtWeights','gerenciadorFichas'].includes(id)?'DETAILS':'DIV',hidden:id==='painelAjustes',scrollIntoView(){calls.push(['scroll',id])},click(){calls.push(['click',id]);if(id==='abrirAjustes')get('painelAjustes').hidden=false}});return ids.get(id)};
const ctx={document:{getElementById:get},TextDecoder,window:{MeuTreinoImportRuns:async files=>calls.push(['run',...files.map(f=>f.name)])},restaurarBackup:async f=>calls.push(['backup',f.name])};
vm.runInNewContext(js,ctx);
const file=(name,bytes)=>({name,slice:()=>({arrayBuffer:async()=>Uint8Array.from(bytes).buffer})});
const string=(name,value)=>file(name,new TextEncoder().encode(value));
const submit=async(...files)=>{get('siaFile').files=files;get('siaFile').onchange();await new Promise(resolve=>setImmediate(resolve))};
await submit(file('corrida.fit',[0,0,0,0,0,0,0,0,46,70,73,84]),string('corrida.gpx','<gpx version="1.1">'),string('corrida.tcx','<?xml version="1.0"?><TrainingCenterDatabase>'));
assert.deepEqual(calls.find(x=>x[0]==='run'),['run','corrida.fit','corrida.gpx','corrida.tcx']);
await submit(file('backup.zip',[80,75,3,4]));assert.deepEqual(calls.find(x=>x[0]==='backup'),['backup','backup.zip']);
await submit(string('backup.json','{"formato":"meu-treino-backup"}'));assert.equal(calls.filter(x=>x[0]==='backup').length,2);
await submit(string('falso.fit','fake'));assert.match(get('siaStatus').textContent,/não reconhecido/);
await submit(file('backup.zip',[80,75,3,4]),string('corrida.gpx','<gpx>'));assert.match(get('siaStatus').textContent,/apenas um backup/);assert.equal(calls.filter(x=>x[0]==='backup').length,2);
get('siaWeight').onclick();assert.equal(get('mtWeights').open,true);assert.ok(calls.some(x=>x[0]==='click'&&x[1]==='wtNew'));
get('siaActivity').onclick();assert.ok(calls.some(x=>x[0]==='click'&&x[1]==='diaryNew'));
get('siaSheets').onclick();assert.equal(get('gerenciadorFichas').open,true);
console.log('SIA: reconhecimento, encaminhamento, atalhos e rejeição de formatos incompatíveis aprovados.');

{
 const coach=read('coach.js'),a=coach.indexOf(' function dataBR('),b=coach.indexOf('function fillAdvancedProgress(',a);
 assert.ok(a>=0&&b>a);
 const history=[];
 const c={hoje:()=> '2026-12-17',getHistory:()=>history,registroDoExercicio:(r,e,option)=>r.baseId===e.mt3id&&r.opcao===option,money:v=>String(v)};
 vm.runInNewContext(coach.slice(a,b),c);
 const e={mt3id:'ex1',series:3,reps:'8-12'},f={uid:'f1'},sets=Array.from({length:3},()=>({kg:20,reps:12,rir:2,ok:true}));
 assert.equal(c.dataBR('2026-12-17'),'17/12/2026');
 assert.equal(c.progressionAdvice(sets,e,true).ready,true);
 assert.equal(c.progressionAdvice(sets,e,false).ready,false);
 assert.equal(c.progressionAdvice(sets.slice(0,2),e,true).ready,false);
 assert.equal(c.progressionAdvice(sets.map(s=>({...s,rir:undefined})),e,true).ready,false);
 assert.equal(c.progressionAdvice(sets.map(s=>({...s,rir:''})),e,true).ready,false);
 assert.equal(c.progressionAdvice(sets.map((s,i)=>({...s,rir:i?2:0})),e,true).ready,false);
 assert.equal(c.progressionAdvice(sets.map((s,i)=>({...s,kg:i?20:25})),e,true).ready,false);
 assert.equal(c.progressionAdvice(sets,{...e,reps:'12'},true).ready,true);
 assert.equal(c.progressionAdvice(sets,{...e,reps:'12-8'},true).ready,false);
 const session=(date,option,finished,ss=sets)=>({date,fichaUid:'f1',startedAt:date+'T12:00:00',finishedAt:finished?date+'T13:00:00':null,exercises:[{baseId:'ex1',opcao:option,sets:ss}]});
 history.push(session('2026-12-14',0,true,sets.map(s=>({...s,kg:18}))),session('2026-12-16',0,true),session('2026-12-17',1,true));
 const before=JSON.stringify(history);
 const r=c.consultProgress(f,e,0);assert.equal(r.ready,true);assert.match(r.summary,/16\/12\/2026/);assert.match(r.summary,/volume 720/);assert.match(r.summary,/anterior: 18 kg/);
 assert.equal(JSON.stringify(history),before);
 history.push(session('2026-12-17',0,false));assert.equal(c.consultProgress(f,e,0).ready,false);
 console.log('Progressão: sessões encerradas, metas fixas e faixas, RIR ausente, séries incompletas, alternativas e volume por sessão; sem alterar histórico.');
}

{
 const coach=read('coach.js'),a=coach.indexOf('function recentRuns('),b=coach.indexOf(' function comparativoSessao(',a);
 assert.ok(a>=0&&b>a);
 const c={norm:v=>String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()};vm.runInNewContext(coach.slice(a,b),c);
 const now=new Date('2026-12-17T20:00:00').getTime();
 const entry=(id,date,at,seconds,km,intensity)=>({id,type:'corrida',date,at,seconds,km,intensity});
 const diary=[entry('old','2026-12-16','18:00',3600,10,'forte'),entry('recent','2026-12-16','20:30',3600,10,'moderada'),entry('today','2026-12-17','08:00',1800,5,''),entry('unknown','2026-12-17','',1800,5,'forte'),entry('incomplete','2026-12-17','12:00',null,4,'forte'),entry('future','2026-12-17','22:00',3600,10,'forte'),entry('ongoing','2026-12-17','19:50',3600,10,'forte'),{...entry('gym','2026-12-17','08:00',1800,5,'forte'),type:'musculacao'}];
 diary.push({...diary[1]});
 const before=JSON.stringify(diary),r=c.recentRuns(diary,now);
 assert.deepEqual(Array.from(r.known,x=>x.id),['recent','today']);
 assert.deepEqual(Array.from(r.uncertain,x=>x.id),['unknown','incomplete','ongoing']);
 assert.equal(r.km,15);assert.equal(r.seconds,5400);assert.equal(r.intensity,'moderada');assert.equal(JSON.stringify(diary),before);
 const manual={energia:4,sono:4,dor:1,corrida:'leve',km:2};
 const context=c.recoveryContext(manual,r);
 assert.equal(context.corrida,'moderada');assert.equal(context.km,2);assert.equal(manual.corrida,'leve');
 assert.match(c.recoveryAdvice(context,['Quadríceps']),/corrida recente antes do treino de pernas/);
 assert.equal(c.recoveryContext({...manual,corrida:'forte'},r).corrida,'forte');
 const unknown=c.recentRuns([diary[2]],now);
 assert.equal(unknown.intensity,'');assert.match(c.recoveryAdvice(c.recoveryContext({},unknown),['Pernas']),/Confira o esforço percebido/);
 assert.equal(c.recentRuns(null,now).available,false);
 assert.equal(c.recentRuns([],now).known.length,0);
 assert.match(coach,/recoveryContext\(read\(R,\{\}\)\[hoje\(\)\]\|\|\{\},diaryRecovery\(\)\)/);
 assert.match(diaryJS(),/meu-treino-diario-alterado/);
 function diaryJS(){return read('diary.js')}
 console.log('Corrida e recuperação: janela de 24h, registros incompletos, duplicatas, intensidade percebida, comparação manual e preservação do diário.');
}

{
 const weights=read('weights.js'),a=weights.indexOf('function morningTrend('),b=weights.indexOf('function mount()',a);
 const dateLocal=weights.slice(weights.indexOf('const dateLocal='),weights.indexOf('const nowTime='));
 const valid=weights.slice(weights.indexOf('function validDate('),weights.indexOf('function save('));
 const c={};vm.runInNewContext(dateLocal+'\n'+valid+'\n'+weights.slice(a,b),c);
 const entries=[
 {date:'2026-09-19',at:'06:00',when:'manha',kg:95},
 {date:'2026-11-20',at:'06:00',when:'manha',kg:92},
 {date:'2026-12-10',at:'06:00',when:'manha',kg:91},
 {date:'2026-12-10',at:'07:00',when:'manha',kg:91.5},
 {date:'2026-12-17',at:'06:00',when:'manha',kg:90},
 {date:'2026-12-17',at:'22:00',when:'depois',kg:88},
 {date:'2026-12-18',at:'06:00',when:'manha',kg:89}];
 const measures=[{data:'2026-11-20',peso:92,cintura:96,peito:110,braco:35},{data:'2026-12-10',cintura:95},{data:'2026-12-17',cintura:94,peito:111,braco:0},{data:'2026-12-10',cintura:97}];
 const before=JSON.stringify([entries,measures]),r=c.bodyTrend(entries,measures,'2026-12-17',30);
 assert.equal(r.morning.count,3);assert.equal(r.morning.delta,-2);assert.equal(r.morning.last.value,90);
 assert.equal(r.measures.cintura.delta,-2);assert.equal(r.measures.cintura.ambiguous,1);
 assert.equal(r.measures.peito.delta,1);assert.equal(r.measures.braco.delta,null);assert.equal(r.measures.peso.delta,null);
 assert.equal(c.bodyTrend(entries,measures,'2026-12-17',90).morning.delta,-5);
 assert.equal(c.bodyTrend([],[],'2026-12-17',30).morning.delta,null);
 assert.equal(JSON.stringify([entries,measures]),before);
 const coach=read('coach.js'),x=coach.indexOf(' function mergeBodyMeasure('),y=coach.indexOf(' function drawPanel()',x);
 vm.runInNewContext(coach.slice(x,y),c);
 const next=c.mergeBodyMeasure(measures,'2026-12-17',{braco:'36,5'});
 assert.equal(next.length,measures.length);assert.equal(next[2].cintura,94);assert.equal(next[2].braco,36.5);assert.equal(measures[2].braco,0);
 assert.equal(c.mergeBodyMeasure(measures,'2026-12-18',{peso:'90'}).length,measures.length+1);
 assert.throws(()=>c.mergeBodyMeasure(measures,'2026-12-10',{peso:'90'}),/conflitantes/);
 assert.throws(()=>c.mergeBodyMeasure(measures,'2026-12-17',{peso:'0'}),/positiva/);
 assert.throws(()=>c.mergeBodyMeasure(measures,'2026-12-17',{}),/pelo menos/);
 assert.throws(()=>c.mergeBodyMeasure({},'2026-12-17',{peso:'90'}),/inválido/);
 assert.match(weights,/id="wtTrendDays"/);assert.match(coach,/measures\.find\(x=>x\?\.data===hoje\(\)\)/);
 console.log('Evolução corporal: 30/90 dias, primeira pesagem ao acordar, campos ausentes, conflitos, medidas parciais e histórico preservado.');
}

{
 const coach=read('coach.js');
 const section=(a,b)=>{const x=coach.indexOf(a),y=coach.indexOf(b,x+1);assert.ok(x>=0&&y>x);return coach.slice(x,y)};
 const c={hoje:()=> '2026-12-17',norm:v=>String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),registroDoExercicio:(r,e,o)=>r.baseId===e.mt3id&&r.opcao===o,opcoesExercicio:e=>[{nome:e.nome},{nome:'Alternativa'}]};
 vm.runInNewContext(section(' function dataBR(','function fillAdvancedProgress(')+section('function recoveryContext(','function recoveryAdvice(')+section(' function trainingOverview(',' function drawPanel()'),c);
 const exercise={mt3id:'e1',nome:'Exercício fictício',series:3,reps:'8-12',sets:[]},ficha={uid:'f1',grupos:[{nome:'Quadríceps',ex:[exercise,{...exercise,mt3id:'e2',nome:'Sem referência'}]}]};
 const history=[{date:'2026-12-16',fichaUid:'f1',finishedAt:'2026-12-16T20:00:00',exercises:[{baseId:'e1',opcao:0,sets:[1,2,3].map(()=>({kg:20,reps:12,rir:2,ok:true}))}]}];
 const diary={available:true,known:[],uncertain:[],intensity:''},rec={energia:4,sono:4,dor:1,corrida:'nao'};
 const before=JSON.stringify([ficha,history,rec,diary]);
 const overview=(r=rec,d=diary)=>c.trainingOverview(ficha,history,r,d);
 assert.deepEqual(Array.from(overview().exercises,e=>e.status),['considerar','sem-dados']);
 assert.equal(overview({...rec,sono:1}).exercises[0].status,'recuperar');
 assert.equal(overview({...rec,dor:4}).exercises[0].status,'recuperar');
 assert.equal(overview({...rec,energia:undefined}).exercises[0].status,'conferir');
 assert.equal(overview(rec,{...diary,available:false}).exercises[0].status,'conferir');
 assert.equal(overview(rec,{...diary,known:[{intensity:''}]}).exercises[0].status,'conferir');
 assert.equal(overview(rec,{...diary,known:[{intensity:'moderada'}],intensity:'moderada'}).exercises[0].status,'recuperar');
 assert.equal(JSON.stringify([ficha,history,rec,diary]),before);
 exercise.opcaoAtiva=1;assert.equal(overview().exercises[0].status,'sem-dados');
 exercise.opcaoAtiva=0;exercise.sets=[{ok:true}];assert.equal(overview().exercises[0].status,'em-andamento');
 assert.match(coach,/Assistente de treino · hoje/);
 console.log('Assistente: recuperação incompleta, corrida, progressão por opção e sessão em andamento; nenhuma alteração nos registros.');
}

{
 const zip=read('backup-zip.js'),c={window:{},Blob,TextEncoder,TextDecoder};
 vm.runInNewContext(zip,c);
 const storage={treino_cascata_timer_v1:'[]',mt3_diario_v1:'[]'};
 const media=[{id:'foto-ficticia',blob:new Blob([new Uint8Array([1,2,3,4])],{type:'image/png'})},{id:'video-ficticio',blob:new Blob([new Uint8Array([5,6,7,8])],{type:'video/mp4'})}];
 const backup=await c.window.MeuTreinoZip.criar(storage,media),parsed=await c.window.MeuTreinoZip.ler(backup.blob);
 assert.equal(backup.arquivos,2);assert.equal(JSON.stringify(parsed.treino.armazenamento),JSON.stringify(storage));
 assert.deepEqual(Array.from(parsed.midias,x=>x.id),media.map(x=>x.id));
 for(let i=0;i<media.length;i++){assert.equal(parsed.midias[i].blob.type,media[i].blob.type);assert.deepEqual(new Uint8Array(await parsed.midias[i].blob.arrayBuffer()),new Uint8Array(await media[i].blob.arrayBuffer()))}
 const bytes=new Uint8Array(await backup.blob.arrayBuffer());
 const change=async (fn,pattern)=>{const bad=bytes.slice();fn(bad,new DataView(bad.buffer));await assert.rejects(()=>c.window.MeuTreinoZip.ler(new Blob([bad])),pattern)};
 await change((a,d)=>{a[30]^=1},/Nome local diverge/);
 await change((a,d)=>{d.setUint32(14,d.getUint32(14,true)^1,true)},/Cabeçalho local diverge/);
 await change((a,d)=>{a[30+d.getUint16(26,true)]^=1},/integridade/);
 await change((a,d)=>{d.setUint16(a.length-22+8,1,true)},/Diretório ZIP inválido/);
 await assert.rejects(()=>c.window.MeuTreinoZip.ler(backup.blob.slice(0,-5)),/Final do ZIP/);
 await assert.rejects(()=>c.window.MeuTreinoZip.criar(storage,[media[0],media[0]]),/duplicado/);
 const app=read('app.js'),a=app.indexOf('async function lerTodasAsMidias()'),b=app.indexOf('function blobEmBase64(',a);
 const local={window:{indexedDB:{}},midiaSomenteLocal:true,Blob,FOTO_LOCAL_PREFIX:'photo_',chavesMidiaLocal:()=>['photo_demo'],localStorage:{getItem:()=> 'fictional'},dataUrlEmBlob:()=>media[0].blob};
 vm.runInNewContext(app.slice(a,b),local);
 await assert.rejects(()=>local.lerTodasAsMidias(),/backup parcial/);
 local.midiaSomenteLocal=false;local.bancoFotos=async()=>{throw Error('simulação de falha')};
 await assert.rejects(()=>local.lerTodasAsMidias(),/conferir todas as mídias/);
 local.window={};local.midiaSomenteLocal=true;
 assert.equal((await local.lerTodasAsMidias()).length,1);
 local.dataUrlEmBlob=()=>{throw Error('dados inválidos')};await assert.rejects(()=>local.lerTodasAsMidias(),/Imagem local inválida/);
 assert.match(app,/Nenhum modo alternativo será aplicado/);
 assert.match(app,/preparados.push\(\[FOTO_LOCAL_PREFIX\+id,await blobEmBase64\(blob\)\]\)/);
 console.log('Backup: ZIP com mídias binárias fictícias, CRC32, cabeçalhos, arquivo truncado, duplicatas e bloqueio de leitura parcial.');
}

{
 const drive=read('drive-sync.js'),a=drive.indexOf('  function validateMediaManifest('),b=drive.indexOf('  async function getRemoteState(',a);
 assert.ok(a>=0&&b>a);
 const c={};vm.runInNewContext(drive.slice(a,b),c);
 const media={id:'foto-ficticia',fileId:'id-ficticio',mimeType:'image/png',size:4,sha256:'a'.repeat(64)};
 assert.equal(c.validateMediaManifest([media]).length,1);
 assert.throws(()=>c.validateMediaManifest([media,media]),/duplicado/);
 assert.throws(()=>c.validateMediaManifest([{...media,sha256:'bad'}]),/incompleto/);
 assert.throws(()=>c.validateMediaManifest([{...media,size:-1}]),/incompleto/);
 const remote={file:{id:'estado',modifiedTime:'2026-12-17T12:00:00Z'},data:{midias:[media]}};
 assert.equal(c.sameRemote(null,null),true);assert.equal(c.sameRemote(remote,JSON.parse(JSON.stringify(remote))),true);
 assert.equal(c.sameRemote(remote,{...remote,data:{midias:[]}}),false);
 assert.equal(c.sameRemote(remote,{...remote,file:{...remote.file,modifiedTime:'new'}}),false);
 assert.doesNotThrow(()=>c.checkSyncBase(null,{},null,false));
 assert.throws(()=>c.checkSyncBase(null,{},null,true),/referência/);
 assert.throws(()=>c.checkSyncBase(null,{snapshotId:'estado'},null,false),/referência/);
 assert.throws(()=>c.checkSyncBase(remote,{},null,false),/Versão diferente/);
 assert.throws(()=>c.checkSyncBase(remote,{snapshotId:'outro'},remote.file.modifiedTime,true),/Versão diferente/);
 assert.doesNotThrow(()=>c.checkSyncBase(remote,{snapshotId:'estado'},remote.file.modifiedTime,true));
 assert.match(drive,/name='midia-v2-'\+crypto.randomUUID\(\)/);
 assert.match(drive,/sameRemote\(remote,await getRemoteState\(\)\)/);
 assert.match(drive,/confirmed.file.id!==response.id/);
 assert.match(drive,/await restaurarBackup\(archive.blob\)/);
 assert.match(drive,/blob.size!==media.size\|\|await byteHash\(blob\)/);
 console.log('Drive: manifesto validado, referência remota obrigatória, mídia com novo identificador, conferência antes/depois e restauração ZIP sem Base64.');
}

{
 const app=read('app.js'),a=app.indexOf('function puladasDaSessao('),b=app.indexOf('const ROTULO_PROGRESSO=',a);
 assert.ok(a>=0&&b>a);
 const ctx={dataLocal:()=> '2026-12-21',prioridadeExercicio:()=> 'livre'};
 vm.runInNewContext(app.slice(a,b),ctx);
 const ex=(ok,extra={})=>({series:ok.length,sessaoData:'2026-12-21',sets:ok.map(ok=>({ok})),...extra});
 const remada=ex([true,true]),puxada=ex([false]),rosca=ex([false]),crunch=ex([false]);
 const ficha={grupos:[{ex:[remada,puxada]},{ex:[rosca]},{ex:[]},{ex:[crunch]}]};
 const alvo=(g,e)=>{const v=ctx.alvoAposExercicio(ficha,g,e);return v&&[v.gi,v.ei]};
 const estado=xs=>ctx.estadoProgresso(xs.map(x=>ctx.resumoAdaptativoExercicio(x)),'pendente');
 assert.deepEqual(alvo(0,0),[0,1]);assert.equal(estado([remada,puxada]),'pendente');
 puxada.sets[0].ok=true;
 assert.deepEqual(alvo(0,1),[1,0]);assert.equal(estado([remada,puxada]),'concluido');
 rosca.sets[0].ok=true;
 assert.deepEqual(alvo(1,0),[3,0]);assert.equal(ctx.estadoProgresso([],'pendente'),'neutro');
 crunch.sets[0].ok=true;
 assert.equal(alvo(3,0),null);assert.equal(estado([remada,puxada,rosca,crunch]),'concluido');
 remada.sets[0].ok=false;
 assert.deepEqual(alvo(3,0),[0,0]);assert.equal(estado([remada]),'pendente');
 remada.adaptacaoSessao={data:'2026-12-21',puladas:{0:'Aparelho indisponível'}};
 assert.equal(alvo(3,0),null);assert.equal(estado([remada]),'parcial');
 const alternativa=ex([true,false],{opcaoAtiva:1,registrosOpcoes:{0:{sets:[{ok:true},{ok:false}]}}});
 assert.equal(estado([alternativa]),'pendente','A mesma posição em duas abas não deve concluir o exercício');
 alternativa.registrosOpcoes[0].sets[1].ok=true;
 assert.equal(estado([alternativa]),'concluido','Posições diferentes em alternativas devem contar juntas');
 assert.equal(estado([ex([true],{sessaoData:'2026-12-20'})]),'pendente','Série antiga não vale para hoje');
 console.log('Avanço: respeita a ordem da ficha, grupos vazios, pendências anteriores, alternativas e séries puladas.');
}

{
 const app=read('app.js'),a=app.indexOf('function estadoProgresso('),b=app.indexOf('const ROTULO_PROGRESSO=',a);
 const c={};vm.runInNewContext(app.slice(a,b),c);
 const nova={previstas:2,cobertas:0,pendentes:2},iniciada={previstas:2,cobertas:1,pendentes:1};
 const feita={previstas:2,cobertas:2,pendentes:0},pulada={previstas:2,cobertas:1,pendentes:0};
 assert.equal(c.estadoProgresso([nova],'alternativo'),'alternativo');
 assert.equal(c.estadoProgresso([iniciada],'alternativo'),'alternativo');
 assert.equal(c.estadoProgresso([iniciada],'pendente'),'pendente');
 assert.equal(c.estadoProgresso([feita],'alternativo'),'concluido');
 assert.equal(c.estadoProgresso([pulada],'alternativo'),'parcial');
 assert.equal(c.estadoProgresso([nova],'neutro'),'neutro');
 console.log('Ficha alternativa: verde para ficha ativa fora da vez, sem ocultar um treino feito ou parcial.');
}

{
 const app=read('app.js'),a=app.indexOf('function ajustarCrucifixoInclinado('),b=app.indexOf('// A aba escolhida não altera',a);
 const e={nome:'Voador na máquina',sets:[{kg:55,reps:12,ok:true}],series:4,reps:'8-12',opcaoAtiva:1,ordemAbas:[1,0],registrosOpcoes:{0:{sets:[{kg:40}]}},videosExtras:{1:['clip']},alternativasPersonalizadas:[{nome:'Outra alternativa'}],abasVisiveis:[1]};
 const pausa={nome:'Voador na máquina'},outro={nome:'Crucifixo inverso na máquina'};
 const dados=[{grupos:[{nome:'Peito',ex:[e]},{nome:'Ombros',ex:[outro]}]},{pausada:true,grupos:[{nome:'Peito',ex:[pausa]}]}];
 let saves=0,fail=false;
 const ctx={dados,normalizarTexto:x=>String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),opcoesExercicio:x=>[{nome:x.nome},{nome:'Crossover'},{nome:'Crucifixo com halteres'},...(x.alternativasPersonalizadas||[])],salvar:()=>{if(fail)throw Error('Teste');saves++},localStorage:{setItem(){}},console:{warn(){}}};
 vm.runInNewContext(app.slice(a,b),ctx);
 const before=JSON.parse(JSON.stringify(e));
 assert.equal(ctx.ajustarCrucifixoInclinado(),1);
 assert.equal(e.alternativasPersonalizadas[1].nome,'Crucifixo inclinado na máquina');
 assert.equal(e.abasVisiveis.at(-1),4);
 for(const k of ['sets','series','reps','opcaoAtiva','ordemAbas','registrosOpcoes','videosExtras'])assert.deepEqual(e[k],before[k]);
 assert.equal(ctx.ajustarCrucifixoInclinado(),0);assert.equal(saves,1);
 assert.equal(pausa.alternativasPersonalizadas,undefined);assert.equal(outro.alternativasPersonalizadas,undefined);
 const jaTem={nome:'Peck deck',alternativasPersonalizadas:[{nome:'Crucifixo máquina inclinada'}],abasVisiveis:[]};
 dados[0].grupos[0].ex=[jaTem];
 assert.equal(ctx.ajustarCrucifixoInclinado(),1);assert.equal(jaTem.alternativasPersonalizadas.length,1);assert.equal(jaTem.abasVisiveis[0],3);
 const novo={nome:'Voador na máquina'},str=JSON.stringify(novo);
 dados[0].grupos[0].ex=[novo];fail=true;
 assert.equal(ctx.ajustarCrucifixoInclinado(),0);assert.equal(JSON.stringify(novo),str);
 console.log('Crucifixo inclinado: adiciona uma única alternativa, sem reindexar as anteriores, alterar dados ou fichas pausadas.');
}

{
 const app=read('app.js'),a=app.indexOf('function imagemAnatomicaPadrao('),b=app.indexOf('function renderEx(',a);
 const ctx={normalizarTexto:x=>String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()};
 vm.runInNewContext(app.slice(a,b),ctx);
 const path='./images/crucifixo-inclinado-na-maquina-v2.webp';
 assert.equal(ctx.imagemAnatomicaPadrao('Crucifixo inclinado na máquina'),path);
 assert.equal(ctx.imagemAnatomicaPadrao('Crucifixo máquina inclinada'),path);
 for(const n of ['Crucifixo inverso na máquina inclinada','Crucifixo inclinado com halteres','Voador na máquina','Supino inclinado na máquina'])assert.equal(ctx.imagemAnatomicaPadrao(n),null);
 assert.match(sw,/images\/crucifixo-inclinado-na-maquina-v2\.webp/);
 const image=readFileSync(new URL('../janelas/images/crucifixo-inclinado-na-maquina-v2.webp',import.meta.url));
 assert.equal(image.subarray(0,4).toString(),'RIFF');assert.equal(image.subarray(8,12).toString(),'WEBP');
 console.log('Anatomia: imagem padrão exclusiva do crucifixo inclinado, incluída no cache offline.');
}
