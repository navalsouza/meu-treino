(function(){
'use strict';
const $=id=>document.getElementById(id);
const menu=$('siaMenu'),status=$('siaStatus'),input=$('siaFile');
if(!menu||!status||!input)return;
let busy=false;
function message(text){status.textContent=text;status.hidden=!text}
function close(){menu.open=false}
function reveal(id,button){
 const panel=$(id);
 if(!panel)throw Error('Painel indisponível. Reabra o aplicativo.');
 if(panel.tagName==='DETAILS')panel.open=true;
 if(button){const target=$(button);if(!target)throw Error('Ação indisponível.');target.click()}
 panel.scrollIntoView({block:'start'});
}
function settings(){
 const panel=$('painelAjustes');
 if(panel.hidden)$('abrirAjustes').click();
 return panel;
}
async function identify(file){
 const bytes=new Uint8Array(await file.slice(0,4096).arrayBuffer());
 const ext=String(file.name||'').toLowerCase().split('.').pop();
 if(bytes.length>=12&&String.fromCharCode(...bytes.slice(8,12))==='.FIT')return 'run';
 if(bytes.length>=4&&bytes[0]===80&&bytes[1]===75&&bytes[2]===3&&bytes[3]===4)return 'backup';
 const head=new TextDecoder().decode(bytes).trimStart();
 if(ext==='json'&&head.startsWith('{'))return 'backup';
 if((ext==='tcx'&&/<(?:[\w.-]+:)?TrainingCenterDatabase\b/i.test(head))||(ext==='gpx'&&/<(?:[\w.-]+:)?gpx\b/i.test(head)))return 'run';
 return 'unknown';
}
async function routeFiles(files){
 if(busy||!files.length)return;
 busy=true;input.disabled=true;close();message('Identificando arquivos...');
 try{
  const types=await Promise.all(files.map(identify));
  if(types.includes('unknown'))throw Error('Arquivo não reconhecido. Selecione uma corrida FIT, TCX, GPX ou um backup ZIP/JSON do Meu Treino. Fotos e vídeos são adicionados no exercício correspondente.');
  if(types.includes('backup')){
   if(files.length!==1)throw Error('Adicione apenas um backup por vez, separado das atividades.');
   settings();$('backupStatus').scrollIntoView({block:'center'});
   if(typeof restaurarBackup!=='function')throw Error('Restaurador indisponível.');
   message('Backup identificado. Confira a validação antes de substituir os dados.');
   await restaurarBackup(files[0]);
  }else{
   if(typeof window.MeuTreinoImportRuns!=='function')throw Error('Leitor de atividades indisponível.');
   reveal('mtDiary');message('Atividades identificadas. Confira a seleção no diário.');
   await window.MeuTreinoImportRuns(files);
  }
 }catch(err){message(err.message)}finally{busy=false;input.disabled=false}
}
$('siaAddFile').onclick=()=>{close();input.click()};
input.onchange=()=>{const files=Array.from(input.files||[]);input.value='';void routeFiles(files)};
$('siaWeight').onclick=()=>{close();try{reveal('mtWeights','wtNew')}catch(e){message(e.message)}};
$('siaActivity').onclick=()=>{close();try{reveal('mtDiary','diaryNew')}catch(e){message(e.message)}};
$('siaBackup').onclick=()=>{close();settings();$('backupStatus').scrollIntoView({block:'center'});$('exportarBackup').click()};
$('siaSheets').onclick=()=>{close();try{reveal('gerenciadorFichas')}catch(e){message(e.message)}};
})();
