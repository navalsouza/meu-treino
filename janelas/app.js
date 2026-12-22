const KEY='treino_cascata_timer_v1';
const LIBKEY='treino_biblioteca_grupos_v1';

// Intervalos sugeridos para hipertrofia: servem como ponto de partida, não regras fixas.
// Exercícios personalizados usam nome e grupo para escolher tempos conservadores.
const DESCANSO_VERSAO=1;
function recomendarDescanso(nome,grupo=''){
 const n=String(nome||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const g=String(grupo||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const regra=(series,troca,tipo)=>({series,troca,tipo});
 if(/pallof|abdomin|crunch|prancha|abdominal|infra\b|supra\b|core|isometri|rotacao de tronco/.test(n))return regra(75,60,'abdômen e estabilidade');
 if(/pulldown com bracos estendidos|pullover|crucifixo|crossover|peck deck|voador|face pull|elevacao lateral|elevacao frontal|elevacao posterior|rosca|triceps|kickback|coice|extensora|flexora|abdutora|adutora|panturrilha|encolhimento|antebraco|trapezio isolad/.test(n))return regra(90,90,'exercício de isolamento');
 if(/agach|hack|terra|stiff|romeno|leg ?press|afundo|bulgar|passada|levantamento|elevacao pelvica|hip thrust/.test(n))return regra(180,150,'composto exigente de membros inferiores');
 if(/supino|desenvolvimento|militar|shoulder press|dumbbell press|remada|puxada|barra fixa|barra livre|puxador|pulldown|paralela|mergulho|flexao de braco/.test(n))return regra(150,120,'composto de membros superiores');
 if(/abdomen|abdominal|core/.test(g))return regra(75,60,'abdômen e estabilidade');
 if(/panturrilha|triceps|biceps|adutor|abdutor/.test(g))return regra(90,90,'exercício de isolamento');
 if(/quadriceps|posterior|gluteo/.test(g))return regra(150,120,'membros inferiores');
 return regra(120,90,'exercício geral');
}
function descansoDaOpcao(e,nome,grupo,indice){
 const base=recomendarDescanso(nome,grupo);
 const custom=indice===0?null:e.descansosOpcoes?.[String(indice)];
 const series=indice===0?Number(e.desc):Number(custom?.series);
 const troca=indice===0?Number(e.descTroca):Number(custom?.troca);
 return {series:Number.isFinite(series)&&series>=0&&(indice===0||custom?.series!==undefined)?series:base.series,
         troca:Number.isFinite(troca)&&troca>=0&&(indice===0||custom?.troca!==undefined)?troca:base.troca,
         tipo:base.tipo};
}
function revisarDescansosCadastrados(forcar=false){
 let mudou=false,quantidade=0;
 for(const dia of dados||[])for(const grupo of dia.grupos||[])for(const e of grupo.ex||[]){
  if(!forcar&&e.descansoPlanoVersao===DESCANSO_VERSAO)continue;
  const tempos=recomendarDescanso(e.nome,grupo.nome);
  if(e.descAntesRevisao===undefined)e.descAntesRevisao=e.desc;
  e.desc=tempos.series;e.descTroca=tempos.troca;
  if(forcar)e.descansosOpcoes={};
  e.descansoPlanoVersao=DESCANSO_VERSAO;
  mudou=true;quantidade++;
 }
 if(mudou){
  salvar();
  // Sinaliza a mudança para o módulo Drive ao carregar, sem alterar o backup.
  try{localStorage.setItem('mt2_dirty_at',String(Date.now()))}catch(err){console.warn('Aviso de sincronização não registrado',err)}
 }
 return quantidade;
}

function ex(nome,series,reps,desc){
 const tempo=recomendarDescanso(nome);
 return {nome,series,reps,carga:'',desc:tempo.series,descTroca:tempo.troca,descansoPlanoVersao:DESCANSO_VERSAO,obs:'',video:null,sets:Array.from({length:series},()=>({kg:'',reps:'',ok:false}))};
}
const PLANO_ID='hipertrofia-ciclo-abdec-2026-11-23';
const PLANO_KEY='treino_plano_ativo_v2';
const CICLO_KEY='treino_ciclo_posicao_v2';
function x(nome,series,reps,desc,obs=''){
 const e=ex(nome,series,reps,desc);e.obs=obs;return e;
}
const padrao=[
{dia:'Treino A — Peito, ombros e tríceps',sigla:'A',aberto:false,grupos:[
 {nome:'Peito',aberto:false,ex:[
  x('Supino reto com halteres',3,'6-10',150,'Peitoral maior (região esternal). Amplitude confortável e progressão de carga.'),
  x('Supino inclinado na máquina convergente',3,'8-12',150,'Peitoral superior; se não houver máquina, usar halteres com banco a 15–30°.'),
  x('Crossover na polia alta',2,'12-15',90,'Peitoral; movimento controlado sem balanço.')
 ]},
 {nome:'Ombros',aberto:false,ex:[
  x('Desenvolvimento de ombros na máquina',2,'8-12',120,'Deltoide anterior e lateral.'),
  x('Elevação lateral unilateral na polia',3,'12-20',75,'Deltoide lateral; controle e amplitude confortável.'),
  x('Crucifixo inverso na máquina',2,'12-15',75,'Deltoide posterior.')
 ]},
 {nome:'Tríceps',aberto:false,ex:[
  x('Tríceps francês acima da cabeça na polia',3,'10-15',90,'Tríceps com ênfase na cabeça longa.'),
  x('Tríceps na polia com corda',2,'10-15',75,'Extensão de cotovelo com braços ao lado do corpo.')
 ]}
]},
{dia:'Treino B — Quadríceps e panturrilhas',sigla:'B',aberto:false,grupos:[
 {nome:'Quadríceps',aberto:false,ex:[
  x('Agachamento Hack',3,'6-10',180,'Quadríceps. Não force amplitude que descole quadril/lombar do apoio.'),
  x('Leg press 45°',3,'10-15',150,'Quadríceps e glúteos. Mantenha a lombar apoiada.'),
  x('Cadeira extensora',3,'10-15',90,'Quadríceps: reto femoral e vastos.')
 ]},
 {nome:'Posterior (leve)',aberto:false,ex:[x('Cadeira flexora sentada',2,'10-15',90,'Isquiotibiais, trabalho complementar.')]},
 {nome:'Panturrilhas',aberto:false,ex:[
  x('Panturrilha em pé na máquina',3,'8-12',90,'Gastrocnêmio medial e lateral.'),
  x('Panturrilha sentado',2,'12-20',75,'Maior ênfase relativa no sóleo.')
 ]}
]},
{dia:'Treino D — Superiores completos',sigla:'D',aberto:false,grupos:[
 {nome:'Peito',aberto:false,ex:[
  x('Supino inclinado com halteres',3,'8-12',150,'Peitoral superior.'),
  x('Peck deck (voador)',2,'12-15',90,'Peitoral maior.')
 ]},
 {nome:'Costas',aberto:false,ex:[
  x('Puxada frontal na polia com pegada pronada',2,'8-12',120,'Dorsais e redondo maior.'),
  x('Remada baixa na polia',2,'10-12',120,'Dorsais e região média das costas.')
 ]},
 {nome:'Ombros',aberto:false,ex:[
  x('Elevação lateral com halteres',3,'12-20',75,'Deltoide lateral.'),
  x('Crucifixo inverso na polia',2,'12-15',75,'Deltoide posterior.')
 ]},
 {nome:'Bíceps',aberto:false,ex:[x('Rosca direta na polia baixa com barra W',2,'10-15',75,'Bíceps braquial.')]},
 {nome:'Tríceps',aberto:false,ex:[x('Tríceps na polia com barra V',2,'10-15',75,'Tríceps braquial.')]}
]},
{dia:'Treino E — Posterior, glúteos e pernas',sigla:'E',aberto:false,grupos:[
 {nome:'Posterior',aberto:false,ex:[
  x('Terra romeno com halteres',3,'8-10',180,'Isquiotibiais e glúteos; coluna neutra e amplitude controlada.'),
  x('Cadeira flexora sentada',3,'10-15',90,'Isquiotibiais em posição alongada.')
 ]},
 {nome:'Glúteos',aberto:false,ex:[x('Elevação pélvica no Smith',3,'8-12',120,'Glúteo máximo.')]},
 {nome:'Quadríceps (complementar)',aberto:false,ex:[
  x('Agachamento búlgaro com halteres',2,'8-12',120,'Por perna; quadríceps e glúteos.'),
  x('Cadeira extensora',2,'12-15',90,'Quadríceps.')
 ]},
 {nome:'Adutores',aberto:false,ex:[x('Cadeira adutora',2,'12-15',75,'Adutores da coxa.')]},
 {nome:'Abdutores',aberto:false,ex:[x('Cadeira abdutora',2,'15-20',75,'Glúteo médio e outros abdutores do quadril.')]},
 {nome:'Panturrilhas',aberto:false,ex:[
  x('Panturrilha em pé na máquina',3,'8-12',90,'Gastrocnêmio.'),
  x('Panturrilha sentado',2,'12-20',75,'Sóleo.')
 ]}
]},
{dia:'Treino C — Costas, bíceps e abdômen',sigla:'C',aberto:false,grupos:[
 {nome:'Costas',aberto:false,ex:[
  x('Puxada frontal na polia com pegada neutra',3,'8-12',150,'Latíssimo do dorso; largura das costas.'),
  x('Remada articulada com peito apoiado',3,'8-12',150,'Romboides, trapézio médio e dorsais.'),
  x('Remada serrote com halter',2,'10-15',120,'Substitui a remada unilateral na polia. Faça por braço, com tronco estável.'),
  x('Pulldown com braços estendidos na polia',2,'12-15',90,'Latíssimo do dorso; minimize flexão dos cotovelos.')
 ]},
 {nome:'Bíceps',aberto:false,ex:[
  x('Rosca inclinada com halteres',3,'8-12',90,'Bíceps em posição alongada.'),
  x('Rosca Scott na máquina',2,'10-12',90,'Bíceps com estabilidade.'),
  x('Rosca martelo com halteres',2,'10-15',75,'Braquial e braquiorradial.'),
  x('Rosca concentrada com halter',2,'10-15',75,'Exercício extra. Faça por braço, sem balançar o tronco.')
 ]},
 {nome:'Abdômen',aberto:false,ex:[
  x('Crunch abdominal na polia',3,'10-15',75,'Reto abdominal.'),
  x('Pallof press na polia',2,'10-15',75,'Por lado; oblíquos e estabilização anti-rotação.')
 ]}
]}
];
let dados;try{dados=JSON.parse(localStorage.getItem(KEY))||JSON.parse(JSON.stringify(padrao))}catch{dados=JSON.parse(JSON.stringify(padrao))}
function novoIdFicha(){return 'f_'+(crypto.randomUUID?.()||Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,12))}
function garantirIdsFichas(){
 const usados=new Set();let alterado=false;
 for(const ficha of dados){
  if(typeof ficha.uid!=='string'||!ficha.uid.trim()||usados.has(ficha.uid)){
   ficha.uid=novoIdFicha();alterado=true;
  }
  usados.add(ficha.uid);
 }
 if(alterado)localStorage.setItem(KEY,JSON.stringify(dados));
}
garantirIdsFichas();
// Identidade estável de cada exercício, independente da posição nas fichas.
// As mídias antigas continuam nas chaves originais por segurança nesta versão.
function novoIdExercicio(){return 'ex_'+(crypto.randomUUID?.()||Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,12))}
function garantirIdsExercicios(){
 const usados=new Set();let mudou=false;
 for(const ficha of dados)for(const grupo of ficha.grupos||[])for(const e of grupo.ex||[]){
  if(typeof e.mt3id!=='string'||!e.mt3id.trim()||usados.has(e.mt3id)){
   // Se uma ficha foi duplicada antes desta atualização, o histórico ainda pode
   // apontar para o ID antigo. Guardá-lo permite consultar os registros anteriores.
   if(typeof e.mt3id==='string'&&e.mt3id.trim()&&!e.mt3legacyId)e.mt3legacyId=e.mt3id;
   e.mt3id=novoIdExercicio();mudou=true;
  }
  usados.add(e.mt3id);
 }
 return mudou;
}
if(garantirIdsExercicios())localStorage.setItem(KEY,JSON.stringify(dados));
if(!localStorage.getItem(KEY))localStorage.setItem(PLANO_KEY,PLANO_ID);
// Registros de carga/repetições são a referência permanente de cada exercício.
// As marcações S1/S2/S3 representam apenas a sessão do dia corrente.
function dataLocal(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
// Treino adaptativo: estado temporário por posição lógica de série, sem mudar fichas ou mídias.
function prioridadeExercicio(e){
 if(['essencial','complementar','opcional','livre'].includes(e.prioridadeTreino))return e.prioridadeTreino;
 const n=normalizarTexto(e.nome).trim();
 if(/^(supino inclinado|supino reto|elevacao lateral|crucifixo inverso|triceps na polia com corda|puxada frontal|remada baixa|rosca inclinad[ao]|abdominal na maquina|leg press|mesa ou cadeira flexora|terra romeno|panturrilha)/.test(n))return 'essencial';
 if(/^(voador|desenvolvimento|triceps frances|remada unilateral|remada articulada|pulldown|rosca scott|rosca martelo|abdomen infra|prancha|cadeira extensora|elevacao pelvica|abducao)/.test(n))return 'complementar';
 if(/^(paralelas|elevacao frontal|triceps testa|triceps coice|rosca concentrada|abdomen crunch|abdomen supra)/.test(n))return 'opcional';
 return 'livre';
}
function rotuloPrioridade(e){return ({essencial:'Essencial',complementar:'Complementar',opcional:'Opcional',livre:'Sem prioridade'})[prioridadeExercicio(e)]}
function puladasDaSessao(e){
 const v=e.adaptacaoSessao;
 return v&&v.data===dataLocal()&&v.puladas&&typeof v.puladas==='object'?v.puladas:{};
}
function resumoAdaptativoExercicio(e){
 const previstas=Math.max(0,Math.floor(Number(e.series)||0));
 const feitas=new Set();let realizadas=0;
 const variantes={...(e.registrosOpcoes||{}),[String(Number(e.opcaoAtiva)||0)]:{sets:e.sets||[]}};
 if(e.sessaoData===dataLocal())for(const v of Object.values(variantes))for(const [i,set] of (v.sets||[]).entries()){
  if(set.ok){realizadas++;if(i<previstas)feitas.add(i)}
 }
 const puladas=Object.entries(puladasDaSessao(e)).filter(([i])=>/^\d+$/.test(i)&&Number(i)<previstas&&!feitas.has(Number(i))).map(([i,motivo])=>({numero:Number(i)+1,motivo:String(motivo||'Sem motivo informado')}));
 return {previstas,realizadas,cobertas:feitas.size,puladas,pendentes:Math.max(0,previstas-feitas.size-puladas.length),indicesFeitos:[...feitas]};
}
function resumoAdaptativoFicha(ficha){
 const itens=(ficha?.grupos||[]).flatMap(g=>(g.ex||[]).map(e=>({grupo:g.nome,baseId:e.mt3id,nome:e.nome,prioridade:prioridadeExercicio(e),...resumoAdaptativoExercicio(e)})));
 return itens.reduce((a,e)=>({previstas:a.previstas+e.previstas,realizadas:a.realizadas+e.realizadas,cobertas:a.cobertas+e.cobertas,puladas:a.puladas+e.puladas.length,pendentes:a.pendentes+e.pendentes,itens:a.itens}),{previstas:0,realizadas:0,cobertas:0,puladas:0,pendentes:0,itens});
}
function textoResumoFicha(ficha){
 const r=resumoAdaptativoFicha(ficha);return r.realizadas+'/'+r.previstas+' séries'+(r.puladas?' · '+r.puladas+' puladas':'');
}
// O avanço segue a ficha aberta e considera posições distintas entre alternativas.
function alvoAposExercicio(ficha,gi,ei){
 const grupos=ficha.grupos;
 for(let passo=0;passo<grupos.length;passo++){
  const g=(gi+passo)%grupos.length,ex=grupos[g].ex;
  const inicio=g===gi?ei+1:0;
  for(let desvio=0;desvio<ex.length;desvio++){
   const i=(inicio+desvio)%ex.length;
   if(resumoAdaptativoExercicio(ex[i]).pendentes>0)return {gi:g,ei:i};
  }
 }
 return null;
}
function estadoProgresso(itens,estadoPendente,encerrado=false){
 const comMeta=itens.filter(r=>r.previstas>0);
 if(!comMeta.length)return 'neutro';
 if(comMeta.every(r=>r.cobertas>=r.previstas))return 'concluido';
 if(encerrado||comMeta.every(r=>r.pendentes===0))return 'parcial';
 return estadoPendente;
}
const ROTULO_PROGRESSO={pendente:'Pendente',alternativo:'Alternativo',concluido:'Concluído',parcial:'Parcial',neutro:''};
function aplicarProgresso(el,estado,rotulo){
 el.dataset.progresso=estado;
 el.setAttribute('aria-label',rotulo+(ROTULO_PROGRESSO[estado]?' · '+ROTULO_PROGRESSO[estado]:''));
 const selo=el.querySelector('.treino-progresso');
 if(selo){selo.textContent=ROTULO_PROGRESSO[estado];selo.hidden=!selo.textContent}
}
function atualizarProgressoTreino(){
 const atual=posicaoAtual(),tabs=document.getElementById('treinoTabs').children;
 const grupos=document.querySelectorAll('#app [data-treino-grupo]');
 const encerradas=window.MeuTreinoResultadosDeHoje?.()||new Map();
 for(const [di,ficha] of dados.entries()){
  const resumo=resumoAdaptativoFicha(ficha);
  const comProgresso=resumo.realizadas>0||resumo.puladas>0;
  const pendente=ficha.pausada?'neutro':di===atual?'pendente':'alternativo';
  const anterior=!comProgresso&&di!==atual?encerradas.get(ficha.uid):null;
  const porEx=new Map((anterior?.itens||[]).map(r=>[r.baseId,r]));
  const todos=[];
  for(const [gi,g] of ficha.grupos.entries()){
   const itens=g.ex.map(e=>{
    const r=resumoAdaptativoExercicio(e),historico=porEx.get(e.mt3id);
    return !historico||historico.previstas!==r.previstas?r:historico;
   });
   todos.push(...itens);
   if(di!==vistaTreino||!grupos[gi])continue;
   const cab=grupos[gi].querySelector('.head');
   aplicarProgresso(cab,estadoProgresso(itens,pendente,!!anterior),g.nome);
  }
  if(tabs[di]){
   tabs[di].classList.toggle('atual',di===atual);
   const estado=estadoProgresso(todos,pendente,!!anterior);
   aplicarProgresso(tabs[di],estado,rotuloTreino(di)+(ficha.pausada?' pausada':'')+(di===atual?' · Treino da vez':''));
  }
  if(di===vistaTreino){
   const cont=document.querySelector('#app .day-counter');
   if(cont)cont.textContent=anterior?'Sessão encerrada · '+anterior.realizadas+'/'+anterior.previstas+' séries':textoResumoFicha(ficha);
  }
 }
}
function avancarAposExercicio(di,gi,ei,painel){
 if(di!==vistaTreino||!painel.isConnected)return;
 const ficha=dados[di],alvo=alvoAposExercicio(ficha,gi,ei);
 const estado=ficha.grupos[gi].ex[ei];
 const moverGrupo=alvo?.gi!==gi;
 // Recolher a mídia inteira não deve deixar o vídeo tocando fora da tela.
 const origem=moverGrupo?painel.closest('.group'):painel;
 origem.querySelectorAll('video').forEach(v=>v.pause());
 let proximo, foco;
 if(moverGrupo){
  ficha.grupos[gi].aberto=false;
  for(const e of ficha.grupos[gi].ex)e.aberto=false;
  if(alvo){
   ficha.grupos[alvo.gi].aberto=true;
   ficha.grupos[alvo.gi].ex.forEach((e,i)=>{e.aberto=i===alvo.ei});
  }
  try{salvar()}catch(err){console.warn('Posição da ficha não guardada',err)}
  render();
  foco=document.querySelector('#app .day-heading');
 }else{
  estado.aberto=false;
  painel.open=false;
  proximo=painel.parentElement.querySelector('[data-treino-exercicio="'+alvo.ei+'"]');
  if(proximo)proximo.open=true;
  else render();
 }
 if(alvo){
  proximo=document.querySelector('#app [data-treino-grupo="'+alvo.gi+'"] [data-treino-exercicio="'+alvo.ei+'"]');
  foco=proximo?.querySelector('.ex-summary')||foco;
 }
 const feito=opcoesExercicio(estado)[indiceOpcao(estado,opcoesExercicio(estado))].nome;
 const status=document.getElementById('statusSequenciaTreino');
 if(alvo){
  const g=ficha.grupos[alvo.gi],e=g.ex[alvo.ei],opts=opcoesExercicio(e);
  status.textContent=feito+' encerrado. Próximo: '+g.nome+' · '+opts[indiceOpcao(e,opts)].nome+'.';
 }else{
  const r=resumoAdaptativoFicha(ficha);
  status.textContent=r.puladas?'Sem séries pendentes · '+r.puladas+' puladas.':'Todas as séries concluídas.';
 }
 status.hidden=false;
 if(!alvo)foco=status;
 foco?.focus({preventScroll:true});
 foco?.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
function prepararSessoes(){
 const hoje=dataLocal();let alterado=false;
 for(const dia of dados)for(const grupo of dia.grupos)for(const e of grupo.ex){
  if(!Array.isArray(e.sets)){e.sets=[];alterado=true}
  // Na migração, preserve cargas e repetições já registradas, mas não carregue
  // séries concluídas antigas como se pertencessem ao treino de hoje.
  if(e.sessaoData!==hoje){
   for(const s of e.sets){if(s.ok){s.ok=false;alterado=true}}
   for(const rec of Object.values(e.registrosOpcoes||{}))for(const s of rec.sets||[]){if(s.ok){s.ok=false;alterado=true}}
   delete e.adaptacaoSessao;
   selecionarPrincipalNovaSessao(e);
   e.sessaoData=hoje;alterado=true;
  }
 }
 if(alterado)salvar();
}
prepararSessoes();
let T={id:null,rest:0,rodando:false,ultimo:0,intervalo:null,tipo:'series'};
// IndexedDB é a opção principal. Em Android (content://, alguns leitores de HTML),
// pode ser bloqueado; usamos localStorage para imagens COMPACTADAS como compatibilidade.
// Nunca afirmamos que essa opção tem a mesma capacidade/garantia do IndexedDB.
const FOTO_DB='meu_treino_fotos_v1', FOTO_STORE='aparelhos';
const FOTO_LOCAL_PREFIX='meu_treino_imagem_compat_v1__';
let fotoDbPromise,midiaSomenteLocal=false;
const avisoMemoria=document.getElementById('avisoArmazenamento');
function avisarModoCompatibilidade(){
 if(avisoMemoria){avisoMemoria.hidden=false;avisoMemoria.textContent='⚠️ Armazenamento limitado no Android. Faça um backup em ⚙ Ajustes após adicionar imagens.'}
}
function ativarModoLocal(erro){
 if(!midiaSomenteLocal){console.warn('IndexedDB indisponível; usando armazenamento local de imagens:',erro);midiaSomenteLocal=true;avisarModoCompatibilidade()}
}
function bancoFotos(){
 if(midiaSomenteLocal)return Promise.reject(new Error('IndexedDB indisponível; modo local ativo'));
 if(!('indexedDB' in window)){ativarModoLocal('API não disponível');return Promise.reject(new Error('IndexedDB indisponível'))}
 if(!fotoDbPromise){
  fotoDbPromise=new Promise((resolve,reject)=>{
   let req;
   try{req=indexedDB.open(FOTO_DB,1)}catch(e){reject(e);return}
   req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(FOTO_STORE))req.result.createObjectStore(FOTO_STORE)};
   req.onsuccess=()=>resolve(req.result);
   req.onerror=()=>reject(req.error||new Error('Falha ao abrir o banco de imagens'));
   req.onblocked=()=>reject(new Error('Banco de imagens bloqueado'));
  }).catch(err=>{ativarModoLocal(err);throw err});
 }
 return fotoDbPromise;
}
function chavesMidiaLocal(){
 const ret=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k?.startsWith(FOTO_LOCAL_PREFIX))ret.push(k)}return ret;
}
// Preserva textos de infográficos com JPEG/WebP de resolução adaptável. Não altera o arquivo original na galeria.
async function otimizarFotoLocal(blob,largura=1500,qualidade=.88){
 if(!blob.type.startsWith('image/'))throw new Error('Este navegador não permite armazenar vídeos aqui. Abra o aplicativo por HTTPS para adicionar vídeos; seus registros de treino continuam disponíveis.');
 const u=URL.createObjectURL(blob);
 try{
  const img=await new Promise((resolve,reject)=>{const x=new Image();x.onload=()=>resolve(x);x.onerror=()=>reject(new Error('Não consegui ler a imagem'));x.src=u});
  const escala=Math.min(1,largura/Math.max(img.naturalWidth,img.naturalHeight));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*escala));canvas.height=Math.max(1,Math.round(img.naturalHeight*escala));
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Não foi possível preparar a imagem');ctx.drawImage(img,0,0,canvas.width,canvas.height);
  const b=await new Promise((resolve,reject)=>canvas.toBlob(v=>v?resolve(v):reject(new Error('Falha na compactação da imagem')),'image/webp',qualidade));
  return b;
 }finally{URL.revokeObjectURL(u)}
}
async function guardarFotoLocal(id,blob){
 if(!(blob instanceof Blob))throw new Error('Arquivo inválido');
 if(!blob.type.startsWith('image/'))throw new Error('Vídeos não podem ser salvos no modo local do Android. Use uma versão HTTPS do aplicativo para vídeos.');
 let ultimoErro;
 const tentativas=[[1600,.90],[1400,.87],[1250,.82],[1100,.77],[950,.70],[820,.64]];
 for(const [largura,qualidade] of tentativas){
  const reduzido=await otimizarFotoLocal(blob,largura,qualidade);
  const base64=await blobEmBase64(reduzido);
  try{
   localStorage.setItem(FOTO_LOCAL_PREFIX+id,base64);
   return reduzido;
  }catch(err){ultimoErro=err;if(err?.name==='SecurityError')break}
 }
 throw new Error('Sem espaço ou sem permissão para salvar esta imagem neste endereço local do Android. Faça backup e abra o aplicativo via HTTPS para guardar mais imagens. '+(ultimoErro?.message||''));
}
async function obterFoto(id){
 try{const local=localStorage.getItem(FOTO_LOCAL_PREFIX+id);if(local)return dataUrlEmBlob(local)}catch(err){console.warn('Falha ao acessar imagem local',err)}
 if(midiaSomenteLocal)return null;
 try{
  const db=await bancoFotos();return await new Promise((resolve,reject)=>{
   const req=db.transaction(FOTO_STORE,'readonly').objectStore(FOTO_STORE).get(id);
   req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error)
  });
 }catch(err){ativarModoLocal(err);return null}
}
async function guardarFoto(id,blob){
 if(!midiaSomenteLocal){
  try{
   const db=await bancoFotos();
   await new Promise((resolve,reject)=>{const tx=db.transaction(FOTO_STORE,'readwrite');tx.objectStore(FOTO_STORE).put(blob,id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error('Erro ao salvar a mídia'))});
   localStorage.removeItem(FOTO_LOCAL_PREFIX+id);
   return blob;
  }catch(err){ativarModoLocal(err)}
 }
 return guardarFotoLocal(id,blob);
}
async function excluirFoto(id){
 // Não remover uma eventual imagem local se não conseguirmos apagar a do IndexedDB.
 if(!midiaSomenteLocal){
  try{const db=await bancoFotos();await new Promise((resolve,reject)=>{const tx=db.transaction(FOTO_STORE,'readwrite');tx.objectStore(FOTO_STORE).delete(id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});}catch(err){ativarModoLocal(err)}
 }
 localStorage.removeItem(FOTO_LOCAL_PREFIX+id);
}
let midiaMenuAtual=null;
function fecharMenuMidia(){document.getElementById('midiaMenu').classList.remove('ativa');midiaMenuAtual=null}
function abrirMenuMidia(tipo,acoes){midiaMenuAtual=acoes;const m=document.getElementById('midiaMenu');document.getElementById('midiaMenuTitulo').textContent=tipo==='anatomia'?'🧠 Imagem anatômica':tipo==='foto'?'📷 Foto do aparelho':'🎬 Vídeo do exercício';document.getElementById('midiaAmpliar').style.display=tipo==='video'?'none':'block';document.getElementById('midiaRemover').style.display=typeof acoes.remover==='function'?'block':'none';m.classList.add('ativa')}
document.getElementById('midiaCancelar').onclick=fecharMenuMidia;
document.getElementById('midiaMenu').onclick=e=>{if(e.target.id==='midiaMenu')fecharMenuMidia()};
for(const [botao,acao] of [['midiaAmpliar','ampliar'],['midiaTrocar','trocar'],['midiaRemover','remover']]){
 document.getElementById(botao).onclick=()=>{const f=midiaMenuAtual?.[acao];fecharMenuMidia();if(f)f()};
}
function abrirFoto(src){document.getElementById('fotoGrande').src=src;document.getElementById('fotoModal').classList.add('visivel')}
function fecharFoto(){document.getElementById('fotoModal').classList.remove('visivel');document.getElementById('fotoGrande').removeAttribute('src')}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){fecharFoto();fecharMenuMidia()}});
document.getElementById('fotoModal').addEventListener('click',e=>{if(e.target.id==='fotoModal')fecharFoto()});
async function reduzirFoto(file){
 // Reduz fotos grandes para preservar espaço no celular, sem alterar o treino.
 if(!file.type.startsWith('image/')) throw new Error('Selecione uma imagem válida');
 const url=URL.createObjectURL(file);
 try{
  const im=await new Promise((res,rej)=>{const img=new Image();img.onload=()=>res(img);img.onerror=()=>rej(new Error('Não foi possível abrir esta foto'));img.src=url});
  const limite=1400, escala=Math.min(1,limite/Math.max(im.naturalWidth,im.naturalHeight));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(im.naturalWidth*escala));canvas.height=Math.max(1,Math.round(im.naturalHeight*escala));
  canvas.getContext('2d').drawImage(im,0,0,canvas.width,canvas.height);
  return await new Promise((res,rej)=>canvas.toBlob(b=>b?res(b):rej(new Error('Falha ao preparar a foto')),'image/jpeg',.82));
 }finally{URL.revokeObjectURL(url)}
}

