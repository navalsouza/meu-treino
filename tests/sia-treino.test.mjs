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