function validarImagemAnatomica(file){
 if(!file || !['image/png','image/jpeg','image/webp','image/avif'].includes(file.type))throw new Error('Escolha uma imagem PNG, JPG, WebP ou AVIF.');
 if(file.size>25*1024*1024)throw new Error('Esta imagem excede 25 MB. Envie uma versão menor.');
 // A imagem original é guardada sem recompressão, preservando os textos legíveis.
 return file;
}
function salvar(){
 garantirIdsExercicios();
 localStorage.setItem(KEY,JSON.stringify(dados));
}
function fmt(s){s=Math.max(0,Math.ceil(s));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function beep(){try{const a=new AudioContext(),o=a.createOscillator(),g=a.createGain();o.connect(g);g.connect(a.destination);o.frequency.value=900;g.gain.value=.15;o.start();setTimeout(()=>o.stop(),300)}catch{} if(navigator.vibrate)navigator.vibrate([300,150,500])}
function iniciar(id,seg,tipo='series'){clearInterval(T.intervalo);T={id,rest:+seg||0,rodando:true,ultimo:Date.now(),intervalo:null,tipo};T.intervalo=setInterval(tick,250);renderRelogios()}
function tick(){if(!T.rodando)return;const n=Date.now();T.rest-=(n-T.ultimo)/1000;T.ultimo=n;if(T.rest<=0){T.rest=0;T.rodando=false;clearInterval(T.intervalo);beep()}renderRelogios()}
function pausa(){if(!T.id)return;T.rodando=!T.rodando;T.ultimo=Date.now();renderRelogios()}
function zerar(){clearInterval(T.intervalo);T={id:null,rest:0,rodando:false,ultimo:0,intervalo:null,tipo:'series'};renderRelogios()}
function selecionarDescanso(id,tipo,seg){clearInterval(T.intervalo);T={id,rest:Math.max(0,+seg||0),rodando:false,ultimo:0,intervalo:null,tipo};renderRelogios()}
function renderRelogios(){
 document.querySelectorAll('[data-timer]').forEach(x=>{
  const c=x.querySelector('.clock'),botao=x.querySelector('.start'),ativo=x.dataset.timer===T.id;
  const tipo=ativo&&T.tipo==='troca'?'troca':'series';
  const seg=+(tipo==='troca'?x.dataset.troca:x.dataset.desc)||0;
  c.textContent=ativo?fmt(T.rest):fmt(seg);
  const txt=x.querySelector('.modo-descanso-label');if(txt)txt.textContent=tipo==='troca'?'Próximo exercício':'Entre séries';
  const opts=x.nextElementSibling;
  if(opts?.classList.contains('desc-opcoes'))opts.querySelectorAll('.desc-modo').forEach(b=>{const selected=b.dataset.modo===tipo;b.classList.toggle('ativo',selected);b.setAttribute('aria-pressed',String(selected))});
  botao.textContent=ativo?(T.rodando?'⏸ Pausar':T.rest===0?'▶ Reiniciar':'▶ Continuar'):'▶ Iniciar';
  botao.setAttribute('aria-label',ativo?(T.rodando?'Pausar descanso':'Continuar descanso'):'Iniciar descanso');
 });
}
function esc(s){return String(s??'').replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]))}


// Mapa anatômico ilustrativo: volume relativo de séries marcadas e atuação principal/indireta.
const PARTES=['peito','deltoide_anterior','deltoide_lateral','deltoide_posterior','biceps','triceps','braquiorradial','flexores_punho','extensores_punho','trapezio','romboides','dorsais','eretores','reto_abdominal','obliquos','serrato','quadriceps','adutores','posterior','gluteos','panturrilhas','tibial'];
const ROTULOS={peito:'Peitoral',deltoide_anterior:'Deltoide anterior',deltoide_lateral:'Deltoide lateral',deltoide_posterior:'Deltoide posterior',biceps:'Bíceps',triceps:'Tríceps',braquiorradial:'Braquiorradial',flexores_punho:'Flexores do punho',extensores_punho:'Extensores do punho',trapezio:'Trapézio',romboides:'Romboides',dorsais:'Dorsais',eretores:'Eretores da coluna',reto_abdominal:'Reto abdominal',obliquos:'Oblíquos',serrato:'Serrátil anterior',quadriceps:'Quadríceps',adutores:'Adutores',posterior:'Posteriores da coxa',gluteos:'Glúteos',panturrilhas:'Panturrilhas',tibial:'Tibial anterior'};
function normalizarTexto(t){return String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
function padraoGrupoMuscular(nome){
 const n=normalizarTexto(nome);
 if(/peito|peitoral/.test(n))return ['peito'];
 if(/ombro|deltoide/.test(n))return ['deltoide_anterior','deltoide_lateral','deltoide_posterior'];
 if(/triceps/.test(n))return ['triceps'];
 if(/biceps/.test(n))return ['biceps'];
 if(/costas|dorsal/.test(n))return ['dorsais'];
 if(/trapezio/.test(n))return ['trapezio'];
 if(/quadriceps/.test(n))return ['quadriceps'];
 if(/posterior|isquiotib/.test(n))return ['posterior'];
 if(/gluteo|abdutor/.test(n))return ['gluteos'];
 if(/panturrilha/.test(n))return ['panturrilhas'];
 if(/abdomen|abdominal|core/.test(n))return ['reto_abdominal','obliquos'];
 if(/lombar/.test(n))return ['eretores'];
 if(/antebraco/.test(n))return ['braquiorradial','flexores_punho'];
 if(/adutor/.test(n))return ['adutores'];
 return [];
}
function musculosDoExercicio(nome,grupo){
 const n=normalizarTexto(nome), principais=[],indiretos=[];
 const p=(...a)=>principais.push(...a),i=(...a)=>indiretos.push(...a);
 if(/crucifixo inverso|reverse fly|face pull|voador inverso/.test(n)){p('deltoide_posterior');i('romboides','trapezio')}
 else if(/supino|crucifixo|crossover|peck|voador|flexao de braco/.test(n)){p('peito');i('triceps','deltoide_anterior','serrato')}
 else if(/desenvolvimento|shoulder press/.test(n)){p('deltoide_anterior','deltoide_lateral');i('triceps','trapezio')}
 else if(/elevacao lateral/.test(n)){p('deltoide_lateral');i('trapezio')}
 else if(/elevacao frontal/.test(n)){p('deltoide_anterior');i('serrato')}
 else if(/remada alta/.test(n)){p('deltoide_lateral','trapezio');i('biceps')}
 else if(/remada|serrote/.test(n)){p('dorsais','romboides');i('biceps','deltoide_posterior','trapezio','braquiorradial')}
 else if(/puxada|pulldown|barra fixa|pullover/.test(n)){p('dorsais');i('biceps','braquiorradial','romboides')}
 else if(/encolhimento/.test(n)){p('trapezio');i('braquiorradial')}
 else if(/rosca inversa/.test(n)){p('braquiorradial','biceps');i('extensores_punho')}
 else if(/rosca martelo/.test(n)){p('braquiorradial','biceps');i('flexores_punho')}
 else if(/rosca de punho|flexao de punho/.test(n)){p('flexores_punho')}
 else if(/extensao de punho/.test(n)){p('extensores_punho')}
 else if(/rosca/.test(n)){p('biceps');i('braquiorradial','flexores_punho')}
 else if(/triceps|testa|frances/.test(n)){p('triceps');i('deltoide_anterior')}
 else if(/agachamento|leg press|hack|afundo|passada/.test(n)){p('quadriceps','gluteos');i('adutores','posterior','reto_abdominal')}
 else if(/extensora/.test(n)){p('quadriceps')}
 else if(/flexora/.test(n)){p('posterior');i('panturrilhas')}
 else if(/terra romeno|stiff/.test(n)){p('posterior','gluteos');i('eretores','braquiorradial')}
 else if(/terra|levantamento terra/.test(n)){p('gluteos','posterior','eretores');i('quadriceps','trapezio','braquiorradial')}
 else if(/elevacao pelvica|hip thrust|ponte de gluteo/.test(n)){p('gluteos');i('posterior')}
 else if(/aducao|adutora/.test(n)){p('adutores')}
 else if(/abducao|abdutora/.test(n)){p('gluteos')}
 else if(/panturrilha/.test(n)){p('panturrilhas')}
 else if(/tibial/.test(n)){p('tibial')}
 else if(/prancha lateral|rotacao de tronco|pallof/.test(n)){p('obliquos');i('reto_abdominal')}
 else if(/prancha|crunch|abdominal/.test(n)){p('reto_abdominal');i('obliquos')}
 else if(/lombar|hiperextensao/.test(n)){p('eretores');i('gluteos','posterior')}
 if(!principais.length)p(...padraoGrupoMuscular(grupo));
 return {principais:[...new Set(principais)],indiretos:[...new Set(indiretos.filter(x=>!principais.includes(x)))]};
}
function contribuicao(e,grupo){
 const m=musculosDoExercicio(opcoesExercicio(e)[indiceOpcao(e,opcoesExercicio(e))].nome,grupo),feito=(e.sets||[]).filter(s=>s.ok).length;
 const planejadas=Math.max(0,Number(e.series)||0),principais={},indiretos={},previsaoPrincipal={},previsaoIndireta={};
 for(const musculo of m.principais){principais[musculo]=feito;previsaoPrincipal[musculo]=planejadas}
 for(const musculo of m.indiretos){indiretos[musculo]=feito*.35;previsaoIndireta[musculo]=planejadas*.35}
 return {principais,indiretos,previsaoPrincipal,previsaoIndireta,feito};
}
function resumoMapaItens(itens){
 const total={};let concluidas=0;
 for(const {e,grupo} of itens){
  const c=contribuicao(e,grupo);concluidas+=c.feito;
  for(const [chave,campo] of [['principais','principal'],['indiretos','indireto'],['previsaoPrincipal','planejado'],['previsaoIndireta','auxiliarPlanejado']]){
   for(const [m,n] of Object.entries(c[chave])){const t=total[m]||(total[m]={principal:0,indireto:0,planejado:0,auxiliarPlanejado:0});t[campo]+=n}
  }
 }
 return {total,concluidas};
}
function resumoMapa(exercicios,grupo){return resumoMapaItens(exercicios.map(e=>({e,grupo})))}
function listaMusculos(res,tipo){
 return Object.entries(res.total)
  .filter(([,t])=>tipo==='principal'?t.planejado>0:t.auxiliarPlanejado>0)
  .sort((a,b)=>tipo==='principal'?(b[1].planejado-a[1].planejado):(b[1].auxiliarPlanejado-a[1].auxiliarPlanejado))
  .map(([m,t])=>tipo==='principal'?`${ROTULOS[m]} (${Math.round(t.principal)}/${Math.round(t.planejado)} séries)`:ROTULOS[m]);
}
function htmlChips(arr,alt=false,vazio='Nenhum'){return (arr&&arr.length?arr:[vazio]).map(x=>`<span class="chip ${alt?'alt':''}">${esc(x)}</span>`).join('')}
function htmlFocoExercicio(e,grupo){
 const opts=opcoesExercicio(e),m=musculosDoExercicio(opts[indiceOpcao(e,opts)].nome,grupo);
 const principais=m.principais.map(x=>ROTULOS[x]);
 const indiretos=m.indiretos.map(x=>ROTULOS[x]);
 return `<div class="exercise-focus"><div class="row"><b>Foco principal:</b> ${esc(principais.join(', ')||grupo||'não definido')}</div><div class="row"><b>Participação auxiliar:</b> ${esc(indiretos.join(', ')||'nenhuma relevante')}</div></div>`;
}
function htmlResumoDia(dia){
 const itens=dia.grupos.flatMap(g=>(g.ex||[]).map(e=>({e,grupo:g.nome})));
 const res=resumoMapaItens(itens);
 const grupos=dia.grupos.map(g=>g.nome);
 const principais=listaMusculos(res,'principal');
 const indiretos=listaMusculos(res,'indireto');
 return `<section class="day-summary"><div><h3>📋 Visão do treino</h3><div class="small">Resumo dos grupos musculares, sem manequins. As imagens anatômicas ficam na ficha de cada exercício.</div></div><div><div class="small"><strong>Grupos deste treino</strong></div><div class="group-chips">${htmlChips(grupos,false,'Nenhum grupo cadastrado')}</div></div><div class="small"><strong>Séries concluídas nesta sessão:</strong> ${res.concluidas}</div><div><div class="small"><strong>Músculos principais</strong></div><div class="muscle-chip-wrap">${htmlChips(principais,false,'Sem exercícios cadastrados')}</div></div><div><div class="small"><strong>Participação auxiliar</strong></div><div class="muscle-chip-wrap">${htmlChips(indiretos,true,'Nenhum auxiliar previsto')}</div></div></section>`;
}
function htmlResumoGrupo(exercicios,grupo){
 const res=resumoMapa(exercicios,grupo);
 const principais=listaMusculos(res,'principal'),indiretos=listaMusculos(res,'indireto');
 return `<div class="resumo-grupo"><h4>🎯 Resumo muscular do grupo · ${res.concluidas} séries concluídas</h4><div class="muscle-chip-wrap">${htmlChips(principais,false,'Nenhum músculo principal')}</div>${indiretos.length?`<div class="small">Auxiliares: ${esc(indiretos.join(', '))}</div>`:''}</div>`;
}


// O primeiro item corresponde sempre ao exercício original. As demais são opções práticas,
// com foco muscular semelhante. O usuário escolhe o que realmente executou.
const ALTERNATIVAS_TREINO={
 'supino reto com halteres':[['Supino reto na máquina','Máquina','Mais estabilidade'],['Supino reto com barra','Barra e anilhas','Carga progressiva'],['Supino reto no Smith','Smith','Trajetória guiada']],
 'supino inclinado na maquina convergente':[['Supino inclinado com halteres','Halteres','Amplitude livre'],['Supino inclinado com barra','Barra e anilhas','Banco inclinado'],['Supino inclinado no Smith','Smith','Trajetória guiada']],
 'crossover na polia alta':[['Voador na máquina','Máquina','Isolamento do peitoral'],['Crucifixo reto com halteres','Halteres','Controle na fase excêntrica'],['Crossover na polia média','Polia','Variação do ângulo']],
 'desenvolvimento de ombros na maquina':[['Desenvolvimento com halteres sentado','Halteres','Movimento livre'],['Desenvolvimento com barra sentado','Barra','Estabilidade do tronco'],['Desenvolvimento no Smith','Smith','Trajetória guiada']],
 'elevacao lateral unilateral na polia':[['Elevação lateral com halteres','Halteres','Fácil de encontrar'],['Elevação lateral na máquina','Máquina','Boa estabilidade'],['Elevação lateral bilateral na polia','Polia baixa','Duas mãos']],
 'crucifixo inverso na maquina':[['Crucifixo inverso na polia','Polias cruzadas','Deltoide posterior'],['Crucifixo inverso inclinado com halteres','Halteres','Banco inclinado'],['Crucifixo inverso unilateral na polia','Polia','Um braço por vez']],
 'triceps frances acima da cabeca na polia':[['Tríceps francês com halter','Halter','Acima da cabeça'],['Tríceps francês com barra W','Barra W','Acima da cabeça'],['Extensão de tríceps acima da cabeça unilateral na polia','Polia','Um braço']],
 'triceps na polia com corda':[['Tríceps na polia com barra reta','Polia + barra','Extensão de cotovelo'],['Tríceps na polia com barra V','Polia + barra V','Pegada neutra'],['Tríceps coice com halter','Halter','Alternativa livre']],
 'agachamento hack':[['Agachamento no Smith','Smith','Atenção à técnica'],['Agachamento goblet','Halter','Carga moderada'],['Agachamento com barra','Barra e anilhas','Exige mais estabilização']],
 'leg press 45°':[['Leg press horizontal','Máquina','Outra posição'],['Agachamento no Smith','Smith','Alternativa multiarticular'],['Agachamento goblet','Halter','Variação livre']],
 'cadeira extensora':[['Extensão unilateral de joelho na máquina','Máquina','Uma perna'],['Agachamento com calcanhares elevados','Halter','Ênfase em quadríceps'],['Spanish squat','Faixa elástica','Alternativa de quadríceps']],
 'cadeira flexora sentada':[['Mesa flexora deitada','Máquina','Flexão de joelho'],['Flexora unilateral em pé','Máquina','Uma perna'],['Flexão de joelhos com bola suíça','Bola suíça','Menor carga externa']],
 'panturrilha em pe na maquina':[['Panturrilha em pé no Smith','Smith','Joelhos estendidos'],['Panturrilha no leg press','Leg press','Joelhos quase estendidos'],['Panturrilha unilateral com halter','Halter','Uma perna']],
 'panturrilha sentado':[['Panturrilha sentado com halteres','Halteres','Joelhos flexionados'],['Panturrilha sentado na máquina','Máquina','Sóleo'],['Panturrilha sentado no Smith','Smith','Joelhos flexionados']],
 'supino inclinado com halteres':[['Supino inclinado na máquina convergente','Máquina','Mais estabilidade'],['Supino inclinado no Smith','Smith','Banco inclinado'],['Supino inclinado com barra','Barra','Carga progressiva']],
 'peck deck (voador)':[['Crossover na polia média','Polia','Isolamento do peito'],['Crucifixo com halteres no banco','Halteres','Amplitude controlada'],['Crossover na polia alta','Polia','Mudança de ângulo']],
 'puxada frontal na polia com pegada pronada':[['Barra fixa pronada','Peso corporal','Precisa de força relativa'],['Puxada articulada pronada','Máquina','Maior estabilidade'],['Puxada frontal unilateral na polia','Polia','Uma mão']],
 'remada baixa na polia':[['Remada baixa na máquina','Máquina','Tronco apoiado'],['Remada curvada com halteres','Halteres','Movimento livre'],['Remada com barra T','Barra T','Trabalho das costas']],
 'elevacao lateral com halteres':[['Elevação lateral unilateral na polia','Polia','Tensão contínua'],['Elevação lateral na máquina','Máquina','Estabilidade'],['Elevação lateral sentado com halteres','Halteres','Menos balanço']],
 'crucifixo inverso na polia':[['Crucifixo inverso na máquina','Máquina','Estabilidade'],['Crucifixo inverso inclinado com halteres','Halteres','Livre'],['Crucifixo inverso unilateral na polia','Polia','Unilateral']],
 'rosca direta na polia baixa com barra w':[['Rosca direta com barra W','Barra W','Bíceps'],['Rosca direta com halteres','Halteres','Livre'],['Rosca Scott na máquina','Máquina','Braço estabilizado']],
 'triceps na polia com barra v':[['Tríceps na polia com corda','Polia','Pegada livre'],['Tríceps na polia com barra reta','Polia','Barra'],['Tríceps testa com barra W','Barra W','Outra posição do ombro']],
 'terra romeno com halteres':[['Terra romeno com barra','Barra e anilhas','Movimento de quadril'],['Terra romeno no Smith','Smith','Trajetória guiada'],['Stiff com halteres','Halteres','Alongamento controlado']],
 'elevacao pelvica no smith':[['Elevação pélvica com barra','Barra','Hip thrust'],['Elevação pélvica na máquina','Máquina','Estabilidade'],['Ponte de glúteos com halter','Halter','Amplitude diferente']],
 'agachamento bulgaro com halteres':[['Agachamento búlgaro no Smith','Smith','Mais estabilidade'],['Afundo reverso com halteres','Halteres','Passada reversa'],['Afundo no lugar com barra','Barra','Controle do movimento']],
 'cadeira adutora':[['Adução de quadril unilateral na polia','Polia baixa','Adutores'],['Adução lateral com faixa elástica','Elástico','Alternativa leve'],['Adução de quadril deitado','Peso corporal','Alternativa leve']],
 'cadeira abdutora':[['Abdução de quadril em pé na polia','Polia','Glúteo médio'],['Caminhada lateral com miniband','Miniband','Resistência elástica'],['Abdução de quadril deitado','Peso corporal','Alternativa leve']],
 'puxada frontal na polia com pegada neutra':[['Puxada articulada pegada neutra','Máquina','Estabilidade'],['Barra fixa pegada neutra','Peso corporal','Mais exigente'],['Puxada unilateral na polia','Polia','Um braço']],
 'remada articulada com peito apoiado':[['Remada baixa na máquina','Máquina','Costas médias'],['Remada com halteres e peito apoiado','Halteres e banco','Sem exigir tanto da lombar'],['Remada na barra T com apoio','Barra T','Estabilidade']],
 'remada serrote com halter':[['Remada unilateral na máquina','Máquina','Tronco apoiado'],['Remada unilateral na polia','Polia','Tensão contínua'],['Remada com halteres no banco inclinado','Halteres','Ambos os braços']],
 'pulldown com bracos estendidos na polia':[['Pullover na máquina','Máquina','Dorsal'],['Pullover com halter','Halter','Ângulo diferente'],['Pulldown unilateral com braço estendido','Polia','Unilateral']],
 'rosca inclinada com halteres':[['Rosca alternada com halteres','Halteres','Livre'],['Rosca na polia com braços atrás do corpo','Polia','Bíceps alongado'],['Rosca inclinada unilateral com halter','Halter','Unilateral']],
 'rosca scott na maquina':[['Rosca Scott com barra W','Barra W e banco','Estabilidade'],['Rosca Scott unilateral com halter','Halter e banco','Unilateral'],['Rosca na polia baixa com apoio','Polia','Apoio para o braço']],
 'rosca martelo com halteres':[['Rosca martelo na polia com corda','Polia','Braquial'],['Rosca martelo alternada','Halteres','Um lado'],['Rosca martelo cruzada','Halteres','Pegada neutra']],
 'rosca concentrada com halter':[['Rosca Scott unilateral','Halter','Braço apoiado'],['Rosca unilateral na polia baixa','Polia','Tensão contínua'],['Rosca alternada sentado','Halteres','Estabilidade']],
 'crunch abdominal na polia':[['Abdominal na máquina','Máquina','Flexão de tronco'],['Crunch no solo com carga','Anilha','Controlado'],['Crunch com elástico','Faixa elástica','Alternativa']],
 'pallof press na polia':[['Pallof press com faixa elástica','Elástico','Antirrotação'],['Prancha lateral','Peso corporal','Core lateral'],['Pallof press unilateral ajoelhado','Polia','Outra posição']]
};
const ALTERNATIVAS_LEGADO={
 'supino reto na maquina ou halteres':[['Supino reto com halteres','Halteres','Peso livre'],['Supino reto na máquina','Máquina','Trajetória estável'],['Supino reto com barra','Barra e anilhas','Carga progressiva'],['Supino reto no Smith','Smith','Trajetória guiada']],
 'supino reto':[['Supino reto com halteres','Halteres','Livre'],['Supino reto na máquina','Máquina','Estável'],['Supino reto no Smith','Smith','Guiado']],
 'supino inclinado na maquina':[['Supino inclinado com halteres','Halteres','Livre'],['Supino inclinado com barra','Barra','Carga progressiva'],['Supino inclinado no Smith','Smith','Guiado']],
 'supino inclinado':[['Supino inclinado com halteres','Halteres','Livre'],['Supino inclinado na máquina convergente','Máquina','Estável'],['Supino inclinado no Smith','Smith','Guiado']],
 'voador na maquina':[['Crossover na polia média','Polia','Peito'],['Crucifixo reto com halteres','Halteres','Amplitude controlada'],['Crossover na polia alta','Polia','Novo ângulo']],
 'paralelas':[['Paralelas assistidas','Máquina assistida','Mesma mecânica'],['Supino declinado com halteres','Halteres','Ênfase peitoral inferior'],['Flexão de braços com carga','Peso corporal','Alternativa livre']],
 'desenvolvimento na maquina':[['Desenvolvimento com halteres sentado','Halteres','Livre'],['Desenvolvimento no Smith','Smith','Guiado'],['Desenvolvimento com barra sentado','Barra','Carga']],
 'elevacao lateral':[['Elevação lateral com halteres','Halteres','Livre'],['Elevação lateral unilateral na polia','Polia','Tensão contínua'],['Elevação lateral na máquina','Máquina','Estável']],
 'elevacao frontal na polia':[['Elevação frontal com halteres','Halteres','Um ou dois braços'],['Elevação frontal com barra','Barra','Controle'],['Elevação frontal com anilha','Anilha','Pegada próxima']],
 'triceps frances na polia':[['Tríceps francês com halter','Halter','Livre'],['Tríceps francês com barra W','Barra W','Acima da cabeça'],['Extensão acima da cabeça unilateral na polia','Polia','Unilateral']],
 'triceps testa na polia':[['Tríceps testa com barra W','Barra W','Banco'],['Tríceps testa com halteres','Halteres','Banco'],['Tríceps testa na polia com corda','Polia e corda','Extensão do cotovelo']],
 'triceps coice unilateral':[['Tríceps coice na polia','Polia baixa','Tensão contínua'],['Tríceps na polia com corda','Polia','Braços ao lado'],['Tríceps coice com halter','Halter','Livre']],
 'puxada frontal na polia':[['Puxada articulada na máquina','Máquina','Dorsal'],['Barra fixa assistida','Máquina assistida','Vertical'],['Puxada frontal unilateral','Polia','Unilateral']],
 'remada baixa na maquina':[['Remada baixa na polia','Polia','Horizontal'],['Remada com halteres apoiado no banco','Halteres','Peito apoiado'],['Remada com barra T apoiada','Barra T','Costas']],
 'rosca direta na polia':[['Rosca direta com barra W','Barra W','Livre'],['Rosca direta com halteres','Halteres','Livre'],['Rosca Scott na máquina','Máquina','Estável']],
 'rosca martelo':[['Rosca martelo com halteres','Halteres','Livre'],['Rosca martelo na polia com corda','Polia','Tensão contínua'],['Rosca martelo unilateral','Halter','Por braço']],
 'abdominal na maquina ou crunch':[['Crunch abdominal na polia','Polia','Flexão do tronco'],['Crunch no solo com anilha','Anilha','Controle'],['Crunch abdominal na máquina','Máquina','Estável']],
 'prancha':[['Prancha com apoio nos antebraços','Peso corporal','Isométrico'],['Prancha com anilha','Anilha','Mais carga'],['Prancha com toques nos ombros','Peso corporal','Antirrotação']],
 'mesa ou cadeira flexora':[['Cadeira flexora sentada','Máquina','Posterior'],['Mesa flexora deitada','Máquina','Posterior'],['Flexora unilateral em pé','Máquina','Unilateral']],
 'panturrilha sentado ou em pe':[['Panturrilha sentado','Máquina','Sóleo'],['Panturrilha em pé no Smith','Smith','Gastrocnêmio'],['Panturrilha no leg press','Leg press','Gastrocnêmio']],
 'terra romeno com halteres (tecnica leve)':[['Terra romeno com barra','Barra','Controle'],['Terra romeno no Smith','Smith','Guiado'],['Stiff com halteres','Halteres','Controle']],
 'elevacao pelvica na maquina':[['Elevação pélvica no Smith','Smith','Glúteo máximo'],['Elevação pélvica com barra','Barra','Glúteo máximo'],['Ponte de glúteos com halter','Halter','Livre']],
 'abducao de quadril na maquina':[['Abdução em pé na polia','Polia','Glúteo médio'],['Caminhada lateral com miniband','Elástico','Glúteo médio'],['Abdução deitada','Peso corporal','Livre']]
};
function opcoesExercicio(e){
 const original={nome:e.nome,equip:'Exercício principal',dica:'Escolha habitual'};
 return [original,...(ALTERNATIVAS_TREINO[normalizarTexto(e.nome)]||ALTERNATIVAS_LEGADO[normalizarTexto(e.nome)]||[]).map(a=>({nome:a[0],equip:a[1],dica:a[2]})),...(Array.isArray(e.alternativasPersonalizadas)?e.alternativasPersonalizadas:[])];
}
function indiceOpcao(e,opcoes){return Math.max(0,Math.min(opcoes.length-1,Number(e.opcaoAtiva)||0))}
// A ordem é uma preferência visual: o índice interno de cada opção NÃO muda.
function ordemAbasExercicio(e,opcoes){
 const ativa=indiceOpcao(e,opcoes);
 const visiveis=[...new Set([0,...(Array.isArray(e.abasVisiveis)?e.abasVisiveis:[]),ativa])].filter(i=>Number.isInteger(i)&&i>=0&&i<opcoes.length);
 const ordem=(Array.isArray(e.ordemAbas)?e.ordemAbas:[]).filter(i=>visiveis.includes(i));
 return [...new Set([...ordem,...visiveis])];
}
// Executado apenas quando uma nova sessão começa, nunca ao trocar de aba durante um treino.
// A lista persistida contém índices originais, e por isso funciona também antes das constantes de alternativas serem inicializadas.
function selecionarPrincipalNovaSessao(e){
 if(!Array.isArray(e.ordemAbas)||!e.ordemAbas.length)return false;
 const principal=e.ordemAbas[0],antiga=Number(e.opcaoAtiva)||0;
 if(!Number.isInteger(principal)||principal<0||principal===antiga||
    (principal!==0&&!(Array.isArray(e.abasVisiveis)&&e.abasVisiveis.includes(principal))))return false;
 e.registrosOpcoes={...(e.registrosOpcoes||{}),[String(antiga)]:{sets:JSON.parse(JSON.stringify(e.sets||[])),carga:e.carga??''}};
 const nova=e.registrosOpcoes[String(principal)];
 e.sets=nova?.sets?JSON.parse(JSON.stringify(nova.sets)):Array.from({length:e.series},()=>({kg:'',reps:'',ok:false}));
 e.carga=nova?.carga??'';
 e.opcaoAtiva=principal;
 e.ultimaOpcaoExecutada=principal===0?e.nome:(e.nomeAbaPrincipal||e.ultimaOpcaoExecutada||'');
 return true;
}
function idMidiaOpcao(tipo,id,indice){return indice?`${tipo}-alt-${id}-${indice}`:`${tipo}-${id}`}
// A mídia original continua no identificador legado. Vídeos extras usam chaves independentes.
function tokensVideosExtras(e,indice){
 const list=e?.videosExtras?.[String(indice)];
 return Array.isArray(list)?[...new Set(list.filter(t=>typeof t==='string' && /^[a-zA-Z0-9_-]{1,70}$/.test(t)))]:[];
}
function idVideoExtra(id,indice,token){return idMidiaOpcao('video',id,indice)+'-clip-'+token}
function referenciasVideosExtras(e){
 return Object.keys(e?.videosExtras||{}).flatMap(k=>{
  const indice=Number(k);
  if(!Number.isInteger(indice)||indice<0||indice>100)return [];
  return tokensVideosExtras(e,indice).map(token=>({indice,token}));
 });
}
function idVideoExtraBiblioteca(nome,ei,indice,token){
 return chaveMidiaGrupo(nome,'video',ei)+(indice?'-alt-'+indice:'')+'-clip-'+token;
}
function ativarAlternativa(e,indice,opcoes){
 const antiga=indiceOpcao(e,opcoes);
 if(indice===antiga)return true;
 if(e.sets?.some(s=>s.ok)&&!confirm('Você já concluiu séries nesta opção. Trocar de equipamento guardará os registros dela separadamente. Continuar?'))return false;
 e.registrosOpcoes ||= {};
 e.registrosOpcoes[antiga]={sets:JSON.parse(JSON.stringify(e.sets||[])),carga:e.carga??''};
 const nova=e.registrosOpcoes[indice];
 e.sets=nova?.sets?JSON.parse(JSON.stringify(nova.sets)):Array.from({length:e.series},()=>({kg:'',reps:'',ok:false}));
 e.carga=nova?.carga??'';e.opcaoAtiva=indice;
 e.ultimaOpcaoExecutada=opcoes[indice].nome;
 salvar();return true;
}

const urlsMidiasVisiveis=new Set();
function criarUrlMidia(blob){
 const u=URL.createObjectURL(blob);urlsMidiasVisiveis.add(u);return u;
}
function revogarUrlMidia(u){
 if(!u)return;urlsMidiasVisiveis.delete(u);URL.revokeObjectURL(u);
}
function liberarUrlsMidias(){
 for(const u of urlsMidiasVisiveis)URL.revokeObjectURL(u);
 urlsMidiasVisiveis.clear();
}
function imagemAnatomicaPadrao(nome){
 const n=normalizarTexto(nome);
 return /crucifixo/.test(n)&&/inclinad[oa]/.test(n)&&/maquina/.test(n)&&!/(inverso|invertido)/.test(n)?'./images/crucifixo-inclinado-na-maquina-v2.webp':null;
}
function renderEx(e,di,gi,ei){
 const id=di+'-'+gi+'-'+ei;
 const opcoes=opcoesExercicio(e),ativa=indiceOpcao(e,opcoes);
 const tempoDescanso=descansoDaOpcao(e,opcoes[ativa].nome,dados[di].grupos[gi].nome,ativa);
 while(e.sets.length<e.series)e.sets.push({kg:'',reps:'',ok:false});
 e.sets=e.sets.slice(0,e.series);
 const d=document.createElement('details');d.className='exercise';d.dataset.treinoExercicio=ei;
 const finalizadas=e.sets.filter(s=>s.ok).length;
 d.innerHTML=`
  <summary class="ex-summary"><span class="ex-title">${esc(opcoes[ativa].nome)}<span class="ex-caption">${esc(e.series)} séries · ${esc(e.reps)} repetições</span></span><span class="ex-indicator">${finalizadas}/${e.series}</span><span class="caret">⌄</span></summary>
  <div class="ex-inner">
  <div class="abas-win" aria-label="Abas de exercícios equivalentes">
    <div class="abas-win-scroll" role="tablist">
      ${ordemAbasExercicio(e,opcoes).map((i,pos)=>`<button type="button" class="aba-win ${i===ativa?'ativa':''}" data-alternativa="${i}" role="tab" aria-selected="${i===ativa}" title="${esc((pos===0?'Principal: ':'')+opcoes[i].nome)}">${pos===0&&Array.isArray(e.ordemAbas)&&e.ordemAbas.length?'★ ':''}${esc(opcoes[i].nome)}</button>`).join('')}
      <button type="button" class="aba-win-add" aria-label="Adicionar aba de exercício equivalente" title="Nova alternativa">+</button>
    </div>
    <form class="aba-win-form" hidden>
      <strong>Nova aba de exercício equivalente</strong>
      <label>Alternativa sugerida
        <select class="aba-win-presets">
          <option value="">Criar minha própria alternativa</option>
          ${opcoes.map((o,i)=>({o,i})).filter(x=>x.i>0&&!(e.abasVisiveis||[]).includes(x.i)).map(x=>`<option value="${x.i}">${esc(x.o.nome)} · ${esc(x.o.equip)}</option>`).join('')}
        </select>
      </label>
      <label>Nome do exercício<input class="aba-win-nome" maxlength="100" placeholder="Ex.: crucifixo inverso na polia"></label>
      <label>Equipamento<input class="aba-win-equip" maxlength="70" placeholder="Halteres, polia, máquina, barra..."></label>
      <div class="aba-win-actions"><button type="submit">Salvar nova aba</button><button type="button" class="aba-win-cancel">Cancelar</button></div>
      <small>Esta aba ficará disponível nos próximos treinos, no backup e no Drive.</small>
    </form>
  </div>
  <div class="anatomiaarea">
   <div class="anatomiaplaceholder" title="Selecionar imagem"><span class="icone">🖼</span><span>+ Adicionar imagem anatômica</span></div>
   <img class="anatomiapreview" alt="Infografia anatômica deste exercício" title="Toque para ampliar ou gerenciar">
   <div class="anatomiabotoes"><label class="file">+ Adicionar imagem<input class="anatomiafile" type="file" accept="image/png,image/jpeg,image/webp,image/avif" hidden></label></div>
   <div class="anatomiaaviso" aria-live="polite"></div>
  </div>
  <div class="exec-midias" hidden aria-label="Mídias deste exercício">
   <section class="exec-midia exec-foto" hidden><div class="exec-midia-title">📷 Foto do aparelho</div><img class="fotopreview" alt="Foto do aparelho deste exercício" title="Toque para ampliar ou gerenciar a foto"></section>
   <section class="exec-midia exec-video" hidden><div class="exec-midia-title">▶ Vídeo de execução</div><div class="videohost"></div></section>
  </div>
  <div class="series-title"><b>Minhas séries</b><span>Toque em S1 para concluir</span></div>
  <div class="series-head"><span>Série</span><span>Carga (kg)</span><span>Reps</span><span title="Repetições em reserva">RIR</span></div>
  ${e.sets.map((s,i)=>`<div class="series" data-s="${i}"><button type="button" class="${s.ok?'done':'alt'} concluir" aria-pressed="${s.ok}" aria-label="${s.ok?'Desmarcar':'Concluir'} série ${i+1}">${s.ok?'✓ S'+(i+1):'S'+(i+1)}</button><input class="kg" type="number" step="0.5" placeholder="kg" aria-label="Carga da série ${i+1} em kg" value="${esc(s.kg)}"><input class="rp" type="number" placeholder="reps" aria-label="Repetições da série ${i+1}" value="${esc(s.reps)}"><select class="mt3-rir" aria-label="RIR da série ${i+1}" title="Repetições em reserva"><option value="" ${s.rir==null||s.rir===''?'selected':''}></option>${[0,1,2,3,4,5].map(n=>`<option value="${n}" ${s.rir!==null&&s.rir!==''&&Number(s.rir)===n?'selected':''}>${n===5?'5+':n}</option>`).join('')}</select></div>`).join('')}
  <details class="adaptacao-exercicio">
   <summary>Adaptar exercício · <span class="adapt-prioridade">${esc(rotuloPrioridade(e))}</span></summary>
   <div class="adapt-body">
    <label>Prioridade<select class="adapt-prioridade-select">${[['livre','Sem prioridade'],['essencial','Essencial'],['complementar','Complementar'],['opcional','Opcional']].map(([v,n])=>`<option value="${v}" ${prioridadeExercicio(e)===v?'selected':''}>${n}</option>`).join('')}</select></label>
    <label>Motivo (opcional)<select class="adapt-motivo"><option value="Sem motivo informado"></option><option>Dor ou desconforto</option><option>Falta de tempo</option><option>Aparelho ocupado</option><option>Fadiga / recuperação</option><option>Outra escolha</option></select></label>
    <div class="adapt-lista"></div>
    <div class="adapt-actions"><button type="button" class="adapt-pular alt">Pular restantes</button><button type="button" class="adapt-repor alt">Desfazer puladas</button></div>
    <small class="adapt-resumo" aria-live="polite"></small>
   </div>
  </details>
  <div class="timerbox" data-timer="${id}" data-desc="${tempoDescanso.series}" data-troca="${tempoDescanso.troca}">
   <div class="timearea"><div class="small modo-descanso-label">Entre séries</div><div class="clock">${T.id===id?fmt(T.rest):fmt(tempoDescanso.series)}</div></div>
   <button class="start">▶ Iniciar</button><button class="reset" title="Zerar descanso" aria-label="Zerar descanso">↺</button>
  </div>
  <div class="desc-opcoes" aria-label="Tipo de descanso">
   <button type="button" class="desc-modo ativo" data-modo="series">Séries · ${fmt(tempoDescanso.series)}</button>
   <button type="button" class="desc-modo" data-modo="troca">Próx. exercício · ${fmt(tempoDescanso.troca)}</button>
  </div>
  <details class="exercise-extras"><summary>⚙ Editar exercício e mídias</summary><div class="extras-body">
   <details class="aba-win-order" ${ordemAbasExercicio(e,opcoes).length<2?'hidden':''}>
     <summary>↔ Organizar abas e definir principal</summary>
     <div class="aba-win-order-list"></div>
   </details>
   <label><div class="small">Nome do exercício original</div><input class="nome" value="${esc(e.nome)}"></label>
   <div class="grid">
    <label><div class="small">Séries</div><input class="seriesn" type="number" min="1" value="${e.series}"></label>
    <label><div class="small">Reps alvo</div><input class="repsalvo" value="${esc(e.reps)}"></label>
    <label><div class="small">Carga padrão kg</div><input class="carga" type="number" step="0.5" value="${esc(e.carga)}"></label>
    <label><div class="small">Entre séries (seg)</div><input class="desc" type="number" min="0" max="600" value="${tempoDescanso.series}"></label>
    <label><div class="small">Antes do próximo exercício (seg)</div><input class="desc-troca" type="number" min="0" max="600" value="${tempoDescanso.troca}"></label>
   </div>
   ${htmlFocoExercicio(e,dados[di].grupos[gi].nome)}
   <label><div class="small">Observações</div><textarea class="obs" rows="2">${esc(e.obs)}</textarea></label>
   <div class="fotoarea"><div class="fototitulo">Foto do aparelho (opcional)</div><div class="fotobotoes"><label class="file">+ Foto<input class="fotofile" type="file" accept="image/*" hidden></label><label class="file alt">📷 Câmera<input class="fotocamera" type="file" accept="image/*" capture="environment" hidden></label></div><div class="fotoaviso"></div></div>
   <div class="midiasecao"><div class="videoadd"><label class="file alt">+ Adicionar vídeo<input class="video" type="file" accept="video/*" multiple hidden></label><input class="videotroca" type="file" accept="video/*" hidden></div><div class="videoaviso video-status" role="status" aria-live="polite"></div></div>
   <button type="button" class="removeitem removeex">Excluir exercício</button>
  </div></details>
 </div>`;
 d.open=!!e.aberto;
 d.addEventListener('toggle',()=>{
  if(!d.isConnected)return;
  if(!d.open)d.querySelectorAll('video').forEach(v=>v.pause());
  if(e.aberto!==d.open){e.aberto=d.open;try{salvar()}catch(err){console.warn('Posição do exercício não guardada',err)}}
 });
 const q=s=>d.querySelector(s);
 const midiasContainer=q('.exec-midias');
 function atualizarVisibilidadeMidias(){midiasContainer.hidden=q('.exec-foto').hidden && q('.exec-video').hidden;}
 // Abas persistentes com escolha explícita de equipamento.
 {
  const painel=q('.abas-win'),form=painel.querySelector('.aba-win-form');
  const sugestao=painel.querySelector('.aba-win-presets'),nome=painel.querySelector('.aba-win-nome'),equip=painel.querySelector('.aba-win-equip');
  painel.querySelectorAll('.aba-win').forEach(bot=>bot.onclick=()=>{
   const indice=Number(bot.dataset.alternativa);
   if(indice!==ativa && ativarAlternativa(e,indice,opcoes)){e.aberto=true;render();}
  });
  const organizador=q('.aba-win-order'),lista=q('.aba-win-order-list');
  function desenharOrdemAbas(){
   const ordem=ordemAbasExercicio(e,opcoes);
   lista.replaceChildren();
   for(const [pos,i] of ordem.entries()){
    const linha=document.createElement('div');linha.className='aba-order-row';
    const rotulo=document.createElement('span');
    rotulo.textContent=opcoes[i].nome;
    if(pos===0){const principal=document.createElement('small');principal.textContent='Principal';rotulo.appendChild(principal)}
    const acoes=document.createElement('div');acoes.className='aba-order-actions';
    function acao(texto,titulo,disabled,nova){
     const bot=document.createElement('button');bot.type='button';bot.textContent=texto;bot.title=titulo;
     bot.setAttribute('aria-label',titulo+' — '+opcoes[i].nome);bot.disabled=disabled;
     bot.onclick=()=>gravarOrdem(nova);acoes.appendChild(bot);
    }
    const subir=ordem.slice(),descer=ordem.slice();
    if(pos>0)[subir[pos-1],subir[pos]]=[subir[pos],subir[pos-1]];
    if(pos<ordem.length-1)[descer[pos+1],descer[pos]]=[descer[pos],descer[pos+1]];
    acao('↑','Mover para a esquerda',pos===0,subir);
    acao('↓','Mover para a direita',pos===ordem.length-1,descer);
    acao('★','Definir como principal',pos===0,[i,...ordem.filter(x=>x!==i)]);
    linha.append(rotulo,acoes);lista.appendChild(linha);
   }
  }
  function gravarOrdem(nova){
   const anterior={ordemAbas:e.ordemAbas,nomeAbaPrincipal:e.nomeAbaPrincipal,abasVisiveis:e.abasVisiveis};
   const anteriorDisco=localStorage.getItem(KEY);
   // A lista guarda índices existentes, sem trocar registros, alternativas ou blobs de mídia.
   e.ordemAbas=nova.slice();e.nomeAbaPrincipal=opcoes[nova[0]].nome;
   e.abasVisiveis=[...new Set([...(Array.isArray(e.abasVisiveis)?e.abasVisiveis:[]),...nova.filter(i=>i!==0)])];
   try{salvar()}catch(err){
    for(const [k,v] of Object.entries(anterior)){if(v===undefined)delete e[k];else e[k]=v}
    try{if(anteriorDisco!==null)localStorage.setItem(KEY,anteriorDisco)}catch(e){console.error('Não foi possível repor a ordem anterior',e)}
    alert('Não foi possível salvar a ordem das abas: '+err.message);return;
   }
   const barra=painel.querySelector('.abas-win-scroll'),add=painel.querySelector('.aba-win-add');
   for(const [pos,i] of nova.entries()){
    const tab=barra.querySelector('[data-alternativa="'+i+'"]');
    if(tab){
     tab.textContent=(pos===0?'★ ':'')+opcoes[i].nome;
     tab.title=(pos===0?'Principal: ':'')+opcoes[i].nome;
     barra.insertBefore(tab,add);
    }
   }
   barra.scrollLeft=0;
   desenharOrdemAbas();
  }
  if(!organizador.hidden)desenharOrdemAbas();
  painel.querySelector('.aba-win-add').onclick=()=>{form.hidden=false;form.scrollIntoView({behavior:'smooth',block:'nearest'})};
  painel.querySelector('.aba-win-cancel').onclick=()=>{form.hidden=true;form.reset()};
  sugestao.onchange=()=>{const i=sugestao.value===''?-1:Number(sugestao.value);nome.value=i>=0?opcoes[i].nome:'';equip.value=i>=0?opcoes[i].equip:'';};
  form.onsubmit=ev=>{
   ev.preventDefault();
   let i=sugestao.value===''?-1:Number(sugestao.value);
   const n=nome.value.trim(),eq=equip.value.trim();
   if(i<0){
    if(!n){nome.focus();return;}
    if(opcoes.some(o=>normalizarTexto(o.nome)===normalizarTexto(n))){alert('Esta alternativa já existe. Selecione-a nas sugestões.');return;}
    e.alternativasPersonalizadas ||= [];
    e.alternativasPersonalizadas.push({nome:n,equip:eq||'Equipamento livre',dica:'Alternativa cadastrada por você'});
    i=opcoes.length;
    opcoes.push({nome:n,equip:eq||'Equipamento livre',dica:'Alternativa cadastrada por você'});
   }
   if(!Number.isInteger(i)||i<1||i>=opcoes.length)return;
   e.abasVisiveis=Array.isArray(e.abasVisiveis)?e.abasVisiveis:[];
   if(!e.abasVisiveis.includes(i))e.abasVisiveis.push(i);
   salvar();
   if(ativarAlternativa(e,i,opcoes)){e.aberto=true;render();}
   else {render();}
  };
 }
 q('.anatomiaplaceholder').setAttribute('role','button');
 q('.anatomiaplaceholder').tabIndex=0;
 q('.anatomiaplaceholder').onclick=()=>q('.anatomiafile').click();
 q('.anatomiaplaceholder').onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();q('.anatomiafile').click()}};
 q('.removeex').onclick=()=>removerExercicio(di,gi,ei);
 q('.nome').onchange=x=>{e.nome=x.target.value;salvar();render()};
 q('.seriesn').onchange=x=>{e.series=Math.max(1,+x.target.value||1);salvar();render()};
 q('.repsalvo').oninput=x=>{e.reps=x.target.value;salvar()};
 q('.carga').oninput=x=>{e.carga=x.target.value;salvar()};
 function modificarDescanso(tipo,valor){
  const tempo=Math.max(0,Math.min(600,Number(valor)||0));
  if(ativa===0){if(tipo==='series')e.desc=tempo;else e.descTroca=tempo}
  else{e.descansosOpcoes ||= {};const atual=descansoDaOpcao(e,opcoes[ativa].nome,dados[di].grupos[gi].nome,ativa);
   e.descansosOpcoes[String(ativa)]={series:tipo==='series'?tempo:atual.series,troca:tipo==='troca'?tempo:atual.troca};
  }
  const novos=descansoDaOpcao(e,opcoes[ativa].nome,dados[di].grupos[gi].nome,ativa);
  q('.timerbox').dataset.desc=novos.series;q('.timerbox').dataset.troca=novos.troca;
  q('[data-modo="series"]').textContent='Séries · '+fmt(novos.series);
  q('[data-modo="troca"]').textContent='Próx. exercício · '+fmt(novos.troca);
  if(T.id===id&&!T.rodando){T.rest=novos[T.tipo==='troca'?'troca':'series']}
  salvar();renderRelogios();
 }
 q('.desc').oninput=x=>modificarDescanso('series',x.target.value);
 q('.desc-troca').oninput=x=>modificarDescanso('troca',x.target.value);
 q('.desc-opcoes').querySelectorAll('.desc-modo').forEach(b=>b.onclick=()=>{
  const tipo=b.dataset.modo;
  const x=q('.timerbox');selecionarDescanso(id,tipo,+(tipo==='troca'?x.dataset.troca:x.dataset.desc));
 });
 q('.obs').oninput=x=>{e.obs=x.target.value;salvar()};
 d.querySelectorAll('.series').forEach(r=>{
  const i=+r.dataset.s,s=e.sets[i],botao=r.querySelector('.concluir');
  r.querySelector('.kg').oninput=x=>{s.kg=x.target.value;salvar()};
  r.querySelector('.rp').oninput=x=>{s.reps=x.target.value;salvar()};
  r.querySelector('.mt3-rir').onchange=x=>{s.rir=x.target.value===''?null:Number(x.target.value);salvar()};
  botao.onclick=()=>{
   const anterior=!!s.ok,anteriorNoDisco=localStorage.getItem(KEY),adaptAntes=e.adaptacaoSessao;
   const antes=resumoAdaptativoExercicio(e).pendentes;
   // Abrir a ficha é só consultar. Uma série nova numa ficha ativa confirma a troca.
   // Desmarcar uma série (inclusive numa ficha alternativa) não muda a vez.
   const troca=!anterior&&di!==posicaoAtual()&&!dados[di].pausada;
   const cicloAntes=troca?localStorage.getItem(CICLO_KEY):null;
   s.ok=!anterior;
   if(s.ok&&Object.prototype.hasOwnProperty.call(puladasDaSessao(e),String(i))){
    const novas={...puladasDaSessao(e)};delete novas[String(i)];
    e.adaptacaoSessao={data:dataLocal(),puladas:novas};
   }
   try{
    if(troca)localStorage.setItem(CICLO_KEY,String(di));
    salvar();
   }catch(err){
    if(troca)try{
     if(cicloAntes===null)localStorage.removeItem(CICLO_KEY);else localStorage.setItem(CICLO_KEY,cicloAntes);
    }catch(rollbackErr){console.error('Falha ao recuperar a posição do ciclo',rollbackErr)}
    s.ok=anterior;
    if(adaptAntes===undefined)delete e.adaptacaoSessao;else e.adaptacaoSessao=adaptAntes;
    try{if(anteriorNoDisco!==null)localStorage.setItem(KEY,anteriorNoDisco)}
    catch(e){console.error('Falha no rollback da série',e)}
    alert('Não foi possível registrar esta série. O valor anterior foi recuperado quando possível: '+err.message);
    return;
   }
   // Apenas indicadores são atualizados: vídeos, imagens e rolagem ficam intactos.
   botao.classList.toggle('done',!!s.ok);
   botao.classList.toggle('alt',!s.ok);
   botao.textContent=s.ok?'✓ S'+(i+1):'S'+(i+1);
   botao.setAttribute('aria-pressed',String(!!s.ok));
   botao.setAttribute('aria-label',(s.ok?'Desmarcar':'Concluir')+' série '+(i+1));
   if(troca)atualizarPainelCiclo();
   atualizarAdaptacao();
   if(s.ok&&antes>0&&!resumoAdaptativoExercicio(e).pendentes)avancarAposExercicio(di,gi,ei,d);
  };
 });
 // Ações de sessão: não alteram carga, repetições, número planejado nem mídias.
 function gravarAdaptacao(novas){
  const antes=e.adaptacaoSessao,noDisco=localStorage.getItem(KEY);
  e.adaptacaoSessao={data:dataLocal(),puladas:novas};
  try{salvar()}catch(err){
   if(antes===undefined)delete e.adaptacaoSessao;else e.adaptacaoSessao=antes;
   try{if(noDisco!==null)localStorage.setItem(KEY,noDisco)}catch(e){console.error(e)}
   alert('Não foi possível registrar a adaptação: '+err.message);return;
  }
  atualizarAdaptacao();
 }
 function atualizarAdaptacao(atualizarFicha=true){
  const r=resumoAdaptativoExercicio(e),puladas=new Map(r.puladas.map(x=>[x.numero-1,x.motivo]));
  const feitas=new Set(r.indicesFeitos);
  const count=q('.ex-indicator');count.textContent=r.realizadas+'/'+r.previstas+(r.puladas.length?' · '+r.puladas.length+' pul.':'');
  if(atualizarFicha){
   document.getElementById('statusSequenciaTreino').hidden=true;
   atualizarProgressoTreino();
  }
  q('.adapt-prioridade').textContent=rotuloPrioridade(e);
  const lista=q('.adapt-lista');lista.replaceChildren();
  for(let i=0;i<r.previstas;i++){
   const row=document.createElement('div');row.className='adapt-row';
   const label=document.createElement('span');label.textContent='S'+(i+1)+(feitas.has(i)?' · Realizada':puladas.has(i)?' · '+puladas.get(i):'');row.appendChild(label);
   const bot=document.createElement('button');bot.type='button';bot.className='alt';
   bot.textContent=feitas.has(i)?'✓':puladas.has(i)?'Desfazer':'Pular';
   bot.disabled=feitas.has(i);bot.onclick=()=>{
    const next={...puladasDaSessao(e)};
    if(puladas.has(i))delete next[String(i)];else next[String(i)]=q('.adapt-motivo').value;
    gravarAdaptacao(next);
   };
   row.appendChild(bot);lista.appendChild(row);
  }
  q('.adapt-pular').disabled=r.pendentes===0;q('.adapt-repor').disabled=!r.puladas.length;
  q('.adapt-resumo').textContent=r.realizadas+' realizadas · '+r.puladas.length+' puladas · '+r.pendentes+' pendentes';
  d.querySelectorAll('.series').forEach(row=>{
   const i=Number(row.dataset.s),p=puladas.has(i);
   row.classList.toggle('serie-pulada',p);
   const b=row.querySelector('.concluir'),set=e.sets[i];
   if(!set.ok){b.textContent=p?'– S'+(i+1):'S'+(i+1);b.title=p?'Série pulada. Toque se decidir executá-la.':''}
  });
 }
 q('.adapt-prioridade-select').onchange=ev=>{
  const antes=e.prioridadeTreino;e.prioridadeTreino=ev.target.value;
  try{salvar()}catch(err){if(antes===undefined)delete e.prioridadeTreino;else e.prioridadeTreino=antes;ev.target.value=prioridadeExercicio(e);alert(err.message);return}
  atualizarAdaptacao();
 };
 q('.adapt-pular').onclick=()=>{
  const r=resumoAdaptativoExercicio(e),next={...puladasDaSessao(e)};
  const feitas=new Set(r.indicesFeitos);
  for(let i=0;i<r.previstas;i++)if(!feitas.has(i)&&!Object.prototype.hasOwnProperty.call(next,String(i)))next[String(i)]=q('.adapt-motivo').value;
  gravarAdaptacao(next);
 };
 q('.adapt-repor').onclick=()=>gravarAdaptacao({});
 atualizarAdaptacao(false);
 q('.start').onclick=()=>{const x=q('.timerbox'),tipo=T.id===id&&T.tipo==='troca'?'troca':'series';const seg=+(tipo==='troca'?x.dataset.troca:x.dataset.desc)||0;if(T.id!==id||T.rest<=0)iniciar(id,seg,tipo);else pausa()};q('.reset').onclick=()=>{if(T.id===id)zerar();else renderRelogios()};
 const anatomiaId=idMidiaOpcao('anatomia',id,ativa);
 const anatPreview=q('.anatomiapreview'),anatPlaceholder=q('.anatomiaplaceholder'),anatBot=q('.anatomiabotoes'),anatAviso=q('.anatomiaaviso');
 const anatomiaPadrao=imagemAnatomicaPadrao(opcoes[ativa].nome);
 anatPreview.alt='Infográfico anatômico: '+opcoes[ativa].nome;
 let anatUrl=null,anatomiaPersonalizada=false;
 function atualizarAnatomia(blob){
  if(anatUrl&&anatomiaPersonalizada)revogarUrlMidia(anatUrl);
  anatomiaPersonalizada=!!blob;
  anatUrl=blob?criarUrlMidia(blob):anatomiaPadrao;
  if(anatUrl){anatPreview.src=anatUrl;anatPreview.style.display='block';anatPlaceholder.style.display='none';anatBot.classList.add('midiaoculto')}
  else{anatPreview.removeAttribute('src');anatPreview.style.display='none';anatPlaceholder.style.display='flex';anatBot.classList.remove('midiaoculto')}
 }
 const acoesAnatomia={
  ampliar:()=>{if(anatUrl)abrirFoto(anatUrl)},
  trocar:()=>q('.anatomiafile').click(),
  remover:async()=>{if(!anatomiaPersonalizada||!confirm('Remover esta imagem anatômica personalizada? A carga, o histórico e as outras fotos serão preservados.'))return;try{await excluirFoto(anatomiaId);atualizarAnatomia(null);anatAviso.textContent=anatomiaPadrao?'Imagem padrão exibida.':'Imagem removida.'}catch(err){anatAviso.textContent='Falha ao remover: '+err.message}}
 };
 anatPreview.onclick=()=>{if(anatUrl)abrirMenuMidia('anatomia',anatomiaPersonalizada?acoesAnatomia:{ampliar:acoesAnatomia.ampliar,trocar:acoesAnatomia.trocar})};
 obterFoto(anatomiaId).then(blob=>{if(d.isConnected)atualizarAnatomia(blob)}).catch(()=>{if(d.isConnected){atualizarAnatomia(null);anatAviso.textContent='Não foi possível ler a imagem personalizada.'}});
 q('.anatomiafile').onchange=async ev=>{
  const file=ev.target.files?.[0];if(!file)return;
  anatAviso.textContent='Salvando imagem...';
  try{const blob=validarImagemAnatomica(file);const guardado=await guardarFoto(anatomiaId,blob);if(d.isConnected)atualizarAnatomia(guardado);anatAviso.textContent=midiaSomenteLocal?'✓ Imagem salva. Lembre-se do backup.':'✓ Imagem salva.'}
  catch(err){anatAviso.textContent='Não foi possível salvar: '+err.message}
  ev.target.value='';
 };
 const fotoId=idMidiaOpcao('foto',id,ativa), videoId=idMidiaOpcao('video',id,ativa), preview=q('.fotopreview'), aviso=q('.fotoaviso');
 const fotobotoes=q('.fotobotoes'),fotoPanel=q('.exec-foto');let previewUrl=null;
 function atualizarPreview(blob){
  if(previewUrl)revogarUrlMidia(previewUrl);
  previewUrl=blob?criarUrlMidia(blob):null;
  fotoPanel.hidden=!blob;atualizarVisibilidadeMidias();
  if(previewUrl){preview.src=previewUrl;preview.style.display='block'}
  else{preview.removeAttribute('src');preview.style.display='none'}
 }
 const acoesFoto={
  ampliar:()=>{if(previewUrl)abrirFoto(previewUrl)},
  trocar:()=>q('.fotofile').click(),
  remover:async()=>{if(!confirm('Remover a foto deste exercício?'))return;try{await excluirFoto(fotoId);atualizarPreview(null);aviso.textContent=''}catch(err){aviso.textContent='Não foi possível remover: '+err.message}}
 };
 preview.onclick=()=>{if(previewUrl)abrirMenuMidia('foto',acoesFoto)};
 obterFoto(fotoId).then(blob=>{if(d.isConnected&&blob)atualizarPreview(blob)}).catch(()=>{if(d.isConnected)aviso.textContent='Não foi possível carregar a foto salva.'});
 async function selecionarFoto(event){
  const file=event.target.files?.[0];if(!file)return;
  aviso.textContent='Salvando foto...';
  try{const blob=await reduzirFoto(file);await guardarFoto(fotoId,blob);if(d.isConnected)atualizarPreview(blob);aviso.textContent='✓ Foto salva automaticamente.'}
  catch(err){aviso.textContent='Não foi possível salvar: '+err.message}
  event.target.value='';
 }
 q('.fotofile').addEventListener('change',selecionarFoto);
 q('.fotocamera').addEventListener('change',selecionarFoto);
 const videoInput=q('.video'),videoTroca=q('.videotroca'),videohost=q('.videohost'),videoPanel=q('.exec-video'),videoAviso=q('.videoaviso');
 let videoUrl=null,listaVideos=[],indiceVideo=0,cargaVideos=0;
 function mostrarVideo(){
  const antigo=videohost.querySelector('video');if(antigo)antigo.pause();
  videohost.replaceChildren();
  if(videoUrl){revogarUrlMidia(videoUrl);videoUrl=null}
  videoPanel.hidden=listaVideos.length===0;
  atualizarVisibilidadeMidias();
  if(!listaVideos.length)return;
  indiceVideo=Math.max(0,Math.min(indiceVideo,listaVideos.length-1));
  const item=listaVideos[indiceVideo];
  videoUrl=criarUrlMidia(item.blob);
  const wrap=document.createElement('div');wrap.className='midiavisual video-carrossel';
  const v=document.createElement('video');v.controls=true;v.preload='metadata';v.playsInline=true;v.src=videoUrl;
  const op=document.createElement('button');op.className='midiaopcoes';op.textContent='⋯';op.type='button';op.title='Gerenciar este vídeo';op.setAttribute('aria-label','Opções do vídeo '+(indiceVideo+1));
  const menu=()=>abrirMenuMidia('video',{
   trocar:()=>videoTroca.click(),
   remover:async()=>{
    if(!confirm('Excluir apenas o vídeo '+(indiceVideo+1)+' de '+listaVideos.length+'?'))return;
    try{
     await excluirFoto(item.id);
     if(item.id!==videoId){
      e.videosExtras ||= {};
      e.videosExtras[String(ativa)]=tokensVideosExtras(e,ativa).filter(token=>idVideoExtra(id,ativa,token)!==item.id);
      salvar();
     }
     videoAviso.textContent='Vídeo removido. Outros vídeos mantidos.';
     await carregarVideos(null,Math.min(indiceVideo,listaVideos.length-2));
    }catch(err){videoAviso.textContent='Erro ao remover vídeo: '+err.message}
   }
  });
  op.onclick=menu;
  let pressTimer=null;
  v.addEventListener('touchstart',()=>{pressTimer=setTimeout(()=>{v.pause();menu();pressTimer=null},650)},{passive:true});
  for(const ev of ['touchend','touchcancel','touchmove'])v.addEventListener(ev,()=>{clearTimeout(pressTimer);pressTimer=null},{passive:true});
  v.addEventListener('contextmenu',ev=>{ev.preventDefault();menu()});
  wrap.appendChild(v);
  if(listaVideos.length>1){
   const contador=document.createElement('span');contador.className='video-contador';contador.textContent=(indiceVideo+1)+' / '+listaVideos.length+' vídeos';wrap.appendChild(contador);
   function criarSeta(direcao,classe,rotulo,proximo){
    const b=document.createElement('button');b.type='button';b.className='video-nav '+classe;b.textContent=direcao;b.setAttribute('aria-label',rotulo);
    b.onclick=()=>{indiceVideo=proximo;mostrarVideo()};
    wrap.appendChild(b);
   }
   if(indiceVideo>0)criarSeta('‹','anterior','Vídeo anterior',indiceVideo-1);
   if(indiceVideo<listaVideos.length-1)criarSeta('›','proximo','Próximo vídeo',indiceVideo+1);
  }
  wrap.appendChild(op);videohost.appendChild(wrap);
 }
 async function carregarVideos(preferido=null,posicao=0){
  const carga=++cargaVideos;
  const ids=[videoId,...tokensVideosExtras(e,ativa).map(token=>idVideoExtra(id,ativa,token))];
  const itens=await Promise.all(ids.map(async midiaId=>{
   try{return {id:midiaId,blob:await obterFoto(midiaId)}}catch(err){console.warn('Vídeo indisponível:',midiaId,err);return {id:midiaId,blob:null}}
  }));
  if(!d.isConnected||carga!==cargaVideos)return;
  listaVideos=itens.filter(x=>x.blob instanceof Blob);
  const encontrado=preferido?listaVideos.findIndex(x=>x.id===preferido):-1;
  indiceVideo=encontrado>=0?encontrado:Math.min(Math.max(0,posicao),Math.max(0,listaVideos.length-1));
  mostrarVideo();
 }
 async function adicionarVideos(ev){
  const arquivos=[...(ev.target.files||[])];if(!arquivos.length)return;
  ev.target.disabled=true;
  let ultimo=null,adicionados=0;
  for(const [i,file] of arquivos.entries()){
   videoAviso.textContent='Salvando vídeo '+(i+1)+' de '+arquivos.length+'...';
   try{
    if(!file.type.startsWith('video/'))throw new Error('Selecione arquivos de vídeo válidos.');
    // O primeiro vídeo usa a chave histórica; os demais nunca substituem o vídeo anterior.
    const baseExistente=await obterFoto(videoId);
    let destino=videoId,token=null;
    if(baseExistente || tokensVideosExtras(e,ativa).length){
     token=Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,11);
     destino=idVideoExtra(id,ativa,token);
    }
    await guardarFoto(destino,file);
    if(token){
     e.videosExtras ||= {};
     e.videosExtras[String(ativa)]=[...tokensVideosExtras(e,ativa),token];
     salvar();
    }
    ultimo=destino;adicionados++;
   }catch(err){videoAviso.textContent='Falha no vídeo '+(i+1)+': '+err.message;break}
  }
  if(adicionados){
   await carregarVideos(ultimo);
   videoAviso.textContent='✓ '+adicionados+' vídeo(s) salvo(s) automaticamente.';
  }
  ev.target.disabled=false;ev.target.value='';
 }
 videoInput.addEventListener('change',adicionarVideos);
 videoTroca.addEventListener('change',async ev=>{
  const file=ev.target.files?.[0],item=listaVideos[indiceVideo];if(!file||!item)return;
  videoAviso.textContent='Substituindo vídeo...';
  try{
   await guardarFoto(item.id,file);
   await carregarVideos(item.id);
   videoAviso.textContent='✓ Vídeo substituído e salvo.';
  }catch(err){videoAviso.textContent='Não foi possível substituir: '+err.message}
  ev.target.value='';
 });
 carregarVideos().catch(err=>{if(d.isConnected)videoAviso.textContent='Não foi possível carregar os vídeos: '+err.message});
 return d;
}

// As mídias pertencem exclusivamente aos exercícios; o salvamento do treino não replica os registros para outros dias.
// Mídias são armazenadas por posição (dia/grupo/exercício). Quando algo é
// excluído, deslocamos as mídias dos itens seguintes antes de mudar a lista.
// Isso impede que a foto do aparelho A apareça no exercício B.
async function deslocarMidias(di, inicioGrupo, indiceExcluido){
 const movimentos=[];
 const grupos=dados[di].grupos;
 // Preservar também fotos, vídeos e anatomias de cada alternativa (índices 1–4).
 const tiposAlternativos=['foto','video','anatomia'];
 if(indiceExcluido===null){
  for(let gi=inicioGrupo+1;gi<grupos.length;gi++)for(let ei=0;ei<grupos[gi].ex.length;ei++)for(const tipo of tiposAlternativos)for(let ai=1;ai<=4;ai++)movimentos.push({origem:`${tipo}-alt-${di}-${gi}-${ei}-${ai}`,destino:`${tipo}-alt-${di}-${gi-1}-${ei}-${ai}`});
 }else{
  for(let ei=indiceExcluido+1;ei<grupos[inicioGrupo].ex.length;ei++)for(const tipo of tiposAlternativos)for(let ai=1;ai<=4;ai++)movimentos.push({origem:`${tipo}-alt-${di}-${inicioGrupo}-${ei}-${ai}`,destino:`${tipo}-alt-${di}-${inicioGrupo}-${ei-1}-${ai}`});
 }
 if(indiceExcluido===null){
  for(let gi=inicioGrupo+1;gi<grupos.length;gi++)for(let ei=0;ei<grupos[gi].ex.length;ei++)for(const tipo of ['foto','video','anatomia'])movimentos.push({origem:`${tipo}-${di}-${gi}-${ei}`,destino:`${tipo}-${di}-${gi-1}-${ei}`});
 }else{
  for(let ei=indiceExcluido+1;ei<grupos[inicioGrupo].ex.length;ei++)for(const tipo of ['foto','video','anatomia'])movimentos.push({origem:`${tipo}-${di}-${inicioGrupo}-${ei}`,destino:`${tipo}-${di}-${inicioGrupo}-${ei-1}`});
 }
 const ids=new Set(movimentos.flatMap(x=>[x.origem,x.destino]));
 // Move também cada vídeo adicional com o exercício, sem misturar vídeos de fichas distintas.
 const incluirExtras=(ex,origemBase,destinoBase=null)=>{
  for(const ref of referenciasVideosExtras(ex)){
   const origem=idVideoExtra(origemBase,ref.indice,ref.token);
   ids.add(origem);
   if(destinoBase){
    const destino=idVideoExtra(destinoBase,ref.indice,ref.token);
    ids.add(destino);movimentos.push({origem,destino});
   }
  }
 };
 if(indiceExcluido===null){
  for(let gi=inicioGrupo;gi<grupos.length;gi++)for(let ei=0;ei<grupos[gi].ex.length;ei++)
   incluirExtras(grupos[gi].ex[ei],di+'-'+gi+'-'+ei,gi>inicioGrupo?di+'-'+(gi-1)+'-'+ei:null);
 }else{
  for(let ei=indiceExcluido;ei<grupos[inicioGrupo].ex.length;ei++)
   incluirExtras(grupos[inicioGrupo].ex[ei],di+'-'+inicioGrupo+'-'+ei,ei>indiceExcluido?di+'-'+inicioGrupo+'-'+(ei-1):null);
 }
 if(indiceExcluido===null)for(let ei=0;ei<grupos[inicioGrupo].ex.length;ei++)for(const tipo of tiposAlternativos)for(let ai=1;ai<=4;ai++)ids.add(`${tipo}-alt-${di}-${inicioGrupo}-${ei}-${ai}`);
 else for(const tipo of tiposAlternativos)for(let ai=1;ai<=4;ai++)ids.add(`${tipo}-alt-${di}-${inicioGrupo}-${indiceExcluido}-${ai}`);
 if(indiceExcluido===null){for(let ei=0;ei<grupos[inicioGrupo].ex.length;ei++)for(const tipo of ['foto','video','anatomia'])ids.add(`${tipo}-${di}-${inicioGrupo}-${ei}`)}
 else for(const tipo of ['foto','video','anatomia'])ids.add(`${tipo}-${di}-${inicioGrupo}-${indiceExcluido}`);
 const conteudo=new Map();
 for(const id of ids)conteudo.set(id,await obterFoto(id));
 for(const id of ids)await excluirFoto(id);
 for(const m of movimentos){const blob=conteudo.get(m.origem);if(blob)await guardarFoto(m.destino,blob)}
}
// Biblioteca independente do dia: permite deslocar um músculo sem perder sua ficha.
function lerBiblioteca(){try{return JSON.parse(localStorage.getItem(LIBKEY))||{}}catch{return {}}}
function salvarBiblioteca(b){localStorage.setItem(LIBKEY,JSON.stringify(b))}
function cloneGrupo(g){const copia=JSON.parse(JSON.stringify(g));copia.aberto=true;copia.ex=(copia.ex||[]).map(e=>{e.sets=(e.sets||[]).map(set=>({...set,ok:false}));for(const rec of Object.values(e.registrosOpcoes||{}))for(const set of rec.sets||[])set.ok=false;delete e.adaptacaoSessao;e.sessaoData=dataLocal();return e});return copia}
function chaveMidiaGrupo(nome,tipo,ei){return 'biblioteca-'+tipo+'-'+encodeURIComponent(nomeGrupo(nome))+'-'+ei}
async function guardarModelo(g,di,gi){
 const b=lerBiblioteca(),ch=nomeGrupo(g.nome);
 const anterior=b[ch];b[ch]={grupo:cloneGrupo(g),quantidade:g.ex.length,atualizadoEm:new Date().toISOString()};
 // Primeiro captura todos os blobs; somente depois substitui a referência.
 try{
  const blobs=[];
  for(let ei=0;ei<g.ex.length;ei++)for(const tipo of ['foto','video','anatomia'])blobs.push([chaveMidiaGrupo(g.nome,tipo,ei),await obterFoto(`${tipo}-${di}-${gi}-${ei}`)]);
  // Copia vídeos adicionais para a biblioteca, preservando a ordem por aba.
  const presentes=new Set();
  for(let ei=0;ei<g.ex.length;ei++)for(const ref of referenciasVideosExtras(g.ex[ei])){
   const destino=idVideoExtraBiblioteca(g.nome,ei,ref.indice,ref.token);
   presentes.add(destino);
   blobs.push([destino,await obterFoto(idVideoExtra(di+'-'+gi+'-'+ei,ref.indice,ref.token))]);
  }
  for(const [key,blob] of blobs){if(blob)await guardarFoto(key,blob);else await excluirFoto(key)}
  for(let ei=g.ex.length;ei<(anterior?.quantidade||0);ei++)for(const tipo of ['foto','video','anatomia'])await excluirFoto(chaveMidiaGrupo(g.nome,tipo,ei));
  for(let ei=0;ei<(anterior?.grupo?.ex?.length||0);ei++)for(const ref of referenciasVideosExtras(anterior.grupo.ex[ei])){
   const antigo=idVideoExtraBiblioteca(g.nome,ei,ref.indice,ref.token);
   if(!presentes.has(antigo))await excluirFoto(antigo);
  }
 }catch(err){console.warn('Não foi possível atualizar todas as mídias da biblioteca',err)}
 salvarBiblioteca(b);
}
function localizarGrupo(nome,excDi=-1,excGi=-1){
 const key=nomeGrupo(nome);for(let di=0;di<dados.length;di++)for(let gi=0;gi<dados[di].grupos.length;gi++){
  if(di===excDi&&gi===excGi)continue;
  const g=dados[di].grupos[gi];if(nomeGrupo(g.nome)===key)return {di,gi,grupo:g};
 }return null;
}
async function obterModelo(nome,excDi=-1,excGi=-1){
 const b=lerBiblioteca(),registro=b[nomeGrupo(nome)];
 if(registro)return {grupo:cloneGrupo(registro.grupo),fromLib:true,nome};
 const found=localizarGrupo(nome,excDi,excGi);
 if(found)return {grupo:cloneGrupo(found.grupo),fromLib:false,di:found.di,gi:found.gi,nome};
 return {grupo:{nome,aberto:true,ex:[]},fromLib:false,nome};
}
async function aplicarModelo(di,gi,modelo){
 const anterior=dados[di].grupos[gi];
 const tarefas=[];const novo=modelo.grupo;
 const total=Math.max(anterior.ex.length,novo.ex.length);
 // A leitura é anterior à escrita para não sobrescrever mídias da origem.
 for(let ei=0;ei<total;ei++)for(const tipo of ['foto','video','anatomia']){
  const dst=`${tipo}-${di}-${gi}-${ei}`;
  const src=ei>=novo.ex.length?null:modelo.fromLib?chaveMidiaGrupo(modelo.nome,tipo,ei):modelo.di!==undefined?`${tipo}-${modelo.di}-${modelo.gi}-${ei}`:null;
  tarefas.push({dst,blob:src?await obterFoto(src):null});
 }
 // Captura todos os novos vídeos antes de apagar qualquer dado do grupo de destino.
 const idsExtrasNovos=new Set();
 for(let ei=0;ei<novo.ex.length;ei++)for(const ref of referenciasVideosExtras(novo.ex[ei])){
  const dst=idVideoExtra(di+'-'+gi+'-'+ei,ref.indice,ref.token);
  const src=modelo.fromLib?idVideoExtraBiblioteca(modelo.nome,ei,ref.indice,ref.token):modelo.di!==undefined?idVideoExtra(modelo.di+'-'+modelo.gi+'-'+ei,ref.indice,ref.token):null;
  idsExtrasNovos.add(dst);
  tarefas.push({dst,blob:src?await obterFoto(src):null});
 }
 for(let ei=0;ei<anterior.ex.length;ei++)for(const ref of referenciasVideosExtras(anterior.ex[ei])){
  const dst=idVideoExtra(di+'-'+gi+'-'+ei,ref.indice,ref.token);
  if(!idsExtrasNovos.has(dst))tarefas.push({dst,blob:null});
 }
 for(const t of tarefas){if(t.blob)await guardarFoto(t.dst,t.blob);else await excluirFoto(t.dst)}
 dados[di].grupos[gi]=novo;salvar();render();
}
async function editarGrupo(di,gi){
 const atual=dados[di].grupos[gi];
 const disponiveis=new Map();
 for(const dia of dados)for(const g of dia.grupos)disponiveis.set(nomeGrupo(g.nome),g.nome);
 for(const item of Object.values(lerBiblioteca()))if(item?.grupo?.nome)disponiveis.set(nomeGrupo(item.grupo.nome),item.grupo.nome);
 const nomes=[...disponiveis.values()].sort((a,b)=>a.localeCompare(b,'pt-BR'));
 const sugestao='Escolha o grupo muscular pelo número ou escreva outro nome:\n\n'+nomes.map((n,i)=>`${i+1}. ${n}`).join('\n');
 const resposta=prompt(sugestao,atual.nome);if(resposta===null)return;
 const entrada=resposta.trim();if(!entrada)return;
 const numero=/^\d+$/.test(entrada)?Number(entrada):0;
 const nome=(numero>=1&&numero<=nomes.length?nomes[numero-1]:entrada).trim();
 if(nomeGrupo(nome)===nomeGrupo(atual.nome))return;
 if(dados[di].grupos.some((g,i)=>i!==gi&&nomeGrupo(g.nome)===nomeGrupo(nome))){alert('Este grupo já está neste dia.');return}
 try{
  // Salva o músculo que está saindo antes de ocupar a vaga com outro.
  await guardarModelo(atual,di,gi);
  const modelo=await obterModelo(nome,di,gi);
  await aplicarModelo(di,gi,modelo);
 }catch(err){alert('Não foi possível trocar o grupo com segurança: '+err.message)}
}
async function removerExercicio(di,gi,ei){
 const grupo=dados[di].grupos[gi],nome=grupo.ex[ei].nome;
 if(!confirm(`Excluir o aparelho/exercício “${nome}” de ${grupo.nome}?`))return;
 try{await deslocarMidias(di,gi,ei);grupo.ex.splice(ei,1);salvar();render()}
 catch(err){alert('Não foi possível reorganizar as mídias com segurança. Nenhum exercício foi excluído. '+err.message)}
}
async function removerGrupo(di,gi){
 const grupo=dados[di].grupos[gi];
 if(!confirm(`Excluir o grupo “${grupo.nome}” e todos os seus exercícios deste dia?`))return;
 try{await deslocarMidias(di,gi,null);dados[di].grupos.splice(gi,1);salvar();render()}
 catch(err){alert('Não foi possível reorganizar as mídias com segurança. O grupo não foi excluído. '+err.message)}
}
async function adicionarGrupo(di){
 const nome=prompt('Nome do novo grupo muscular (ex.: Abdômen, Glúteos):');
 if(!nome||!nome.trim())return;
 if(dados[di].grupos.some(g=>nomeGrupo(g.nome)===nomeGrupo(nome))){alert('Este grupo já existe neste dia. Abra-o e adicione aparelhos.');return}
 try{const modelo=await obterModelo(nome.trim()); const gi=dados[di].grupos.length; dados[di].grupos.push({nome:nome.trim(),aberto:true,ex:[]});await aplicarModelo(di,gi,modelo)}catch(err){alert('Erro ao adicionar grupo: '+err.message)}
}
function adicionarExercicio(di,gi){
 const nome=prompt('Nome do aparelho ou exercício:');if(!nome||!nome.trim())return;
 dados[di].grupos[gi].ex.push(ex(nome.trim(),3,'8-12',90));salvar();render();
}
function nomeGrupo(nome){return String(nome||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase()}
async function salvarTreinoDia(di,botao,msg){
 botao.disabled=true;
 try{salvar();msg.textContent='✓ Treino salvo. Os outros treinos mantêm seus exercícios e cargas independentes.'}
 catch(err){msg.textContent='Erro ao salvar: '+err.message}
 finally{botao.disabled=false}
}


// Gerenciador de fichas: os IDs de mídia existentes usam o índice do dia.
// Ao mover ou copiar fichas, remapeamos todos os blobs numa única transação
// do IndexedDB, para nunca misturar mídias de exercícios diferentes.
let fichasAlterando=false;
function fichasAtivas(){return dados.map((f,i)=>f.pausada?-1:i).filter(i=>i>=0)}
// Exibição somente: TREINO A, TREINO B ... na ordem dos treinos ativos.
// Identificadores e conteúdo das fichas continuam inalterados.
function rotuloTreino(i){
 const indiceAtivo=fichasAtivas().indexOf(i);
 return indiceAtivo>=0?'TREINO '+String.fromCharCode(65+indiceAtivo):'Ficha '+(i+1);
}
function indiceSeguinteAtivo(indice){
 if(!dados.length)return 0;
 for(let passo=1;passo<=dados.length;passo++){
  const i=(indice+passo)%dados.length;
  if(!dados[i].pausada)return i;
 }
 return indice;
}
function midiaPosicional(id,limite){
 const m=String(id).match(/^((?:foto|video|anatomia)(?:-alt)?-)(\d+)(-\d+-\d+(?:-\d+)?(?:-clip-[a-zA-Z0-9_-]+)?)$/);
 if(!m)return null;
 const i=Number(m[2]);
 return Number.isInteger(i)&&i>=0&&i<limite?{prefixo:m[1],dia:i,sufixo:m[3]}:null;
}
async function migrarMidiasDeFichas(antigas,novas){
 if(midiaSomenteLocal||chavesMidiaLocal().length)throw new Error('Há mídias em armazenamento de compatibilidade. Exporte um backup e restaure no modo HTTPS antes de reorganizar as fichas.');
 const db=await bancoFotos();
 const guardadas=await lerTodasAsMidias();
 const originais=guardadas.filter(({id})=>midiaPosicional(id,antigas.length));
 const porDia=new Map();
 for(const item of originais){
  const m=midiaPosicional(item.id,antigas.length);
  if(!porDia.has(m.dia))porDia.set(m.dia,[]);
  porDia.get(m.dia).push({m,blob:item.blob,id:item.id});
 }
 const origens=new Map(antigas.map((f,i)=>[f.uid,i])),destinos=new Map();
 novas.forEach((f,i)=>{
  const o=origens.get(f._fonteUID||f.uid);
  if(o===undefined)throw new Error('Não foi possível identificar a ficha de origem.');
  for(const item of porDia.get(o)||[])destinos.set(item.m.prefixo+i+item.m.sufixo,item.blob);
 });
 const executar=(apagar,gravar)=>new Promise((resolve,reject)=>{
  let tx;
  try{
   tx=db.transaction(FOTO_STORE,'readwrite');const store=tx.objectStore(FOTO_STORE);
   for(const id of apagar)store.delete(id);
   for(const [id,blob] of gravar)store.put(blob,id);
  }catch(err){reject(err);return}
  tx.oncomplete=()=>resolve();
  tx.onerror=()=>reject(tx.error||new Error('Erro no armazenamento'));
  tx.onabort=()=>reject(tx.error||new Error('Espaço insuficiente para duplicar as mídias'));
 });
 await executar(originais.map(x=>x.id),destinos);
 return async()=>{
  await executar([...new Set([...originais.map(x=>x.id),...destinos.keys()])],originais.map(x=>[x.id,x.blob]));
 };
}
async function reorganizarFichas(novas,uidSelecionada){
 if(fichasAlterando)return;
 if(novas.length<1||novas.length>10)throw new Error('São permitidas de 1 a 10 fichas.');
 fichasAlterando=true;
 const anterior=dados,oldJson=localStorage.getItem(KEY),oldCycle=localStorage.getItem(CICLO_KEY);
 const atualUid=dados[posicaoAtual()]?.uid;
 const status=document.getElementById('gerenciadorFichasStatus');
 status.textContent='Preservando exercícios, imagens e vídeos...';
 let reverterMidias=null;
 try{
  const uidNovo=new Set(novas.map(f=>f.uid));
  if(uidNovo.size!==novas.length)throw new Error('Identificadores de ficha duplicados.');
  let proximo=novas.findIndex(f=>f.uid===atualUid);
  if(proximo<0)proximo=0;
  if(novas[proximo].pausada){
   const proximoAtivo=novas.findIndex(f=>!f.pausada);
   if(proximoAtivo<0)throw new Error('Pelo menos uma ficha precisa continuar ativa.');
   proximo=proximoAtivo;
  }
  reverterMidias=await migrarMidiasDeFichas(anterior,novas);
  const grava=novas.map(f=>{const n={...f};delete n._fonteUID;return n});
  try{
   localStorage.setItem(KEY,JSON.stringify(grava));
   localStorage.setItem(CICLO_KEY,String(proximo));
  }catch(err){
   if(reverterMidias)await reverterMidias();
   if(oldJson!==null)localStorage.setItem(KEY,oldJson);
   if(oldCycle!==null)localStorage.setItem(CICLO_KEY,oldCycle);else localStorage.removeItem(CICLO_KEY);
   throw err;
  }
  dados=grava;
  vistaTreino=Math.max(0,grava.findIndex(f=>f.uid===uidSelecionada));
  salvar();
  window.dispatchEvent(new Event('meu-treino-midias-alteradas'));
  render();
  status.textContent='✓ Fichas reorganizadas com mídias e registros preservados.';
 }catch(err){
  status.textContent='Não foi possível concluir: '+err.message;
  throw err;
 }finally{fichasAlterando=false}
}
function duplicarFicha(indice){
 if(fichasAlterando)return;
 if(dados.length>=10){alert('Limite de 10 fichas atingido. Pause ou reutilize uma ficha existente.');return}
 const fonte=dados[indice],copia=JSON.parse(JSON.stringify(fonte));
 copia.uid=novoIdFicha();copia._fonteUID=fonte.uid;copia.sigla=String(dados.length+1);
 copia.nomePersonalizado='Cópia da ficha '+(indice+1);copia.pausada=false;copia.aberto=false;
 for(const g of copia.grupos||[]){
  g.aberto=false;
  for(const e of g.ex||[]){
   e.aberto=false;e.sessaoData=dataLocal();delete e.adaptacaoSessao;
   for(const serie of e.sets||[])serie.ok=false;
   for(const rec of Object.values(e.registrosOpcoes||{}))for(const serie of rec.sets||[])serie.ok=false;
  }
 }
 // A cópia fica no fim; use as setas para posicioná-la no ciclo.
 reorganizarFichas([...dados,copia],copia.uid).catch(err=>console.warn(err));
}
function moverFicha(indice,direcao){
 const outra=indice+direcao;
 if(fichasAlterando||outra<0||outra>=dados.length)return;
 const copia=dados.slice(),uid=copia[indice].uid;
 [copia[indice],copia[outra]]=[copia[outra],copia[indice]];
 reorganizarFichas(copia,uid).catch(err=>console.warn(err));
}
function alternarPausaFicha(indice){
 if(fichasAlterando)return;
 const f=dados[indice],eraAtual=posicaoAtual()===indice;
 if(!f.pausada&&fichasAtivas().length<=1){alert('Mantenha pelo menos uma ficha ativa.');return}
 f.pausada=!f.pausada;
 if(f.pausada&&eraAtual)localStorage.setItem(CICLO_KEY,String(indiceSeguinteAtivo(indice)));
 salvar();render();
}
function renomearFicha(indice){
 const f=dados[indice];
 const novo=prompt('Nome desta ficha (ex.: Foco peitoral e ombros):',f.nomePersonalizado||f.dia||'');
 if(novo===null)return;
 const nome=novo.trim();if(!nome)return;
 f.nomePersonalizado=nome.slice(0,90);
 salvar();render();
}
function criarFichaVazia(){
 if(fichasAlterando||dados.length>=10)return;
 const ficha={uid:novoIdFicha(),dia:'Ficha nova',sigla:String(dados.length+1),nomePersonalizado:'Ficha em branco',aberto:false,pausada:false,grupos:[]};
 const anteriores=dados,novas=[...dados,ficha],backup=localStorage.getItem(KEY);
 try{
  localStorage.setItem(KEY,JSON.stringify(novas));
  dados=novas;vistaTreino=novas.length-1;
  salvar();render();
  document.getElementById('gerenciadorFichasStatus').textContent='✓ Ficha em branco criada.';
 }catch(err){
  dados=anteriores;
  if(backup!==null)localStorage.setItem(KEY,backup);else localStorage.removeItem(KEY);
  alert('Não foi possível criar a ficha: '+err.message);
 }
}
function renderGerenciadorFichas(){
 const host=document.getElementById('gerenciadorFichasLista');
 if(!host)return;
 document.getElementById('gerenciadorFichasTitulo').textContent='📋 Gerenciar fichas ('+dados.length+'/10 · '+fichasAtivas().length+' ativas)';
 const botaoNovo=document.getElementById('criarFichaVazia');
 botaoNovo.disabled=dados.length>=10;
 botaoNovo.onclick=criarFichaVazia;
 host.replaceChildren();
 dados.forEach((f,i)=>{
  const linha=document.createElement('div');linha.className='fichas-gerenciar-linha'+(f.pausada?' is-paused':'');
  const topo=document.createElement('div');topo.className='fichas-gerenciar-label';
  const nome=document.createElement('strong');nome.textContent=rotuloTreino(i)+(f.pausada?' · PAUSADA':' · ATIVO');
  const apelido=document.createElement('small');apelido.textContent=f.nomePersonalizado||f.dia||'Sem nome';
  topo.append(nome,apelido);
  const acoes=document.createElement('div');acoes.className='fichas-gerenciar-botoes';
  const bot=(label,action,disabled,title)=>{
   const b=document.createElement('button');b.type='button';b.textContent=label;b.title=title||label;
   b.disabled=!!disabled;b.onclick=action;acoes.appendChild(b);return b;
  };
  bot('↑',()=>moverFicha(i,-1),i===0,'Mover para cima');
  bot('↓',()=>moverFicha(i,1),i===dados.length-1,'Mover para baixo');
  bot('Copiar',()=>duplicarFicha(i),dados.length>=10,'Duplicar ficha completa');
  const p=bot(f.pausada?'Ativar':'Pausar',()=>alternarPausaFicha(i),!f.pausada&&fichasAtivas().length<=1,'Ativar ou pausar ficha');
  p.classList.add('acao-pausar');
  bot('Nome',()=>renomearFicha(i),false,'Renomear ficha');
  linha.append(topo,acoes);host.appendChild(linha);
 });
}

// Ajuste solicitado no TREINO B — Costas:
// mantém quatro exercícios na lista, com a Remada articulada na máquina Tronco
// selecionada na 3ª posição. A remada unilateral permanece em sua própria aba,
// com os vídeos, imagens e registros originais intactos.
// Não mudamos os índices das mídias nem a ordem dos demais exercícios.
function ajustarRemadaArticuladaTronco(){
 const indicesAtivos=fichasAtivas(),di=indicesAtivos[1];
 if(!Number.isInteger(di))return;
 const grupos=dados[di]?.grupos||[];
 const g=grupos.find(x=>normalizarTexto(x.nome).trim()==='costas');
 const exs=g?.ex;
 if(!Array.isArray(exs)||exs.length!==4)return;
 const n=exs.map(x=>normalizarTexto(x.nome).trim());
 // Aplique somente ao mesmo grupo e sequência apresentados pelo usuário.
 if(!/^puxada frontal/.test(n[0])||!/^remada baixa/.test(n[1])||
    !/^remada unilateral/.test(n[2])||!/^pulldown/.test(n[3]))return;
 const e=exs[2];
 if(e.ajusteRemadaTroncoV1)return;
 const nome='Remada articulada na máquina Tronco';
 const opcoes=opcoesExercicio(e);
 let novaOpcao=opcoes.findIndex(o=>normalizarTexto(o.nome).trim()===normalizarTexto(nome).trim());
 if(novaOpcao<0){
  e.alternativasPersonalizadas=Array.isArray(e.alternativasPersonalizadas)?e.alternativasPersonalizadas:[];
  e.alternativasPersonalizadas.push({
   nome,equip:'Máquina articulada com apoio para o tronco',
   dica:'Remada guiada com apoio peitoral'
  });
  novaOpcao=opcoesExercicio(e).length-1;
 }
 const anterior=indiceOpcao(e,opcoes);
 if(anterior!==novaOpcao){
  e.registrosOpcoes ||= {};
  // Salva as séries e a carga da opção que está em uso antes de selecionarmos a máquina.
  e.registrosOpcoes[anterior]={
   sets:JSON.parse(JSON.stringify(e.sets||[])),
   carga:e.carga??''
  };
  const guardado=e.registrosOpcoes[novaOpcao];
  e.sets=guardado?.sets?JSON.parse(JSON.stringify(guardado.sets)):
   Array.from({length:e.series},()=>({kg:'',reps:'',ok:false}));
  e.carga=guardado?.carga??'';
  e.opcaoAtiva=novaOpcao;
  e.ultimaOpcaoExecutada=nome;
 }
 e.abasVisiveis=[...new Set([...(Array.isArray(e.abasVisiveis)?e.abasVisiveis:[]),novaOpcao])];
 e.ajusteRemadaTroncoV1=true;
 salvar();
 // O módulo de sincronização é carregado após o código principal.
 try{localStorage.setItem('mt2_dirty_at',String(Date.now()))}catch(err){console.warn('Sincronização pendente',err)}
}

// Adiciona a alternativa ao voador da ficha existente, sem deslocar índices de
// outras opções (as chaves antigas de fotos, vídeos e histórico usam esses índices).
function ajustarCrucifixoInclinado(){
 const nome='Crucifixo inclinado na máquina';
 const equivalente=n=>{const t=normalizarTexto(n);return /crucifixo/.test(t)&&/inclinad[oa]/.test(t)&&/maquina/.test(t)};
 const alvos=[];
 for(const ficha of dados){
  if(ficha.pausada)continue;
  for(const grupo of ficha.grupos||[]){
   if(normalizarTexto(grupo.nome).trim()!=='peito'||grupo.ex.some(e=>equivalente(e.nome)))continue;
   const vos=grupo.ex.filter(e=>/^(voador na maquina|voador|peck deck(?: \(voador\))?|pec deck(?: \(voador\))?)$/.test(normalizarTexto(e.nome).trim()));
   if(vos.length!==1)continue;
   const e=vos[0];
   if(e.ajusteCrucifixoInclinadoV1)continue;
   if(e.alternativasPersonalizadas!==undefined&&!Array.isArray(e.alternativasPersonalizadas))continue;
   const opcoes=opcoesExercicio(e);
   let i=opcoes.findIndex(o=>equivalente(o.nome));
   if(i===0)continue;
   const anteriores={alternativasPersonalizadas:e.alternativasPersonalizadas,abasVisiveis:e.abasVisiveis,ajusteCrucifixoInclinadoV1:e.ajusteCrucifixoInclinadoV1};
   if(i<0){
    i=opcoes.length;
    e.alternativasPersonalizadas=[...(e.alternativasPersonalizadas||[]),{nome,equip:'Máquina inclinada',dica:'Alternativa de isolamento do peitoral, com ênfase superior'}];
   }
   e.abasVisiveis=[...new Set([...(Array.isArray(e.abasVisiveis)?e.abasVisiveis:[]),i])];
   e.ajusteCrucifixoInclinadoV1=true;
   alvos.push({e,anteriores});
  }
 }
 if(!alvos.length)return 0;
 try{salvar()}catch(err){
  for(const {e,anteriores} of alvos)for(const [k,v] of Object.entries(anteriores))if(v===undefined)delete e[k];else e[k]=v;
  console.warn('Alternativa não adicionada: mudança não salva',err);return 0;
 }
 // A primeira renderização ocorre antes do módulo de sincronização.
 try{localStorage.setItem('mt2_dirty_at',String(Date.now()))}catch(err){console.warn('Sincronização pendente',err)}
 return alvos.length;
}

// A aba escolhida não altera o próximo treino do ciclo.
let vistaTreino=posicaoAtual();
function render(){
 garantirIdsFichas();
 garantirIdsExercicios();
 ajustarRemadaArticuladaTronco();
 ajustarCrucifixoInclinado();
 revisarDescansosCadastrados();
 prepararSessoes();
 const app=document.getElementById('app');liberarUrlsMidias();app.replaceChildren();
 document.getElementById('statusSequenciaTreino').hidden=true;
 if(vistaTreino>=dados.length||vistaTreino<0)vistaTreino=posicaoAtual();
 const tabs=document.getElementById('treinoTabs');tabs.replaceChildren();
 dados.forEach((dia,di)=>{
   const bot=document.createElement('button');bot.type='button';
   bot.className='treino-tab'+(di===vistaTreino?' selecionado':'')+(di===posicaoAtual()?' atual':'')+(dia.pausada?' pausada':'');
   const letra=document.createElement('span');letra.textContent=dia.pausada?String(di+1):String.fromCharCode(65+fichasAtivas().indexOf(di));
   const selo=document.createElement('small');selo.className='treino-progresso';selo.hidden=true;
   bot.append(letra,selo);
   bot.title=rotuloTreino(di)+' — '+(dia.nomePersonalizado||dia.grupos.map(g=>g.nome).join(', '))+(dia.pausada?' (pausada)':'');
   bot.setAttribute('aria-label',rotuloTreino(di)+(dia.pausada?' pausada':''));
   bot.setAttribute('aria-pressed',String(di===vistaTreino));
   bot.onclick=()=>{vistaTreino=di;render();document.getElementById('app').scrollIntoView({behavior:'smooth',block:'start'})};tabs.appendChild(bot);
 });
 renderGerenciadorFichas();
 const dia=dados[vistaTreino];if(!dia){atualizarPainelCiclo();return}
 const titulo=document.createElement('div');titulo.className='day-heading';titulo.tabIndex=-1;
 titulo.innerHTML=`<div><h2>${esc(rotuloTreino(vistaTreino))}${dia.pausada?' · Pausada':''}</h2><p>${dia.nomePersonalizado?esc(dia.nomePersonalizado)+' · ':''}${esc(dia.grupos.map(g=>g.nome).join(' · ')||'Sem grupos cadastrados')}</p></div><span class="day-counter">${esc(textoResumoFicha(dia))}</span>`;
 app.appendChild(titulo);
 const c=document.createElement('section');c.className='card';
 dia.grupos.forEach((g,gi)=>{
   const gr=document.createElement('div');gr.className='group';gr.dataset.treinoGrupo=gi;
   const gh=document.createElement('button');gh.className='head';gh.type='button';
   gh.innerHTML=`<span>${esc(g.nome)}<div class="grupo-sub">${g.ex.length} exercícios</div></span><small class="treino-progresso" hidden></small><span class="caret">${g.aberto?'⌃':'⌄'}</span>`;
   gh.setAttribute('aria-expanded',String(!!g.aberto));
   gh.onclick=()=>{g.aberto=!g.aberto;salvar();render()};gr.appendChild(gh);
   if(g.aberto){
    const gb=document.createElement('div');gb.className='body';
    g.ex.forEach((e,ei)=>gb.appendChild(renderEx(e,vistaTreino,gi,ei)));
    const gerenciar=document.createElement('details');gerenciar.className='group-tools';
    gerenciar.innerHTML='<summary>Gerenciar este grupo</summary>';
    const controls=document.createElement('div');controls.className='editbar';
    const edit=document.createElement('button');edit.className='editgroup';edit.type='button';edit.textContent='Trocar grupo';edit.onclick=()=>editarGrupo(vistaTreino,gi);
    const remove=document.createElement('button');remove.type='button';remove.className='removeitem';remove.textContent='Excluir grupo';remove.onclick=()=>removerGrupo(vistaTreino,gi);
    const addex=document.createElement('button');addex.type='button';addex.className='additem';addex.textContent='+ Exercício';addex.onclick=()=>adicionarExercicio(vistaTreino,gi);
    controls.append(edit,remove);gerenciar.append(controls,addex);gb.appendChild(gerenciar);gr.appendChild(gb);
   }
   c.appendChild(gr);
 });
 const add=document.createElement('details');add.className='day-edit-tools';add.innerHTML='<summary>Editar esta ficha</summary>';
 const addgroup=document.createElement('button');addgroup.className='additem';addgroup.type='button';addgroup.textContent='+ Adicionar grupo muscular';addgroup.onclick=()=>adicionarGrupo(vistaTreino);add.append(addgroup);c.appendChild(add);
 app.appendChild(c);
 renderRelogios();atualizarPainelCiclo();atualizarProgressoTreino();
}
// Plano revisado: preserva registros anteriores, mídias e o histórico de fichas.
function posicaoAtual(){
 const n=Number(localStorage.getItem(CICLO_KEY));
 if(Number.isInteger(n)&&n>=0&&n<dados.length&&!dados[n].pausada)return n;
 const primeiro=fichasAtivas()[0];return primeiro===undefined?0:primeiro;
}
function atualizarPainelCiclo(){
 const p=posicaoAtual(),d=dados[p],ativas=fichasAtivas();
 // Não interpretar o rótulo antigo "Quarta-feira" como o dia de hoje:
 // o treino funciona por ciclo e pode acontecer em qualquer dia da semana.
 const tituloCustomizado=typeof d?.nomePersonalizado==='string'?d.nomePersonalizado.trim():'';
 const grupos=(d?.grupos||[]).map(g=>g.nome).filter(Boolean);
 const descricao=tituloCustomizado||grupos.slice(0,3).join(' · ');
 document.getElementById('proximoTitulo').textContent=rotuloTreino(p)+(descricao?' — '+descricao:'');
 document.getElementById('proximoDescricao').textContent=`${ativas.indexOf(p)+1} de ${ativas.length} ativas · ${dados.length} cadastradas`;
 document.getElementById('abrirProximo').hidden=vistaTreino===p;
}
document.getElementById('abrirProximo').onclick=()=>{
 vistaTreino=posicaoAtual();render();document.getElementById('app').scrollIntoView({behavior:'smooth',block:'start'});
};
document.getElementById('avancarTreino').onclick=()=>{
 const atual=posicaoAtual(),prox=indiceSeguinteAtivo(atual);
 localStorage.setItem(CICLO_KEY,String(prox));vistaTreino=prox;
 salvar();render();window.scrollTo({top:0,behavior:'smooth'});
};
document.getElementById('reaplicarDescansos').onclick=()=>{
 if(!confirm('Aplicar novamente os descansos recomendados a todos os exercícios? Isso substitui os tempos personalizados, mas preserva cargas, séries, fotos, vídeos e históricos.'))return;
 const qtd=revisarDescansosCadastrados(true);
 zerar();render();
 document.getElementById('descansosStatus').textContent='✓ Tempos revisados em '+qtd+' exercícios. As cargas e mídias foram preservadas.';
};
document.getElementById('abrirAjustes').onclick=()=>{
 const el=document.getElementById('painelAjustes');el.hidden=!el.hidden;
 document.getElementById('abrirAjustes').setAttribute('aria-expanded',String(!el.hidden));
 document.getElementById('abrirAjustes').textContent=el.hidden?'⚙ Ajustes':'✕ Fechar';
};
function grupoExercicios(){const out=[];for(let di=0;di<dados.length;di++)for(let gi=0;gi<dados[di].grupos.length;gi++)for(let ei=0;ei<dados[di].grupos[gi].ex.length;ei++)out.push({di,gi,ei,grupo:dados[di].grupos[gi].nome,dia:dados[di].dia,ex:dados[di].grupos[gi].ex[ei]});return out}
const APELIDOS={
 'supino reto com halteres':['supino reto na maquina ou halteres','supino reto com halter','supino reto'],
 'supino inclinado na maquina convergente':['supino inclinado na maquina'],
 'desenvolvimento de ombros na maquina':['desenvolvimento na maquina'],
 'elevacao lateral unilateral na polia':['elevacao lateral na polia'],
 'triceps frances acima da cabeca na polia':['triceps frances na polia'],
 'puxada frontal na polia com pegada neutra':['puxada frontal na polia'],
 'puxada frontal na polia com pegada pronada':['puxada frontal na polia'],
 'rosca martelo com halteres':['rosca martelo'],
 'rosca direta na polia baixa com barra w':['rosca direta na polia'],
 'cadeira flexora sentada':['mesa ou cadeira flexora','cadeira flexora'],
 'elevacao pelvica no smith':['elevacao pelvica na maquina'],
 'panturrilha sentado':['panturrilha sentado ou em pe'],
 'panturrilha em pe na maquina':['panturrilha sentado ou em pe'],
 'crossover na polia alta':['crossover na polia'],
 'crunch abdominal na polia':['abdominal na maquina ou crunch'],
 'rosca concentrada com halter':['rosca concentrada'],
 'remada serrote com halter':['remada serrote com halteres','remada serrote'],
};
function numeroDiaAnterior(dia,sigla){
 const n=normalizarTexto(dia);
 if(n.includes('treino '+sigla.toLowerCase()+' ')||n.includes('treino '+sigla.toLowerCase()+'—'))return true;
 return ({A:'segunda',B:'terca',C:'quarta',D:'sexta',E:'sabado'}[sigla]||'impossivel')===n.split('-')[0].trim();
}
function localizarExercicioAnterior(nome,grupo,sigla,antigos){
 const n=normalizarTexto(nome),nomes=[n,...(APELIDOS[n]||[])];
 const candidatos=antigos.filter(it=>nomes.includes(normalizarTexto(it.ex.nome)));
 if(!candidatos.length)return null;
 candidatos.sort((a,b)=>{
  const valor=it=> (numeroDiaAnterior(it.dia,sigla)?10:0) + (normalizarTexto(it.grupo)===normalizarTexto(grupo)?4:0) + (normalizarTexto(it.ex.nome)===n?2:0);
  return valor(b)-valor(a);
 });
 return candidatos[0];
}
function unificarExercicio(novo,antigo){
 if(!antigo)return novo;
 // Preserva valores registrados sem confundir o padrão de séries e repetições do novo plano.
 const e=JSON.parse(JSON.stringify(novo)),a=antigo.ex;
 if(a.carga!==undefined&&a.carga!=='')e.carga=a.carga;
 // Observações antigas continuam acessíveis, juntamente com a orientação nova.
 if(a.obs && !e.obs.includes(a.obs))e.obs=e.obs?e.obs+' | Seu registro anterior: '+a.obs:a.obs;
 if(a.video!==undefined&&a.video!==null)e.video=a.video;
 if(a.registrosOpcoes)e.registrosOpcoes=JSON.parse(JSON.stringify(a.registrosOpcoes));
 if(a.opcaoAtiva)e.opcaoAtiva=a.opcaoAtiva;
 if(a.ultimaOpcaoExecutada)e.ultimaOpcaoExecutada=a.ultimaOpcaoExecutada;
 e.sets=Array.from({length:e.series},(_,i)=>({kg:a.sets?.[i]?.kg??'',reps:a.sets?.[i]?.reps??'',ok:false}));
 e.sessaoData=dataLocal();return e;
}
async function atualizarMidiasPlano(antigos,relacoes,token){
 const todas=[];
 for(const it of antigos)for(const tipo of ['foto','video','anatomia'])for(let ai=0;ai<=4;ai++){
  const id=idMidiaOpcao(tipo,`${it.di}-${it.gi}-${it.ei}`,ai);const blob=await obterFoto(id);
  if(blob)todas.push({id,blob});
 }
 const mapa=new Map(todas.map(x=>[x.id,x.blob]));
 const transfer=[];
 for(const novo of relacoes){
  if(!novo.antigo)continue;
  for(const tipo of ['foto','video','anatomia'])for(let ai=0;ai<=4;ai++){
   const origem=idMidiaOpcao(tipo,`${novo.antigo.di}-${novo.antigo.gi}-${novo.antigo.ei}`,ai);
   const blob=mapa.get(origem);
   if(blob)transfer.push({id:idMidiaOpcao(tipo,`${novo.di}-${novo.gi}-${novo.ei}`,ai),blob});
  }
 }
 if(midiaSomenteLocal)throw new Error('Antes de alterar a ficha neste modo local, exporte o backup JSON e restaure em uma versão HTTPS. As mídias existentes não foram movidas.');
 const db=await bancoFotos();
 await new Promise((resolve,reject)=>{
  const tx=db.transaction(FOTO_STORE,'readwrite'),store=tx.objectStore(FOTO_STORE);
  // Arquivo imutável de toda mídia antiga, incluindo exercícios removidos da ficha.
  for(const {id,blob} of todas)store.put(blob,`backup-plano-${token}-${id}`);
  for(const {id} of todas)store.delete(id);
  for(const {id,blob} of transfer)store.put(blob,id);
  tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error('Falha ao migrar mídias'));tx.onabort=()=>reject(tx.error||new Error('Transação cancelada'));
 });
 return {arquivadas:todas.length,transferidas:transfer.length};
}
function exibirHistorico(){
 const host=document.getElementById('historicoConteudo');host.replaceChildren();
 const keys=Object.keys(localStorage).filter(k=>k.startsWith('backup_treino_antes_plano_')).sort().reverse();
 if(!keys.length){host.textContent='Nenhuma ficha anterior arquivada ainda. Ao aplicar uma nova ficha, ela aparecerá aqui.';return}
 for(const k of keys){
  let anterior;try{anterior=JSON.parse(localStorage.getItem(k))}catch{continue}
  const info=document.createElement('div');info.className='hist-item';
  const total=(anterior||[]).reduce((n,d)=>n+(d.grupos||[]).reduce((x,g)=>x+(g.ex||[]).length,0),0);
  const cab=document.createElement('div');cab.textContent=`${k.replace('backup_treino_antes_plano_','')} · ${anterior.length} treinos · ${total} exercícios`;
  const bot=document.createElement('button');bot.type='button';bot.className='alt';bot.textContent='Ver exercícios antigos';
  const detalhes=document.createElement('pre');detalhes.className='hist-lista';detalhes.hidden=true;
  bot.onclick=()=>{
   detalhes.hidden=!detalhes.hidden;
   if(!detalhes.hidden){
    const linhas=[];
    for(const dia of anterior){
     linhas.push(dia.dia);
     for(const grupo of dia.grupos){
      linhas.push('  '+grupo.nome);
      for(const e of grupo.ex){
       const textoSeries=(e.sets||[]).map(x=>(x.kg||'—')+' kg / '+(x.reps||'—')+' reps').join('; ');
       linhas.push('   • '+e.nome+' | '+e.series+' × '+e.reps+' | '+(e.carga||'—')+' kg'+(textoSeries?' | '+textoSeries:''));
      }
     }
     linhas.push('');
    }
    detalhes.textContent=linhas.join('\n');
   }
  };
  info.append(cab,bot,detalhes);host.append(info);
 }
}
async function aplicarPlanoRecomendado(){
 if(localStorage.getItem(PLANO_KEY)===PLANO_ID && dados.length===padrao.length && dados.every((d,i)=>d.sigla===padrao[i].sigla)){
  document.getElementById('planoMensagem').textContent='✓ A ficha nova já está aplicada. Suas alterações e cargas estão preservadas.';
  return;
 }
 if(!confirm('Aplicar o novo ciclo A → B → D → E → C?\n\nA ficha anterior ficará arquivada, inclusive cargas, repetições, observações, imagens anatômicas, fotos e vídeos. Exercícios equivalentes terão seus registros reaproveitados. Recomendamos também EXPORTAR o backup antes da atualização.'))return;
 const btn=document.getElementById('aplicarPlano'),msg=document.getElementById('planoMensagem');btn.disabled=true;msg.textContent='Criando arquivo de recuperação e identificando exercícios equivalentes...';
 try{
  const token=new Date().toISOString().replace(/[:.]/g,'-'),anteriores=grupoExercicios();
  const novo=JSON.parse(JSON.stringify(padrao)),relacoes=[];
  for(let di=0;di<novo.length;di++)for(let gi=0;gi<novo[di].grupos.length;gi++)for(let ei=0;ei<novo[di].grupos[gi].ex.length;ei++){
   const g=novo[di].grupos[gi],e=g.ex[ei],antigo=localizarExercicioAnterior(e.nome,g.nome,novo[di].sigla,anteriores);
   g.ex[ei]=unificarExercicio(e,antigo);
   relacoes.push({di,gi,ei,antigo});
  }
  // Não apaga os cadastros anteriores. Guarda uma cópia de toda a ficha original.
  localStorage.setItem('backup_treino_antes_plano_'+token,JSON.stringify(dados));
  localStorage.setItem('backup_biblioteca_antes_plano_'+token,localStorage.getItem(LIBKEY)||'{}');
  msg.textContent='Arquivando imagens anatômicas, fotos e vídeos sem perder correspondência entre exercícios...';
  const media=await atualizarMidiasPlano(anteriores,relacoes,token);
  dados=novo;dados[0].aberto=true;localStorage.setItem(PLANO_KEY,PLANO_ID);localStorage.setItem(CICLO_KEY,'0');vistaTreino=0;
  salvar();render();exibirHistorico();
  msg.textContent=`✓ Ficha atualizada: 5 treinos, 41 exercícios, ${media.arquivadas} mídias antigas arquivadas e ${media.transferidas} reaproveitadas. Exporte também seu backup JSON.`;
 }catch(err){msg.textContent='Atualização interrompida: '+err.message+'; seus registros anteriores continuam em backup.'}
 finally{btn.disabled=false}
}
document.getElementById('aplicarPlano').addEventListener('click',aplicarPlanoRecomendado);


// Formato portátil v1: todas as chaves desta aplicação e todos os arquivos do IndexedDB.
// Nunca exporta dados de outros sites ou outros aplicativos.
const BACKUP_FORMATO='meu-treino-backup', BACKUP_VERSAO=1;
const $backupStatus=document.getElementById('backupStatus');
const $backupExportar=document.getElementById('exportarBackup');
const $backupImportar=document.getElementById('importarBackup');
const $backupArquivo=document.getElementById('backupArquivo');
let backupEmCurso=false;
function statusBackup(m,erro=false){$backupStatus.textContent=m;$backupStatus.style.color=erro?'#fca5a5':'#86efac'}
function bloquearBackup(sim){backupEmCurso=sim;$backupExportar.disabled=sim;$backupImportar.disabled=sim}
function chavesDoTreino(){
 const chaves=[KEY,LIBKEY,PLANO_KEY,CICLO_KEY,'mt3_sessoes_v1','mt3_sessoes_ativas_v1','mt3_recuperacao_v1','mt3_fase_v1','mt3_medidas_v1','mt3_diario_v1','mt3_pesagens_v1'];
 for(let i=0;i<localStorage.length;i++){
  const k=localStorage.key(i);
  if(k && (k.startsWith('backup_treino_antes_plano_')||k.startsWith('backup_biblioteca_antes_plano_')))chaves.push(k);
 }
 return [...new Set(chaves)];
}
async function lerTodasAsMidias(){
 const mapa=new Map();
 // Never treat an inaccessible IndexedDB as an empty collection.
 if(midiaSomenteLocal&&'indexedDB' in window)throw Error('Banco de mídias indisponível. Reabra o aplicativo antes de exportar, sincronizar ou restaurar; não será criado um backup parcial.');
 if(!midiaSomenteLocal&&'indexedDB' in window){
  try{
   const db=await bancoFotos();const lista=await new Promise((resolve,reject)=>{
    const tx=db.transaction(FOTO_STORE,'readonly'),req=tx.objectStore(FOTO_STORE).openCursor(),items=[];
    req.onsuccess=()=>{const c=req.result;if(c){items.push({id:c.key,blob:c.value});c.continue()}};
    req.onerror=()=>reject(req.error);tx.oncomplete=()=>resolve(items);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Leitura interrompida'));
   });
   for(const {id,blob} of lista){
    if(typeof id!=='string'||!id||!(blob instanceof Blob))throw Error('Registro de mídia inválido.');
    mapa.set(id,blob);
   }
  }catch(err){throw Error('Não foi possível conferir todas as mídias do banco: '+err.message)}
 }
 for(const k of chavesMidiaLocal()){
  const v=localStorage.getItem(k),id=k.slice(FOTO_LOCAL_PREFIX.length);
  if(!v||!id)throw Error('Imagem local incompleta. Backup interrompido.');
  try{mapa.set(id,dataUrlEmBlob(v))}
  catch(err){throw Error('Imagem local inválida: '+id+'. Backup interrompido.')}
 }
 return [...mapa.entries()].map(([id,blob])=>({id,blob}));
}
function blobEmBase64(blob){return new Promise((resolve,reject)=>{
 const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error||new Error('Erro ao ler mídia'));
 reader.readAsDataURL(blob);
});}
function dataUrlEmBlob(s){
 if(typeof s!=='string'||!/^data:[^,]*;base64,/.test(s))throw new Error('Mídia inválida no arquivo de backup');
 const pos=s.indexOf(','),header=s.slice(5,pos),tipo=header.split(';')[0]||'application/octet-stream';
 const bytes=atob(s.slice(pos+1)),parts=[];
 // Partes menores reduzem a pressão de memória ao restaurar vídeos.
 for(let i=0;i<bytes.length;i+=65536){const sub=bytes.slice(i,i+65536),a=new Uint8Array(sub.length);for(let j=0;j<sub.length;j++)a[j]=sub.charCodeAt(j);parts.push(a)}
 return new Blob(parts,{type:tipo});
}
async function gerarObjetoBackup(){
 const armazenamento={};for(const key of chavesDoTreino()){const val=localStorage.getItem(key);if(val!==null)armazenamento[key]=val}
 const fotos=await lerTodasAsMidias(),midias=[];
 let n=0;
 for(const {id,blob} of fotos){
  if(typeof id!=='string'||!(blob instanceof Blob))continue;
  statusBackup(`Preparando mídias: ${++n}/${fotos.length}...`);
  midias.push({id,conteudo:await blobEmBase64(blob)});
 }
 return {formato:BACKUP_FORMATO,versao:BACKUP_VERSAO,geradoEm:new Date().toISOString(),aplicativo:'Meu Treino de Hipertrofia',armazenamento,midias};
}
function baixarObjetoBackup(obj){
 const arquivo=new Blob([JSON.stringify(obj)],{type:'application/json'});
 const nome='backup-meu-treino-'+new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')+'.json';
 const url=URL.createObjectURL(arquivo),a=document.createElement('a');
 a.href=url;a.download=nome;document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),60000);
 return {nome,tamanho:(arquivo.size/1024/1024).toFixed(1)};
}
async function exportarBackup(){
 if(backupEmCurso)return;
 bloquearBackup(true);
 try{
  if(!window.MeuTreinoZip?.criar)throw new Error('Módulo ZIP indisponível. Atualize o aplicativo para carregar os arquivos offline.');
  statusBackup('Reunindo dados e arquivos binários...');
  const armazenamento={};
  for(const key of chavesDoTreino()){
   const val=localStorage.getItem(key);if(val!==null)armazenamento[key]=val;
  }
  const midias=await lerTodasAsMidias();
  const backup=await window.MeuTreinoZip.criar(armazenamento,midias,step=>{
   statusBackup('Preparando ZIP: '+step.done+'/'+step.total+' arquivos...');
  });
  const nome='backup-meu-treino-'+new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')+'.zip';
  const url=URL.createObjectURL(backup.blob),a=document.createElement('a');
  a.href=url;a.download=nome;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),120000);
  statusBackup('✓ Backup ZIP preparado: '+nome+' ('+(backup.blob.size/1048576).toFixed(1)+' MB; '+backup.arquivos+' mídias). Verifique Downloads. O formato ZIP não transforma vídeos em Base64.');
 }catch(err){statusBackup('Não foi possível preparar o ZIP: '+err.message,true)}
 finally{bloquearBackup(false)}
}
async function exportarBackupLegado(){
 if(backupEmCurso)return;
 if(!confirm('O backup JSON legado converte vídeos em Base64 e pode consumir muita memória. Recomenda-se usar o novo backup ZIP. Continuar com JSON?'))return;
 bloquearBackup(true);
 try{
  const obj=await gerarObjetoBackup(),info=baixarObjetoBackup(obj);
  statusBackup('✓ Backup JSON legado preparado: '+info.nome+' ('+info.tamanho+' MB). Confira Downloads.');
 }catch(err){statusBackup('Erro no backup JSON legado: '+err.message,true)}
 finally{bloquearBackup(false)}
}
function conferirObjetoBackup(obj){
 if(!obj||obj.formato!==BACKUP_FORMATO||obj.versao!==BACKUP_VERSAO||!obj.armazenamento||typeof obj.armazenamento!=='object'||Array.isArray(obj.armazenamento)||!Array.isArray(obj.midias))throw new Error('Este arquivo não é um backup compatível do Meu Treino');
 const raw=obj.armazenamento[KEY];
 if(typeof raw!=='string')throw new Error('Backup sem os dados principais do treino');
 const dias=JSON.parse(raw);
 if(!Array.isArray(dias)||!dias.every(d=>d&&typeof d.dia==='string'&&Array.isArray(d.grupos)))throw new Error('A estrutura dos treinos no backup é inválida');
 if(obj.armazenamento[LIBKEY]!==undefined){const b=JSON.parse(obj.armazenamento[LIBKEY]);if(!b||typeof b!=='object'||Array.isArray(b))throw new Error('Biblioteca muscular inválida')}
 for(const [k,v] of Object.entries(obj.armazenamento))if(typeof v!=='string'||![KEY,LIBKEY,PLANO_KEY,CICLO_KEY,'mt3_sessoes_v1','mt3_sessoes_ativas_v1','mt3_recuperacao_v1','mt3_fase_v1','mt3_medidas_v1','mt3_diario_v1','mt3_pesagens_v1'].includes(k)&&!k.startsWith('backup_treino_antes_plano_')&&!k.startsWith('backup_biblioteca_antes_plano_'))throw new Error('Chave inesperada ou inválida no backup');
 const ids=new Set();for(const m of obj.midias){if(!m||typeof m.id!=='string'||ids.has(m.id)||typeof m.conteudo!=='string'||!m.conteudo.startsWith('data:'))throw new Error('Mídia duplicada ou inválida');ids.add(m.id)}
 return dias;
}
async function gravarMidiasBackup(midias){
 if(!midiaSomenteLocal){
  try{
   const db=await bancoFotos();
   await new Promise((resolve,reject)=>{
    const tx=db.transaction(FOTO_STORE,'readwrite'),store=tx.objectStore(FOTO_STORE);
    store.clear();for(const {id,blob} of midias)store.put(blob,id);
    tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error('Falha ao restaurar mídias'));
    tx.onabort=()=>reject(tx.error||new Error('Restauração cancelada pelo navegador'));
   });
   for(const k of chavesMidiaLocal())localStorage.removeItem(k);
   return;
  }catch(err){throw Error('Falha na transação de mídias. Nenhum modo alternativo será aplicado: '+err.message)}
 }
 if('indexedDB' in window)throw Error('Banco de mídias indisponível. Restauração interrompida para preservar os arquivos existentes.');
 // No modo local não é possível restaurar vídeos ou bibliotecas gigantes.
 // Validar e compactar tudo ANTES de apagar os arquivos antigos.
 const preparados=[];
 for(const {id,blob} of midias){
  if(!blob.type.startsWith('image/'))throw new Error('Este backup contém vídeos: não é possível restaurá-los em content://. Abra o app por HTTPS. Nenhum registro foi substituído.');
  preparados.push([FOTO_LOCAL_PREFIX+id,await blobEmBase64(blob)]);
 }
 const soma=preparados.reduce((s,[_k,v])=>s+v.length,0);
 if(soma>4_000_000)throw new Error('O backup tem mais imagens do que este modo local comporta. Abra o aplicativo por HTTPS para restaurar todas as imagens. Nenhum registro foi substituído.');
 const antes=new Map(chavesMidiaLocal().map(k=>[k,localStorage.getItem(k)]));
 try{
  for(const k of antes.keys())localStorage.removeItem(k);
  for(const [k,v] of preparados)localStorage.setItem(k,v);
 }catch(err){
  for(const [k] of preparados)localStorage.removeItem(k);
  for(const [k,v] of antes)try{localStorage.setItem(k,v)}catch(e){console.error('Restauração parcial da mídia antiga',e)}
  throw new Error('Sem espaço para restaurar todas as imagens. Os registros da ficha não foram alterados. '+err.message);
 }
}
async function restaurarBackup(file){
 if(backupEmCurso||!file)return;
 bloquearBackup(true);
 try{
  statusBackup('Identificando e conferindo arquivo...');
  let obj,midias=[];
  const initial=new Uint8Array(await file.slice(0,4).arrayBuffer());
  if(initial.length===4&&initial[0]===0x50&&initial[1]===0x4B&&initial[2]===0x03&&initial[3]===0x04){
   if(!window.MeuTreinoZip?.ler)throw new Error('Leitor ZIP indisponível. Atualize o aplicativo.');
   const pacote=await window.MeuTreinoZip.ler(file,step=>{
    statusBackup('Validando ZIP: '+step.done+'/'+step.total+' mídias...');
   });
   obj=pacote.treino;midias=pacote.midias;
  }else{
   // Backups JSON anteriores continuam válidos, inclusive no Drive.
   obj=JSON.parse(await file.text());
   for(const m of obj.midias||[]){
    statusBackup('Verificando mídias antigas: '+(midias.length+1)+'/'+obj.midias.length+'...');
    midias.push({id:m.id,blob:dataUrlEmBlob(m.conteudo)});
   }
  }
  const novosDias=conferirObjetoBackup(obj);
  const msg=`Este backup contém ${novosDias.length} fichas e ${midias.length} arquivos de mídia.\n\nA restauração SUBSTITUI as fichas, o histórico e as mídias deste navegador.\n\nVocê já exportou seu backup atual?`;
  if(!confirm(msg)){statusBackup('Restauração cancelada. Nenhum dado foi alterado.');return}
  // Mantém referências aos blobs antigos até confirmar também os registros textuais.
  // Caso a importação de dados falhe, tenta recuperar as mídias anteriores.
  const midiasAntes=await lerTodasAsMidias();
  const snapshot={};for(const k of chavesDoTreino())snapshot[k]=localStorage.getItem(k);
  const marcador='backup_antes_restauracao_'+new Date().toISOString().replace(/[:.]/g,'-');
  // A transação de mídia é única: se falhar, o IndexedDB não aplica alteração parcial.
  statusBackup('Restaurando fotos, vídeos e registros...');
  await gravarMidiasBackup(midias);
  try{
   // Substitui exclusivamente as chaves pertencentes a este aplicativo.
   for(const k of chavesDoTreino())localStorage.removeItem(k);
   for(const [k,v] of Object.entries(obj.armazenamento))localStorage.setItem(k,v);
   // Backup textual de emergência após importação bem-sucedida.
   try{localStorage.setItem(marcador,JSON.stringify({anterior:snapshot,geradoEm:new Date().toISOString()}))}
   catch(err){console.warn('Espaço insuficiente para cópia local extra; use seu backup externo.',err)}
  }catch(err){
   // Mesmo se localStorage estiver cheio, tenta recuperar os dados textuais anteriores.
   try{for(const k of chavesDoTreino())localStorage.removeItem(k);for(const [k,v] of Object.entries(snapshot))if(v!==null)localStorage.setItem(k,v)}
   catch(e){console.error('Falha ao restaurar dados locais',e)}
   try{await gravarMidiasBackup(midiasAntes)}
   catch(e){console.error('Falha ao repor imagens/vídeos anteriores',e);
    throw new Error('Falha na recuperação das mídias após erro de gravação. Preserve seu backup original. '+e.message)}
   throw new Error('Não foi possível salvar os registros. Dados e mídias anteriores foram restaurados. '+err.message);
  }
  dados=novosDias;vistaTreino=posicaoAtual();prepararSessoes();zerar();render();exibirHistorico();
  window.dispatchEvent(new Event('meu-treino-restaurado'));
  statusBackup(`✓ Restauração concluída: ${novosDias.length} dias e ${midias.length} mídias. Seus dados anteriores em texto foram preservados no navegador como recuperação de emergência.`);
 }catch(err){statusBackup('Restauração não concluída: '+err.message,true)}
 finally{bloquearBackup(false);$backupArquivo.value=''}
}
$backupExportar.addEventListener('click',exportarBackup);
document.getElementById('exportarBackupLegado')?.addEventListener('click',exportarBackupLegado);
$backupImportar.addEventListener('click',()=>$backupArquivo.click());
$backupArquivo.addEventListener('change',()=>restaurarBackup($backupArquivo.files[0]));

render();exibirHistorico();
// Verificação antecipada para mostrar o aviso antes da primeira imagem.
bancoFotos().catch(()=>{});
