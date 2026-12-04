// Reúne | funções de apoio (texto, moeda, datas)
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brl=n=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(+n||0);
const dt=d=>d?d.split('-').reverse().join('/'):'';
const hojeISO=()=>new Date().toLocaleDateString('sv');
const dias=d=>Math.round((new Date(d+'T00:00:00')-new Date(hojeISO()+'T00:00:00'))/864e5);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);

// Reúne | leitura, escrita e download de CSV
function parseCSV(t){
 t=t.replace(/^\ufeff/,'');const l1=t.split('\n')[0];const sep=(l1.match(/;/g)||[]).length>(l1.match(/,/g)||[]).length?';':',';
 const rows=[];let r=[],c='',q=false;
 for(let i=0;i<t.length;i++){const ch=t[i];
  if(q){if(ch==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=ch}
  else if(ch==='"')q=true; else if(ch===sep){r.push(c);c=''}
  else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;r.push(c);rows.push(r);r=[];c=''} else c+=ch}
 if(c||r.length){r.push(c);rows.push(r)}
 return rows.filter(x=>x.some(v=>v!==''));
}
const toCSV=rows=>'\ufeff'+rows.map(r=>r.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(';')).join('\r\n');
function baixar(nome,texto,tipo='text/csv;charset=utf-8'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([texto],{type:tipo}));a.download=nome;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}

// Reúne | projeto ativo, dados e salvamento (localStorage)
let projetos=[]; try{projetos=JSON.parse(localStorage.getItem('reune-projetos')||'[]')}catch(e){}
const P=projetos.find(p=>p.id===localStorage.getItem('reune-projeto-ativo'));
if(!P){location.replace('criar-projeto.html');throw new Error('Sem projeto ativo')}
const KD='reune-dados-'+P.id;
const D={planilhas:[],clientes:[],financeiro:[],orcamentos:[],rh:[],docs:[],agenda:[],ponto:[],os:[]};
try{Object.assign(D,JSON.parse(localStorage.getItem(KD)||'{}'))}catch(e){}
const salvar=()=>{try{localStorage.setItem(KD,JSON.stringify(D))}catch(e){alert('Não foi possível salvar neste navegador.')}};
const salvarProjetos=()=>localStorage.setItem('reune-projetos',JSON.stringify(projetos));
async function gerarHash(t){if(window.crypto&&crypto.subtle){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}return null}

// Reúne | estado da sessão e permissões
let papel=sessionStorage.getItem('reune-papel'), folhaId=null, busca='';
const ativo=m=>P.modulos.includes(m)&&!(papel==='gerente'&&['rh','financeiro'].includes(m));

// Reúne | base comum dos módulos: lista, formulário, exportação

const SPEC={};   // cada módulo se registra aqui
const ACOES={};  // cada ação de botão (data-a) se registra aqui
const head=(t,a='')=>`<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3"><h1 class="h2 mb-0">${t}</h1><div class="d-flex flex-wrap gap-2">${a}</div></div>`;
const btn=(a,t,x='',cl='btn-outline-reune')=>`<button class="btn ${cl} btn-sm" data-a="${a}" ${x}>${t}</button>`;


function cell(m,r,k){const S=SPEC[m];if(S.fmt&&S.fmt[k])return S.fmt[k](r);const c=(S.campos||[]).find(x=>x.k===k);return c&&c.t==='date'?dt(r[k]):esc(r[k]);}
function vLista(m){
 const S=SPEC[m]; let L=[...D[m]];
 L.sort((a,b)=>chave(S,a).localeCompare(chave(S,b))||(S.ord?S.ord(a).localeCompare(S.ord(b)):0));
 if(FILTRO.mes)L=L.filter(r=>chave(S,r).slice(0,7)===FILTRO.mes);
 const lin=r=>`<tr>${S.col.map(c=>`<td>${cell(m,r,c[0])}</td>`).join('')}<td class="text-end text-nowrap">${S.extra?S.extra(r):''}${btn('edit','Editar',`data-m="${m}" data-id="${r.id}"`)} ${btn('del','Excluir',`data-m="${m}" data-id="${r.id}"`)}</td></tr>`;
 let corpo='';
 if(FILTRO.modo==='nenhum')corpo=L.map(lin).join('');
 else{const G={};L.forEach(r=>{const k=FILTRO.modo==='dia'?chave(S,r):chave(S,r).slice(0,7);(G[k]=G[k]||[]).push(r)});
  corpo=Object.keys(G).sort((a,b)=>!a?1:!b?-1:a.localeCompare(b)).map(k=>`<tr class="grupo"><td colspan="${S.col.length+1}"><b>${k?(FILTRO.modo==='dia'?dt(k):nomeMes(k)):'Sem data'}</b> <span class="text-secondary">· ${G[k].length} registro(s)${S.total?' · '+S.total(G[k]):''}</span></td></tr>`+G[k].map(lin).join('')).join('')}
 return head(S.nome,btn('novo','Novo '+S.item,`data-m="${m}"`,'btn-reune')+btn('csv','Exportar CSV',`data-m="${m}"`)+btn('xlsx','Exportar Excel',`data-m="${m}"`))+barraData()+
 (L.length?`<div class="table-responsive"><table class="table tabela"><thead><tr>${S.col.map(c=>`<th>${c[1]}</th>`).join('')}<th></th></tr></thead><tbody>${corpo}</tbody></table></div>`:`<div class="vazio">${D[m].length?'Nenhum registro neste período.':`Nenhum registro ainda. Clique em "Novo ${S.item}" para começar.`}</div>`);
}
let ctx=null; const modal=()=>bootstrap.Modal.getOrCreateInstance($('#modal'));
function abrirForm(m,id){
 if(m==='orcamentos')return abrirOrc(id);
 const S=SPEC[m],r=id?D[m].find(x=>x.id===id):{}; ctx={m,id};
 $('#mTitulo').textContent=(id?'Editar ':'Novo ')+S.item;
 $('#mCorpo').innerHTML=S.campos.map(c=>{const v=r[c.k]??c.def??'';
  const campo=c.t==='select'?`<select class="form-select" id="f_${c.k}">${c.o.map(o=>`<option ${o===v?'selected':''}>${o}</option>`).join('')}</select>`
   :c.t==='area'?`<textarea class="form-control" id="f_${c.k}" rows="3">${esc(v)}</textarea>`
   :`<input class="form-control" id="f_${c.k}" type="${c.t}" value="${esc(v)}" ${c.t==='number'?'step="0.01" min="0"':''} ${c.lista?`list="dl_${c.k}" autocomplete="off"`:''}>${c.lista?`<datalist id="dl_${c.k}">${D[c.lista].map(x=>`<option value="${esc(x.nome)}">`).join('')}</datalist>`:''}`;
  return `<div class="mb-3"><label class="form-label" for="f_${c.k}">${c.l}</label>${campo}<div class="invalid-feedback">Preencha este campo.</div></div>`}).join('');
 modal().show();
}
$('#mSalvar').onclick=()=>{
 if(ctx.parc)return salvarParcelamento();
 if(ctx.orc)return salvarOrc();
 const {m,id}=ctx,S=SPEC[m],o={};let ok=true;
 S.campos.forEach(c=>{const el=$('#f_'+c.k);o[c.k]=c.t==='number'?(el.value===''?'':+el.value):el.value.trim();const bad=c.req&&!el.value.trim();el.classList.toggle('is-invalid',bad);if(bad)ok=false});
 if(!ok)return;
 if(id)Object.assign(D[m].find(x=>x.id===id),o);else D[m].push({id:uid(),criadoEm:hojeISO(),...(S.aoCriar?S.aoCriar():{}),...o});
 salvar();modal().hide();rota();
};


ACOES.novo=async({m,id,e})=>{
 abrirForm(m);
};
ACOES.edit=async({m,id,e})=>{
 abrirForm(m,id);
};
ACOES.del=async({m,id,e})=>{
 {{const aviso=dependencias(m,id);if(confirm(aviso||'Excluir este registro?')){limparDependentes(m,id);D[m]=D[m].filter(x=>x.id!==id);salvar();rota()}}}
};
ACOES.csv=async({m,id,e})=>{
 {const S=SPEC[m];baixar(`reune-${m}.csv`,toCSV([S.campos.map(c=>c.l),...D[m].map(r=>S.campos.map(c=>r[c.k]))]))}
};

// Reúne | módulo Planilhas
SPEC.planilhas={nome:'Planilhas',cor:'--c-planilhas'};
const num=v=>{v=String(v??'').trim();if(v==='')return null;const n=v.includes(',')?parseFloat(v.replace(/\./g,'').replace(',','.')):Number(v);return isNaN(n)?null:n};
let ordPl={c:-1,d:1},filtroPl='',grafPl=false,ultimaFolha=null,grafPlChart=null,grafCfg={rot:0,val:1,tipo:'Barras'};
const TP=['Texto','Número','Moeda','Data'],CALC=['Nenhum','Soma','Média','Contagem','Mínimo','Máximo'],ehNum=x=>x==='Número'||x==='Moeda';
function garantir(f){
 f.tipos=f.cab.map((_,i)=>(f.tipos||[])[i]||((f.linhas.some(l=>String(l[i]??'').trim()!=='')&&f.linhas.every(l=>String(l[i]??'').trim()===''||num(l[i])!==null))?'Número':'Texto'));
 f.calc=f.cab.map((_,i)=>(f.calc||[])[i]||(ehNum(f.tipos[i])?'Soma':'Nenhum'))}
function ordemPl(f){
 let idx=f.linhas.map((_,i)=>i);const q=filtroPl.trim().toLowerCase();
 if(q)idx=idx.filter(i=>f.linhas[i].some(c=>String(c).toLowerCase().includes(q)));
 if(ordPl.c>=0&&ordPl.c<f.cab.length){const c=ordPl.c,k=i=>{const v=f.linhas[i][c]??'';return ehNum(f.tipos[c])?(num(v)??-Infinity):String(v).toLowerCase()};idx.sort((a,b)=>{const x=k(a),y=k(b);return (x<y?-1:x>y?1:0)*ordPl.d})}
 return idx}
const celula=(f,r,i)=>{const t=f.tipos[i];return `<td><input class="cel" data-r="${r}" data-c="${i}" type="${t==='Data'?'date':'text'}" ${ehNum(t)?'inputmode="decimal"':''} value="${esc(f.linhas[r][i]??'')}"></td>`};
const corpoPl=f=>{const o=ordemPl(f);return o.length?o.map(r=>`<tr>${f.cab.map((_,i)=>celula(f,r,i)).join('')}<td><button class="btn btn-sm" type="button" data-a="fdlinha" data-r="${r}" aria-label="Excluir linha ${r+1}">✕</button></td></tr>`).join(''):`<tr><td colspan="${f.cab.length+1}" class="text-center text-secondary">Nenhuma linha encontrada.</td></tr>`};
function rodape(f){
 const o=ordemPl(f);
 const s=f.cab.map((_,i)=>{const c=f.calc[i];if(!c||c==='Nenhum')return '';const raw=o.map(r=>f.linhas[r][i]);
  if(c==='Contagem')return 'Contagem: '+raw.filter(x=>String(x??'').trim()!=='').length;
  const v=raw.map(num).filter(x=>x!==null);if(!v.length)return '';
  const r=c==='Soma'?v.reduce((a,b)=>a+b,0):c==='Média'?v.reduce((a,b)=>a+b,0)/v.length:c==='Mínimo'?Math.min(...v):Math.max(...v);
  return c+': '+(f.tipos[i]==='Moeda'?brl(r):r.toLocaleString('pt-BR',{maximumFractionDigits:2}))});
 return s.some(x=>x)?`<tfoot><tr>${s.map(x=>`<td class="fw-bold px-3">${x}</td>`).join('')}<td></td></tr></tfoot>`:''}
function repintarPl(){const f=D.planilhas.find(x=>x.id===folhaId);if(!f)return;const tb=$('.planilha');tb.querySelector('tbody').innerHTML=corpoPl(f);tb.querySelector('tfoot')?.remove();tb.insertAdjacentHTML('beforeend',rodape(f));if(grafPl)graficoPl()}
function painelGraf(f){
 const cols=f.cab.map((h,i)=>[i,h||'Coluna '+(i+1)]),nums=cols.filter(([i])=>ehNum(f.tipos[i]));
 if(!nums.length)return '<div class="vazio mb-3">Para gerar um gráfico, defina o tipo <b>Número</b> ou <b>Moeda</b> em uma coluna.</div>';
 if(!nums.some(([i])=>i===+grafCfg.val))grafCfg.val=nums[0][0];
 const o=(op,v)=>op.map(([k,x])=>`<option value="${k}" ${String(k)===String(v)?'selected':''}>${esc(x)}</option>`).join('');
 const s=(id,l,op,v)=>`<div><label class="form-label small mb-1" for="${id}">${l}</label><select class="form-select form-select-sm" id="${id}">${o(op,v)}</select></div>`;
 return `<div class="cx-graf mb-3"><div class="d-flex flex-wrap gap-3 mb-2">${s('plRot','Rótulos',cols,grafCfg.rot)}${s('plVal','Valores',nums,grafCfg.val)}${s('plTipo','Tipo de gráfico',[['Barras','Barras'],['Linhas','Linhas'],['Pizza','Pizza']],grafCfg.tipo)}</div><div class="graf-alt"><canvas id="gPl" role="img" aria-label="Gráfico da planilha"></canvas></div></div>`}
function graficoPl(){
 if(grafPlChart){try{grafPlChart.destroy()}catch(e){}grafPlChart=null}
 const f=D.planilhas.find(x=>x.id===folhaId),cv=document.getElementById('gPl');
 if(!f||!cv||typeof Chart==='undefined')return;
 const r=+grafCfg.rot,v=+grafCfg.val,p=ordemPl(f).map(i=>[String(f.linhas[i][r]??'')||'(vazio)',num(f.linhas[i][v])]).filter(x=>x[1]!==null);
 const css=(n,d)=>{try{return getComputedStyle(document.documentElement).getPropertyValue(n).trim()||d}catch(e){return d}};
 Chart.defaults.color=css('--texto','#1E2430');Chart.defaults.borderColor=css('--borda','#D9DFE7');
 const pizza=grafCfg.tipo==='Pizza',cor=['#2E9E6B','#D98E04','#5B6CD9','#2A8FBF','#E2674F','#8A5CC2','#C2417A','#1F9E8F'];
 grafPlChart=new Chart(cv,{type:pizza?'pie':grafCfg.tipo==='Linhas'?'line':'bar',data:{labels:p.map(x=>x[0]),datasets:[{label:f.cab[v]||'Valores',data:p.map(x=>x[1]),backgroundColor:pizza?p.map((_,i)=>cor[i%cor.length]):cor[0],borderColor:cor[0]}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:pizza,position:'bottom'},tooltip:{callbacks:{label:c=>f.tipos[v]==='Moeda'?brl(c.raw):c.raw.toLocaleString('pt-BR')}}}}})}
function vPlanilhas(){
 const f=D.planilhas.find(x=>x.id===folhaId);
 if(!f){folhaId=null;return head('Planilhas',btn('fnova','Nova planilha','','btn-reune')+`<label class="btn btn-outline-reune btn-sm mb-0">Importar CSV<input type="file" id="fImp" accept=".csv,text/csv" hidden></label>`)+
  (D.planilhas.length?`<div class="row g-3">${D.planilhas.map(p=>`<div class="col-md-6 col-xl-4"><a href="#planilhas" class="kpi" style="--c:var(--c-planilhas)" data-a="fabrir" data-id="${p.id}"><b>${esc(p.nome)}</b>${p.linhas.length} linhas · ${p.cab.length} colunas</a></div>`).join('')}</div>`:'<div class="vazio">Nenhuma planilha ainda. Crie uma ou importe um CSV (no Excel: Salvar como CSV).</div>');}
 if(ultimaFolha!==f.id){ultimaFolha=f.id;ordPl={c:-1,d:1};filtroPl=''}
 garantir(f);
 const ex=btn('fvoltar','Voltar')+btn('flinha','+ Linha')+btn('fcol','+ Coluna')+btn('fmcol','− Coluna')+btn('fgraf',grafPl?'Ocultar gráfico':'Gráfico')+btn('fcsv','Exportar CSV')+btn('fxlsx','Exportar Excel')+btn('fdel','Excluir');
 const sel=(cl,c,op,v,l)=>`<select class="form-select form-select-sm ${cl}" data-c="${c}" aria-label="${l}">${op.map(x=>`<option ${x===v?'selected':''}>${x}</option>`).join('')}</select>`;
 const th=f.cab.map((h,i)=>`<th class="pl-th"><div class="d-flex gap-1"><input class="cel cab" data-c="${i}" value="${esc(h)}" aria-label="Nome da coluna ${i+1}"><button type="button" class="btn btn-sm" data-a="fordem" data-c="${i}" aria-label="Ordenar por ${esc(h)}">${ordPl.c===i?(ordPl.d>0?'▲':'▼'):'↕'}</button></div>${sel('pl-tipo',i,TP,f.tipos[i],'Tipo da coluna')}${sel('pl-calc',i,CALC,f.calc[i],'Cálculo do rodapé')}</th>`).join('');
 return head(esc(f.nome),ex)+`<div class="d-flex flex-wrap gap-2 align-items-center mb-2"><input class="form-control form-control-sm" style="max-width:20rem" id="plBusca" type="search" placeholder="Filtrar linhas…" value="${esc(filtroPl)}" aria-label="Filtrar linhas"><span class="small text-secondary">Em cada coluna: ↕ ordena, depois escolha o tipo e o cálculo do rodapé.</span></div>`+(grafPl?painelGraf(f):'')+
 `<div class="table-responsive"><table class="table planilha"><thead><tr>${th}<th></th></tr></thead><tbody>${corpoPl(f)}</tbody>${rodape(f)}</table></div>`;
}
SPEC.planilhas.vista=vPlanilhas;
ACOES.fnova=async({m,id,e})=>{const f=D.planilhas.find(x=>x.id===folhaId);
 {const n=prompt('Nome da planilha:');if(n&&n.trim()){const p={id:uid(),nome:n.trim(),cab:['Coluna 1','Coluna 2','Coluna 3'],linhas:[['','',''],['','','']]};D.planilhas.push(p);folhaId=p.id;salvar();rota()}}
};
ACOES.fabrir=async({m,id,e})=>{const f=D.planilhas.find(x=>x.id===folhaId);
 {e.preventDefault();folhaId=id;rota()}
};
ACOES.fvoltar=async({m,id,e})=>{const f=D.planilhas.find(x=>x.id===folhaId);
 {folhaId=null;rota()}
};
ACOES.flinha=async({m,id,e})=>{const f=D.planilhas.find(x=>x.id===folhaId);
 {f.linhas.push(f.cab.map(()=>''));salvar();rota()}
};
ACOES.fcol=async({m,id,e})=>{const f=D.planilhas.find(x=>x.id===folhaId);
 {f.cab.push('Coluna '+(f.cab.length+1));f.linhas.forEach(l=>l.push(''));salvar();rota()}
};
ACOES.fcsv=async({m,id,e})=>{const f=D.planilhas.find(x=>x.id===folhaId);
 baixar(`${f.nome}.csv`,toCSV([f.cab,...f.linhas]));
};
ACOES.fdel=async({m,id,e})=>{const f=D.planilhas.find(x=>x.id===folhaId);
 {if(confirm('Excluir esta planilha?')){D.planilhas=D.planilhas.filter(x=>x!==f);folhaId=null;salvar();rota()}}
};

document.addEventListener('change',e=>{
 const el=e.target;
 if(el.classList.contains('cel')){const f=D.planilhas.find(x=>x.id===folhaId);if(el.dataset.r===undefined)f.cab[+el.dataset.c]=el.value;else f.linhas[+el.dataset.r][+el.dataset.c]=el.value;salvar();const tb=el.closest('table');tb.querySelector('tfoot')?.remove();tb.insertAdjacentHTML('beforeend',rodape(f))}
 if(el.id==='fImp'&&el.files[0]){const rd=new FileReader();rd.onload=()=>{const r=parseCSV(String(rd.result));if(!r.length){alert('Arquivo vazio.');return}
  const n=Math.max(...r.map(x=>x.length));const p={id:uid(),nome:el.files[0].name.replace(/\.csv$/i,''),cab:Array.from({length:n},(_,i)=>r[0][i]||'Coluna '+(i+1)),linhas:r.slice(1).map(l=>Array.from({length:n},(_,i)=>l[i]??''))};
  D.planilhas.push(p);folhaId=p.id;salvar();rota()};rd.readAsText(el.files[0])}
});

ACOES.fdlinha=async({e})=>{const f=D.planilhas.find(x=>x.id===folhaId);const r=+e.target.closest('[data-a]').dataset.r;if(confirm('Excluir esta linha?')){f.linhas.splice(r,1);salvar();rota()}};
ACOES.fmcol=async()=>{const f=D.planilhas.find(x=>x.id===folhaId);if(f.cab.length>1&&confirm('Excluir a última coluna e os dados dela?')){f.cab.pop();f.linhas.forEach(l=>l.pop());salvar();rota()}};

ACOES.fordem=async({e})=>{const c=+e.target.closest('[data-a]').dataset.c;if(ordPl.c!==c)ordPl={c,d:1};else if(ordPl.d===1)ordPl.d=-1;else ordPl={c:-1,d:1};rota()};
ACOES.fgraf=async()=>{grafPl=!grafPl;rota()};
document.addEventListener('input',e=>{if(e.target.id==='plBusca'){filtroPl=e.target.value;repintarPl()}});
document.addEventListener('change',e=>{
 const el=e.target,id=el.id;
 if(id==='plRot'||id==='plVal'||id==='plTipo'){if(id==='plRot')grafCfg.rot=+el.value;else if(id==='plVal')grafCfg.val=+el.value;else grafCfg.tipo=el.value;rota();return}
 if(!el.classList||!(el.classList.contains('pl-tipo')||el.classList.contains('pl-calc')))return;
 const f=D.planilhas.find(x=>x.id===folhaId),c=+el.dataset.c;
 if(el.classList.contains('pl-tipo')){f.tipos[c]=el.value;if(ehNum(el.value)&&f.calc[c]==='Nenhum')f.calc[c]='Soma';if(!ehNum(el.value)&&['Soma','Média','Mínimo','Máximo'].includes(f.calc[c]))f.calc[c]='Nenhum'}else f.calc[c]=el.value;
 salvar();rota()});

// Reúne | módulo Clientes
SPEC.clientes={nome:'Clientes',item:'cliente',cor:'--c-clientes',
 campos:[{k:'nome',l:'Nome ou razão social',t:'text',req:1},{k:'tipo',l:'Tipo',t:'select',o:['Pessoa física','Empresa','Fornecedor']},{k:'documento',l:'CPF ou CNPJ',t:'text'},{k:'telefone',l:'Telefone / WhatsApp',t:'text'},{k:'email',l:'E-mail',t:'email'},{k:'cidade',l:'Cidade',t:'text'},{k:'obs',l:'Observações',t:'area'}],
 col:[['nome','Nome'],['tipo','Tipo'],['telefone','Telefone'],['email','E-mail'],['historico','Orçamentos']]};
SPEC.clientes.fmt={historico:r=>{const o=D.orcamentos.filter(x=>String(x.cliente||'').trim().toLowerCase()===String(r.nome||'').trim().toLowerCase());if(!o.length)return '—';const ap=o.filter(x=>x.status==='Aprovado').reduce((s,x)=>s+totalOrc(x),0);return `${o.length} (${brl(ap)} aprovado)`}};
SPEC.clientes.extra=r=>{const d=String(r.telefone||'').replace(/\D/g,'');return d.length>=10?`<a class="btn btn-outline-reune btn-sm" href="https://wa.me/${d.length<=11?'55'+d:d}" target="_blank" rel="noopener">WhatsApp</a> `:''};

// Reúne | módulo Financeiro
SPEC.financeiro={nome:'Financeiro',item:'lançamento',cor:'--c-financeiro',ord:r=>r.vencimento||'',
 campos:[{k:'tipo',l:'Tipo',t:'select',o:['A receber','A pagar']},{k:'descricao',l:'Descrição',t:'text',req:1},{k:'cliente',l:'Cliente ou fornecedor',t:'text',lista:'clientes'},{k:'valor',l:'Valor (R$)',t:'number',req:1},{k:'vencimento',l:'Vencimento',t:'date',req:1},{k:'status',l:'Situação',t:'select',o:['Pendente','Pago']},{k:'repete',l:'Repete',t:'select',o:['Não','Todo mês']},{k:'multa',l:'Multa por atraso (%)',t:'number'},{k:'mora',l:'Juros de mora (% ao mês)',t:'number'}],
 col:[['vencimento','Vencimento'],['descricao','Descrição'],['cliente','Cliente / fornecedor'],['tipo','Tipo'],['valor','Valor'],['status','Situação']]};
const atual=r=>{const v=+r.valor||0;if(r.status==='Pago'||!r.vencimento)return v;const d=-dias(r.vencimento);return d>0?v*(1+(+r.multa||0)/100+(+r.mora||0)/100*(d/30)):v};
SPEC.financeiro.fmt={
 valor:r=>{const b=r.tipo==='A pagar'?`<span class="text-danger">− ${brl(r.valor)}</span>`:`<span class="text-success">${brl(r.valor)}</span>`,a=atual(r);return a>(+r.valor||0)+0.004?b+`<small class="d-block text-warning">Atualizado: ${brl(a)}</small>`:b},
 status:r=>r.status==='Pago'?'<span class="badge text-bg-success">Pago</span>':(r.vencimento&&dias(r.vencimento)<0?'<span class="badge text-bg-danger">Atrasado</span>':'<span class="badge text-bg-secondary">Pendente</span>')};
SPEC.financeiro.extra=r=>r.status==='Pago'?'':btn('pagar',r.tipo==='A pagar'?'Pagar':'Receber',`data-id="${r.id}"`)+' ';
SPEC.financeiro.avisos=()=>D.financeiro.filter(x=>x.status!=='Pago'&&x.vencimento&&dias(x.vencimento)<=7).map(x=>{const n=dias(x.vencimento);return {t:`${x.tipo==='A pagar'?'Pagar':'Receber'} ${brl(x.valor)}: ${x.descricao} (${n<0?'atrasado':n===0?'vence hoje':'vence em '+n+' dia(s)'})`,m:'financeiro',b:n<0?'#dc3545':'#D98E04'}});
function resumoFin(){
 const h=hojeISO(),pend=D.financeiro.filter(x=>x.status!=='Pago'),soma=l=>l.reduce((s,x)=>s+(+x.valor||0),0);
 const rec=pend.filter(x=>x.tipo==='A receber'),pag=pend.filter(x=>x.tipo==='A pagar'),atr=pend.filter(x=>x.vencimento&&x.vencimento<h);
 const card=(t,v,c,s)=>`<div class="col-6 col-lg-3"><div class="kpi" style="--c:${c}"><b style="font-size:1.5rem">${v}</b>${t}<small class="d-block text-secondary">${s}</small></div></div>`;
 return `<div class="row g-3 mb-4">${card('A receber',brl(soma(rec)),'var(--c-planilhas)',rec.length+' em aberto')}${card('A pagar',brl(soma(pag)),'var(--c-agenda)',pag.length+' em aberto')}${card('Saldo previsto',brl(soma(rec)-soma(pag)),'var(--c-docs)','a receber menos a pagar')}${card('Em atraso',brl(soma(atr)),'#dc3545',atr.length+' conta(s)')}</div>`}
let finAba='lancamentos';
const mais=(iso,tp,k)=>{const [y,m,d]=iso.split('-').map(Number);if(tp!=='Mensal')return new Date(y,m-1,d+k*(tp==='Semanal'?7:15)).toLocaleDateString('sv');const a=new Date(y,m-1+k,1),u=new Date(a.getFullYear(),a.getMonth()+1,0).getDate();return new Date(a.getFullYear(),a.getMonth(),Math.min(d,u)).toLocaleDateString('sv')};
function gerarParcelas(o){
 const n=Math.floor(o.n),ent=o.entrada,base=(o.total-ent)/n,i=o.taxa/100,g=uid(),L=[];
 if(ent>0)L.push({p:'Entrada',v:ent,d:o.primeiro});
 for(let k=1;k<=n;k++){let v=base;if(o.juros&&k>=o.apartir){const e=k-o.apartir+1;v=o.tipoJuros==='Simples'?base*(1+i*e):base*Math.pow(1+i,e)}
  L.push({p:k+'/'+n,v:Math.round(v*100)/100,d:mais(o.primeiro,o.intervalo,ent>0?k:k-1)})}
 if(!o.juros){const s=L.reduce((a,x)=>a+x.v,0);L[L.length-1].v=Math.round((L[L.length-1].v+o.total-s)*100)/100}
 return L.map(x=>({id:uid(),grupo:g,gdesc:o.descricao,tipo:o.tipo,descricao:o.descricao+' ('+x.p+')',cliente:o.cliente,valor:x.v,vencimento:x.d,status:'Pendente',multa:o.multa,mora:o.mora,parcela:x.p,juros:o.juros?`${o.tipoJuros} ${o.taxa}% a.m. a partir da parcela ${o.apartir}`:'Sem juros'}))}
function vParcelas(){
 const G={};D.financeiro.filter(x=>x.grupo).forEach(x=>(G[x.grupo]=G[x.grupo]||[]).push(x));const gs=Object.values(G);
 return gs.length?gs.map(l=>{l.sort((a,b)=>a.vencimento.localeCompare(b.vencimento));const t=l.reduce((s,x)=>s+(+x.valor||0),0),pg=l.filter(x=>x.status==='Pago').length,r=l[0];
  return `<div class="modulo mb-3" style="--c:var(--c-financeiro)"><h3 class="h5">${esc(r.gdesc)}</h3><p class="mb-2">${esc(r.tipo)} · ${esc(r.cliente||'sem cliente')} · total ${brl(t)} · ${esc(r.juros)} · ${pg}/${l.length} pagas</p><div class="table-responsive"><table class="table tabela mb-0"><thead><tr><th>Parcela</th><th>Vencimento</th><th>Valor</th><th>Situação</th><th></th></tr></thead><tbody>${l.map(x=>`<tr><td>${esc(x.parcela)}</td><td>${dt(x.vencimento)}</td><td>${cell('financeiro',x,'valor')}</td><td>${cell('financeiro',x,'status')}</td><td class="text-end">${SPEC.financeiro.extra(x)}</td></tr>`).join('')}</tbody></table></div></div>`}).join(''):'<div class="vazio">Nenhum parcelamento ainda. Clique em "Novo parcelamento".</div>'}
SPEC.financeiro.vista=()=>{
 const tabs=`<ul class="nav nav-tabs mb-3"><li class="nav-item"><button class="nav-link ${finAba==='lancamentos'?'active':''}" data-a="faba" data-aba="lancamentos">Lançamentos</button></li><li class="nav-item"><button class="nav-link ${finAba==='parcelas'?'active':''}" data-a="faba" data-aba="parcelas">Parcelas</button></li><li class="ms-auto">${btn('parcelar','Novo parcelamento')}</li></ul>`;
 if(finAba==='parcelas')return head('Financeiro')+tabs+resumoFin()+vParcelas();
 const l=vLista('financeiro'),i=l.indexOf('</div></div>')+12;return l.slice(0,i)+tabs+resumoFin()+l.slice(i)};
ACOES.faba=async({e})=>{finAba=e.target.closest('[data-a]').dataset.aba;rota()};
ACOES.parcelar=async()=>{
 ctx={parc:true};$('#mTitulo').textContent='Novo parcelamento';
 const f=(id,l,inp)=>`<div class="col-md-6"><label class="form-label" for="p_${id}">${l}</label>${inp}</div>`;
 const sel=(id,o)=>`<select class="form-select" id="p_${id}">${o.map(x=>`<option>${x}</option>`).join('')}</select>`;
 const num=(id,v,st='0.01',mn='0')=>`<input class="form-control" id="p_${id}" type="number" step="${st}" min="${mn}" value="${v}">`;
 $('#mCorpo').innerHTML='<div class="row g-3">'+f('tipo','Tipo',sel('tipo',['A receber','A pagar']))+f('descricao','Descrição','<input class="form-control" id="p_descricao" maxlength="80">')+
  f('cliente','Cliente ou fornecedor',`<input class="form-control" id="p_cliente" list="dl_p" autocomplete="off"><datalist id="dl_p">${D.clientes.map(x=>`<option value="${esc(x.nome)}">`).join('')}</datalist>`)+
  f('total','Valor total (R$)',num('total',''))+f('entrada','Entrada (R$)',num('entrada',0))+f('n','Número de parcelas',num('n',2,'1','1'))+f('intervalo','Intervalo',sel('intervalo',['Mensal','Quinzenal','Semanal']))+
  f('primeiro','Primeiro vencimento','<input class="form-control" id="p_primeiro" type="date">')+f('juros','Juros nas parcelas',sel('juros',['Sem juros','Com juros']))+
  f('tipoJuros','Tipo de juros',sel('tipoJuros',['Compostos','Simples']))+f('taxa','Juros (% ao mês)',num('taxa',0))+f('apartir','Juros a partir da parcela nº',num('apartir',1,'1','1'))+
  f('multa','Multa por atraso (%)',num('multa',2))+f('mora','Juros de mora (% ao mês)',num('mora',1))+'</div><div class="text-danger small mt-2" id="p_erro" role="alert"></div>';
 modal().show()};
function salvarParcelamento(){
 const v=id=>$('#p_'+id).value.trim(),n=id=>+v(id)||0;
 const o={tipo:v('tipo'),descricao:v('descricao'),cliente:v('cliente'),total:n('total'),entrada:n('entrada'),n:n('n'),intervalo:v('intervalo'),primeiro:v('primeiro'),juros:v('juros')==='Com juros',tipoJuros:v('tipoJuros'),taxa:n('taxa'),apartir:n('apartir')||1,multa:n('multa'),mora:n('mora')};
 const e=!o.descricao?'Informe a descrição.':o.total<=0?'Informe o valor total.':o.entrada>=o.total?'A entrada precisa ser menor que o valor total.':(o.n<1||o.n>360)?'Use de 1 a 360 parcelas.':!o.primeiro?'Informe o primeiro vencimento.':(o.juros&&o.apartir>o.n)?'A parcela inicial dos juros não pode passar do número de parcelas.':'';
 if(e){$('#p_erro').textContent=e;return}
 D.financeiro.push(...gerarParcelas(o));salvar();modal().hide();finAba='parcelas';rota()}
ACOES.pagar=async({id})=>{const r=D.financeiro.find(x=>x.id===id);r.status='Pago';r.pagoEm=hojeISO();salvar();rota()};
ACOES.cobrar=async({id})=>{
 const o=D.orcamentos.find(x=>x.id===id);
 if(D.financeiro.some(f=>f.orcId===id)){alert('Este orçamento já virou uma conta a receber.');return}
 const v=new Date();v.setDate(v.getDate()+30);
 D.financeiro.push({id:uid(),orcId:id,tipo:'A receber',descricao:'Orçamento: '+o.servico,cliente:o.cliente,valor:totalOrc(o),vencimento:v.toLocaleDateString('sv'),status:'Pendente'});
 salvar();alert('Conta a receber criada no Financeiro, com vencimento em 30 dias. Ajuste a data lá, se precisar.');rota()};

// Reúne | módulo Orçamentos
SPEC.orcamentos={nome:'Orçamentos',item:'orçamento',cor:'--c-orcamentos',
  campos:[{k:'cliente',l:'Cliente',t:'text',req:1,lista:'clientes'},{k:'servico',l:'Serviço',t:'text',req:1},{k:'qtd',l:'Quantidade',t:'number',def:1},{k:'valor',l:'Valor unitário (R$)',t:'number'},{k:'status',l:'Status',t:'select',o:['Novo','Em análise','Aprovado','Recusado']}],
  col:[['cliente','Cliente'],['servico','Serviço'],['total','Total'],['status','Status']]};
SPEC.orcamentos.fmt={total:r=>brl(totalOrc(r)),num:r=>numOrc(r)};
SPEC.orcamentos.col=[['num','Nº'],['cliente','Cliente'],['servico','Serviço'],['total','Total'],['status','Situação']];
SPEC.orcamentos.campos=[{k:'num',l:'Nº',t:'text'},{k:'cliente',l:'Cliente',t:'text'},{k:'servico',l:'Serviço',t:'text'},{k:'desconto',l:'Desconto (R$)',t:'number'},{k:'status',l:'Situação',t:'text'},{k:'validade',l:'Validade',t:'date'},{k:'inicio',l:'Início previsto',t:'date'},{k:'termino',l:'Término previsto',t:'date'},{k:'local',l:'Local',t:'text'},{k:'pagamento',l:'Pagamento',t:'text'},{k:'condPag',l:'Condições',t:'text'},{k:'garantia',l:'Garantia',t:'text'},{k:'responsavel',l:'Responsável',t:'text'}];
SPEC.orcamentos.total=l=>brl(l.reduce((s,x)=>s+totalOrc(x),0));

// ===== Orçamento completo: itens, prazos, pagamento e dados legais =====
const TIPOS_ITEM=['Mão de obra','Material','Equipamento','Outro'];
const itensOrc=o=>o.itens&&o.itens.length?o.itens:((o.servico||o.valor)?[{desc:o.servico||'',tipo:'Mão de obra',un:'un',qtd:o.qtd||1,valor:o.valor||0}]:[]);
const subOrc=o=>itensOrc(o).reduce((s,i)=>s+(+i.qtd||0)*(+i.valor||0),0);
function totalOrc(o){return Math.max(0,subOrc(o)-(+o.desconto||0))}
const numOrc=o=>o.num?String(o.num).padStart(4,'0'):'—';
const proxNum=()=>Math.max(0,...D.orcamentos.map(x=>+x.num||0))+1;
const orcLinha=i=>`<tr><td><input class="form-control form-control-sm i-desc" value="${esc(i.desc)}" aria-label="Descrição"></td><td><select class="form-select form-select-sm i-tipo" aria-label="Tipo">${TIPOS_ITEM.map(x=>`<option ${x===i.tipo?'selected':''}>${x}</option>`).join('')}</select></td><td style="width:4.5rem"><input class="form-control form-control-sm i-un" value="${esc(i.un||'un')}" aria-label="Unidade"></td><td style="width:5.5rem"><input class="form-control form-control-sm i-qtd" type="number" min="0" step="0.01" value="${i.qtd??1}" aria-label="Quantidade"></td><td style="width:7.5rem"><input class="form-control form-control-sm i-valor" type="number" min="0" step="0.01" value="${i.valor??''}" aria-label="Valor unitário"></td><td><button type="button" class="btn btn-sm" data-a="orm" aria-label="Remover item">✕</button></td></tr>`;
const lerItens=()=>$$('#orcItens tr').map(tr=>({desc:$('.i-desc',tr).value.trim(),tipo:$('.i-tipo',tr).value,un:$('.i-un',tr).value.trim()||'un',qtd:+$('.i-qtd',tr).value||0,valor:+$('.i-valor',tr).value||0}));
function orcTotal(){const s=lerItens().reduce((a,i)=>a+i.qtd*i.valor,0);$('#o_total').textContent=brl(Math.max(0,s-(+$('#o_desconto').value||0)))}
function abrirOrc(id){
 const o=id?{...D.orcamentos.find(x=>x.id===id)}:{status:'Novo',pagamento:'À vista',validade:new Date(Date.now()+10*864e5).toLocaleDateString('sv')};
 ctx={orc:true,id};$('#mTitulo').textContent=id?'Editar orçamento Nº '+numOrc(o):'Novo orçamento';
 $('#modal .modal-dialog').classList.add('modal-lg');
 const it=[...itensOrc(o)];if(!it.length)it.push({tipo:'Mão de obra',un:'un',qtd:1});
 const F=(i,l,c,col='col-md-6')=>`<div class="${col}"><label class="form-label" for="o_${i}">${l}</label>${c}</div>`;
 const I=(i,v='',t='text',x='')=>`<input class="form-control" id="o_${i}" type="${t}" value="${esc(v)}" ${x}>`;
 const S2=(i,op,v)=>`<select class="form-select" id="o_${i}">${op.map(x=>`<option ${x===v?'selected':''}>${x}</option>`).join('')}</select>`;
 $('#mCorpo').innerHTML=(o.aprovacao?bannerAprov(o):'')+'<div class="row g-3">'+
  F('cliente','Cliente',I('cliente',o.cliente,'text','list="dl_oc" autocomplete="off"')+`<datalist id="dl_oc">${D.clientes.map(x=>`<option value="${esc(x.nome)}">`).join('')}</datalist>`)+F('servico','Título do serviço',I('servico',o.servico))+
  F('local','Local do serviço',I('local',o.local))+F('responsavel','Responsável pelo orçamento',I('responsavel',o.responsavel))+
  `<div class="col-12"><span class="form-label d-block">Itens (mão de obra, materiais e equipamentos)</span><div class="table-responsive"><table class="table table-sm"><thead><tr><th>Descrição</th><th>Tipo</th><th>Un.</th><th>Qtd.</th><th>Valor unit. (R$)</th><th></th></tr></thead><tbody id="orcItens">${it.map(orcLinha).join('')}</tbody></table></div>${btn('oitem','+ Adicionar item')}</div>`+
  F('desconto','Desconto (R$)',I('desconto',o.desconto||0,'number','step="0.01" min="0"'))+'<div class="col-md-6"><span class="form-label d-block">Total</span><b class="fs-4" id="o_total"></b></div>'+
  F('validade','Validade da proposta',I('validade',o.validade,'date'))+F('status','Situação',S2('status',o.aprovacao?['Aprovado','Recusado']:['Novo','Em análise','Aprovado','Recusado'],o.status))+
  aprovHtml(o)+F('inicio','Início previsto',I('inicio',o.inicio,'date'))+F('termino','Término previsto',I('termino',o.termino,'date'))+
  F('pagamento','Forma de pagamento',S2('pagamento',['À vista','Parcelado','Entrada + saldo','Outra'],o.pagamento))+F('condPag','Condições (prazos, parcelas, juros)',I('condPag',o.condPag))+
  F('garantia','Garantia',I('garantia',o.garantia),'col-12')+F('obs','Observações',`<textarea class="form-control" id="o_obs" rows="3">${esc(o.obs)}</textarea>`,'col-12')+
  '</div><div class="text-danger small mt-2" id="o_erro" role="alert"></div>';
 if(o.aprovacao){$$('#mCorpo input,#mCorpo select,#mCorpo textarea').forEach(el=>{if(el.id!=='o_obs'&&el.id!=='o_status')el.disabled=true});$$('#mCorpo [data-a="oitem"],#mCorpo [data-a="orm"]').forEach(b=>b.hidden=true)}
 orcTotal();modal().show()}
function salvarOrc0(){
 const v=i=>$('#o_'+i).value.trim(),itens=lerItens().filter(x=>x.desc||x.valor),err=$('#o_erro');
 const e=!v('cliente')?'Informe o cliente.':!v('servico')?'Informe o título do serviço.':!itens.length?'Adicione pelo menos um item.':itens.some(x=>!x.desc)?'Todos os itens precisam de descrição.':(v('inicio')&&v('termino')&&v('termino')<v('inicio'))?'O término não pode ser antes do início.':'';
 if(e){err.textContent=e;return}
 const d={cliente:v('cliente'),servico:v('servico'),local:v('local'),responsavel:v('responsavel'),itens,desconto:+v('desconto')||0,validade:v('validade'),status:v('status'),inicio:v('inicio'),termino:v('termino'),pagamento:v('pagamento'),condPag:v('condPag'),garantia:v('garantia'),obs:v('obs')};
 if(ctx.id){const r=D.orcamentos.find(x=>x.id===ctx.id);Object.assign(r,d);delete r.qtd;delete r.valor;if(!r.num)r.num=proxNum()}
 else D.orcamentos.push({id:uid(),num:proxNum(),criadoEm:hojeISO(),...d});
 salvar();modal().hide();rota()}
ACOES.oitem=async()=>{$('#orcItens').insertAdjacentHTML('beforeend',orcLinha({tipo:'Mão de obra',un:'un',qtd:1}))};
ACOES.orm=async({e})=>{e.target.closest('tr').remove();orcTotal()};
document.addEventListener('input',e=>{if(e.target.closest&&(e.target.closest('#orcItens')||e.target.id==='o_desconto'))orcTotal()});
SPEC.orcamentos.extra=r=>btn('pdf','PDF',`data-id="${r.id}"`)+' '+(r.status==='Aprovado'&&ativo('financeiro')?btn('cobrar','Cobrar',`data-id="${r.id}"`)+' ':'')+(r.status==='Aprovado'&&ativo('os')&&!D.os.some(x=>x.orcId===r.id)?btn('gerarOS','Gerar OS',`data-id="${r.id}"`)+' ':'')+(r.status==='Aprovado'&&r.aprovacao?btn('aditivo','Aditivo',`data-id="${r.id}"`)+' ':'');
SPEC.orcamentos.avisos=()=>{const p=D.orcamentos.filter(o=>['Novo','Em análise'].includes(o.status)).length;return p?[{t:`${p} orçamento(s) aguardando resposta`,m:'orcamentos',b:'#D98E04'}]:[]};
function pdf(id){
 const o=D.orcamentos.find(x=>x.id===id),w=window.open('','_blank');
 if(!w){alert('Permita pop-ups para gerar o PDF.');return}
 const c=D.clientes.find(x=>x.nome.trim().toLowerCase()===String(o.cliente).trim().toLowerCase())||{},it=itensOrc(o);
 const logo=P.logo&&/^data:image\/(png|jpeg);base64,/.test(P.logo)?`<img src="${P.logo}" alt="" style="max-height:70px">`:'';
 const lin=(l,v)=>v?`<p><b>${l}:</b> ${esc(v)}</p>`:'';
 const sec=tp=>{const l=it.filter(x=>x.tipo===tp);return l.length?`<tr class="t"><td colspan="5">${tp}</td></tr>`+l.map(x=>`<tr><td>${esc(x.desc)}</td><td>${esc(x.un)}</td><td>${x.qtd}</td><td>${brl(x.valor)}</td><td>${brl(x.qtd*x.valor)}</td></tr>`).join(''):''};
 w.document.write(`<!doctype html><meta charset="utf-8"><title>Orçamento ${numOrc(o)}</title><style>body{font:15px system-ui,sans-serif;margin:2.5rem;color:#1E2430}h1{color:#1F3A5F;margin:.2rem 0}table{width:100%;border-collapse:collapse;margin:1rem 0}td,th{border-bottom:1px solid #ccc;padding:.45rem;text-align:left}.t td{background:#eef1f5;font-weight:700}.d{text-align:right}p{margin:.2rem 0}.ass{display:flex;gap:3rem;margin-top:4rem}.ass div{flex:1;border-top:1px solid #333;padding-top:.3rem;text-align:center}</style>
 <div style="display:flex;justify-content:space-between;gap:1rem">${logo}<div style="text-align:right"><b>${esc(P.empresa)}</b>${P.fantasia?' ('+esc(P.fantasia)+')':''}<br>${P.documento?'CNPJ/CPF: '+esc(P.documento)+'<br>':''}${esc(P.endereco||'')}<br>${esc(P.telefone||'')} ${esc(P.email||'')}</div></div>
 <h1>Orçamento Nº ${numOrc(o)}</h1><p>Emitido em ${dt(o.criadoEm||hojeISO())} · Válido até ${o.validade?dt(o.validade):'—'} · Situação: ${esc(o.status)}</p>${o.aprovacao?`<p><b>Aprovado em</b> ${dtHora(o.aprovacao.quando)} por ${esc(o.aprovacao.porQuem)} (${esc(o.aprovacao.meio)}). Registrado por ${esc(o.aprovacao.registradoPor)}.</p>`:''}<hr>
 <p><b>Cliente:</b> ${esc(o.cliente)}${c.documento?' · CPF/CNPJ: '+esc(c.documento):''}${c.telefone?' · '+esc(c.telefone):''}</p>${lin('Serviço',o.servico)}${lin('Local',o.local)}
 <table><tr><th>Descrição</th><th>Un.</th><th>Qtd.</th><th>Unitário</th><th>Total</th></tr>${TIPOS_ITEM.map(sec).join('')}</table>
 <p class="d">Subtotal: ${brl(subOrc(o))}</p>${o.desconto?`<p class="d">Desconto: − ${brl(o.desconto)}</p>`:''}<h2 class="d">Total: ${brl(totalOrc(o))}</h2>
 ${lin('Início previsto',o.inicio?dt(o.inicio):'')}${lin('Término previsto',o.termino?dt(o.termino):'')}${lin('Pagamento',[o.pagamento,o.condPag].filter(Boolean).join(' · '))}${lin('Garantia',o.garantia)}${lin('Observações',o.obs)}
 <p style="margin-top:1.5rem;font-size:.85rem;color:#555">Orçamento prévio: valores e prazos valem até a data de validade. A execução depende da aprovação do cliente.</p>
 <div class="ass"><div>${esc(o.responsavel||P.empresa)}</div><div>${esc(o.cliente)} (aceite)</div></div><script>onload=()=>print()<\/script>`);
 w.document.close();
}


ACOES.pdf=({id})=>pdf(id);

// Reúne | módulo Funcionários e RH
SPEC.rh={nome:'Funcionários e RH',item:'funcionário',cor:'--c-rh',
  campos:[{k:'nome',l:'Nome',t:'text',req:1},{k:'cargo',l:'Cargo',t:'text'},{k:'admissao',l:'Admissão',t:'date'},{k:'salario',l:'Salário (R$)',t:'number'},{k:'jornada',l:'Jornada diária (horas)',t:'number'},{k:'feriasIni',l:'Início das férias',t:'date'},{k:'feriasFim',l:'Fim das férias',t:'date'},{k:'obs',l:'Atestados, contratos e observações',t:'area'}],
  col:[['nome','Nome'],['cargo','Cargo'],['admissao','Admissão'],['salario','Salário'],['ferias','Férias']]};
SPEC.rh.fmt={salario:r=>r.salario===''||r.salario==null?'':brl(r.salario),ferias:r=>r.feriasIni?dt(r.feriasIni)+(r.feriasFim?' a '+dt(r.feriasFim):''):''};
SPEC.rh.avisos=()=>D.rh.filter(f=>{if(!f.feriasIni)return false;const n=dias(f.feriasIni);return n>=0&&n<=30}).map(f=>({t:`Férias de ${f.nome} começam em ${dias(f.feriasIni)} dia(s)`,m:'rh',b:'#5B6CD9'}));

// Reúne | ponto dos funcionários (aba dentro de Funcionários e RH)
let rhAba='func',pontoFunc='',pontoMes=hojeISO().slice(0,7);
const DIAS=['dom','seg','ter','qua','qui','sex','sáb'];
const minH=h=>{if(!h)return null;const [a,b]=h.split(':').map(Number);return a*60+b};
const fmtH=m=>(m<0?'-':'')+String(Math.floor(Math.abs(m)/60)).padStart(2,'0')+':'+String(Math.abs(m)%60).padStart(2,'0');
function trab(r){const e=minH(r.entrada),s=minH(r.saida);if(e==null||s==null||s<e)return null;const iv=(r.intervalo===undefined||r.intervalo==='')?60:+r.intervalo;return Math.max(0,s-e-iv)}
function linhaPonto(f,iso){const r=D.ponto.find(x=>x.func===f.id&&x.data===iso)||{},t=trab(r),wd=new Date(iso+'T00:00:00').getDay(),base=(wd===0||wd===6)?0:Math.round((+f.jornada||8)*60);return {r,t,base,saldo:t==null?null:t-base}}
const diasMes=m=>{const [y,mm]=m.split('-').map(Number);return [...Array(new Date(y,mm,0).getDate())].map((_,i)=>`${m}-${String(i+1).padStart(2,'0')}`)};
function resumoPonto(f){
 let tot=0,dias=0,saldo=0,sem=0;const h=hojeISO();
 diasMes(pontoMes).forEach(iso=>{const x=linhaPonto(f,iso);if(x.t!=null){tot+=x.t;dias++;saldo+=x.saldo}else if(x.base>0&&iso<=h&&!x.r.entrada&&!x.r.saida)sem++});
 const k=(v,l,c)=>`<div class="col-6 col-lg-3"><div class="kpi" style="--c:${c}"><b style="font-size:1.5rem">${v}</b>${l}</div></div>`;
 return `<div class="row g-3 mb-3">${k(fmtH(tot),'Horas trabalhadas','var(--c-rh)')}${k(dias,'Dias trabalhados','var(--c-planilhas)')}${k((saldo>0?'+':'')+fmtH(saldo),'Saldo do mês (horas extras ou devidas)','var(--c-docs)')}${k(sem,'Dias úteis sem registro (feriados não considerados)','var(--c-agenda)')}</div>`}
function vPonto(){
 if(!D.rh.length)return '<div class="vazio">Cadastre um funcionário na aba Funcionários para usar o ponto.</div>';
 if(!D.rh.some(x=>x.id===pontoFunc))pontoFunc=D.rh[0].id;
 const f=D.rh.find(x=>x.id===pontoFunc);
 const linhas=diasMes(pontoMes).map(iso=>{const x=linhaPonto(f,iso),wd=new Date(iso+'T00:00:00').getDay(),d=iso.slice(8),inp=(k,tp,v,ex='')=>`<td><input class="form-control form-control-sm pt-in" type="${tp}" data-k="${k}" data-d="${iso}" value="${esc(v??'')}" ${ex} aria-label="${k} dia ${d}"></td>`;
  return `<tr data-d="${iso}" class="${wd===0||wd===6?'fds':''}"><td>${d} <span class="text-secondary">${DIAS[wd]}</span></td>${inp('entrada','time',x.r.entrada)}${inp('saida','time',x.r.saida)}${inp('intervalo','number',x.r.intervalo??60,'min="0" max="600" step="5"')}<td class="pt-trab">${x.t==null?'—':fmtH(x.t)}</td><td class="pt-saldo">${x.saldo==null?'—':fmtH(x.saldo)}</td></tr>`}).join('');
 return `<div class="d-flex flex-wrap align-items-end gap-3 mb-3"><div><label class="form-label small mb-1" for="ptFunc">Funcionário</label><select class="form-select form-select-sm" id="ptFunc">${D.rh.map(x=>`<option value="${esc(x.id)}" ${x.id===pontoFunc?'selected':''}>${esc(x.nome)}</option>`).join('')}</select></div><div><label class="form-label small mb-1" for="ptMes">Mês</label><input class="form-control form-control-sm" id="ptMes" type="month" value="${pontoMes}"></div>${btn('bater','Bater ponto agora','','btn-reune')}${btn('ptcsv','Exportar espelho (CSV)')}</div>
 <p class="small text-secondary">Jornada de ${esc(f.jornada||8)}h por dia útil (altere em Editar funcionário). O intervalo padrão é de 60 minutos. Turnos que viram a noite ainda não são calculados.</p><div class="alert alert-warning small"><b>Controle interno de horas.</b> Este espelho não substitui um sistema de registro de ponto que atenda à Portaria MTP 671/2021 (comprovante ao trabalhador, arquivo de jornada e certificação). Confirme com seu contador.</div><div id="ptResumo">${resumoPonto(f)}</div>
 <div class="table-responsive"><table class="table tabela"><thead><tr><th>Dia</th><th>Entrada</th><th>Saída</th><th>Intervalo (min)</th><th>Trabalhado</th><th>Saldo</th></tr></thead><tbody>${linhas}</tbody></table></div>`}
SPEC.rh.vista=()=>{
 const tabs=`<ul class="nav nav-tabs mb-3"><li class="nav-item"><button class="nav-link ${rhAba==='func'?'active':''}" data-a="raba" data-aba="func">Funcionários</button></li><li class="nav-item"><button class="nav-link ${rhAba==='ponto'?'active':''}" data-a="raba" data-aba="ponto">Ponto</button></li></ul>`;
 if(rhAba==='ponto')return head('Funcionários e RH')+tabs+vPonto();
 const l=vLista('rh'),i=l.indexOf('</div></div>')+12;return l.slice(0,i)+tabs+l.slice(i)};
ACOES.raba=async({e})=>{rhAba=e.target.closest('[data-a]').dataset.aba;rota()};
ACOES.bater=async()=>{
 const f=D.rh.find(x=>x.id===pontoFunc);if(!f)return;
 const iso=hojeISO(),agora=new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
 let r=D.ponto.find(x=>x.func===f.id&&x.data===iso);if(!r){r={id:uid(),func:f.id,data:iso};D.ponto.push(r)}
 if(!r.entrada)r.entrada=agora;else if(!r.saida)r.saida=agora;else{alert('O ponto de hoje já tem entrada e saída. Ajuste na tabela, se precisar.');return}
 pontoMes=iso.slice(0,7);salvar();rota()};
ACOES.ptcsv=async()=>{
 const f=D.rh.find(x=>x.id===pontoFunc);if(!f)return;
 baixar(`ponto-${f.nome.replace(/\s+/g,'-').toLowerCase()}-${pontoMes}.csv`,toCSV([['Data','Dia','Entrada','Saída','Intervalo (min)','Trabalhado','Saldo'],...diasMes(pontoMes).map(iso=>{const x=linhaPonto(f,iso);return [dt(iso),DIAS[new Date(iso+'T00:00:00').getDay()],x.r.entrada||'',x.r.saida||'',x.r.intervalo??60,x.t==null?'':fmtH(x.t),x.saldo==null?'':fmtH(x.saldo)]}),[],['Controle interno de horas. Não substitui o registro de ponto exigido pela Portaria MTP 671/2021.']]))};
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.id==='ptFunc'){pontoFunc=el.value;rota();return}
 if(el.id==='ptMes'&&el.value){pontoMes=el.value;rota();return}
 if(!el.classList||!el.classList.contains('pt-in'))return;
 const f=D.rh.find(x=>x.id===pontoFunc),iso=el.dataset.d;let r=D.ponto.find(x=>x.func===f.id&&x.data===iso);
 if(!r){r={id:uid(),func:f.id,data:iso};D.ponto.push(r)}
 r[el.dataset.k]=el.dataset.k==='intervalo'?(el.value===''?undefined:+el.value):el.value;
 if(!r.entrada&&!r.saida&&r.intervalo===undefined)D.ponto=D.ponto.filter(x=>x!==r);
 salvar();const x=linhaPonto(f,iso),tr=el.closest('tr');
 $('.pt-trab',tr).textContent=x.t==null?'—':fmtH(x.t);$('.pt-saldo',tr).textContent=x.saldo==null?'—':fmtH(x.saldo);$('#ptResumo').innerHTML=resumoPonto(f)});

// Reúne | módulo Ordens de serviço
const numOS=o=>o.num?String(o.num).padStart(4,'0'):'—';
const PRIOR=['Baixa','Normal','Alta','Urgente'],STATUS_OS=['Aberta','Em andamento','Aguardando material','Concluída','Cancelada'];
SPEC.os={nome:'Ordens de serviço',item:'ordem de serviço',cor:'--c-os',dataKey:'abertura',
 campos:[{k:'cliente',l:'Cliente',t:'text',req:1,lista:'clientes'},{k:'servico',l:'Serviço a executar',t:'text',req:1},{k:'local',l:'Local do serviço',t:'text'},{k:'responsavel',l:'Responsável pela execução',t:'text',lista:'rh'},{k:'prioridade',l:'Prioridade',t:'select',o:PRIOR,def:'Normal'},{k:'status',l:'Situação',t:'select',o:STATUS_OS},{k:'abertura',l:'Data de abertura',t:'date',def:hojeISO()},{k:'prazo',l:'Prazo de entrega',t:'date'},{k:'obs',l:'Observações',t:'area'}],
 col:[['num','Nº'],['cliente','Cliente'],['servico','Serviço'],['prioridade','Prioridade'],['prazo','Prazo'],['status','Situação']]};
SPEC.os.aoCriar=()=>({num:Math.max(0,...D.os.map(x=>+x.num||0))+1});
const badgeOS=(txt,cl)=>`<span class="badge text-bg-${cl}">${txt}</span>`;
SPEC.os.fmt={
 num:r=>numOS(r),
 prioridade:r=>badgeOS(r.prioridade||'Normal',{Baixa:'secondary',Normal:'info',Alta:'warning',Urgente:'danger'}[r.prioridade||'Normal']),
 prazo:r=>{if(!r.prazo)return '';const fim=['Concluída','Cancelada'].includes(r.status),n=dias(r.prazo);return dt(r.prazo)+(!fim&&n<0?' '+badgeOS('Atrasada','danger'):'')},
 status:r=>badgeOS(r.status||'Aberta',{'Aberta':'secondary','Em andamento':'primary','Aguardando material':'warning','Concluída':'success','Cancelada':'dark'}[r.status||'Aberta'])};
SPEC.os.extra=r=>(r.status==='Aberta'?btn('osini','Iniciar',`data-id="${r.id}"`)+' ':'')+(['Aberta','Em andamento','Aguardando material'].includes(r.status)?btn('osfim','Concluir',`data-id="${r.id}"`)+' ':'')+btn('osimp','Imprimir',`data-id="${r.id}"`)+' ';
SPEC.os.avisos=()=>D.os.filter(x=>!['Concluída','Cancelada'].includes(x.status)&&x.prazo&&dias(x.prazo)<=3).map(x=>{const n=dias(x.prazo);return {t:`OS ${numOS(x)}: ${x.servico} (${n<0?'atrasada':n===0?'prazo hoje':'prazo em '+n+' dia(s)'})`,m:'os',b:n<0?'#dc3545':'#D98E04'}});
SPEC.os.total=l=>l.filter(x=>!['Concluída','Cancelada'].includes(x.status)).length+' em aberto';
ACOES.osini=async({id})=>{const r=D.os.find(x=>x.id===id);r.status='Em andamento';r.inicioReal=hojeISO();salvar();rota()};
ACOES.osfim=async({id})=>{const r=D.os.find(x=>x.id===id);r.status='Concluída';r.conclusao=hojeISO();salvar();rota()};
ACOES.gerarOS=async({id})=>{
 const o=D.orcamentos.find(x=>x.id===id);if(D.os.some(x=>x.orcId===id)){alert('Este orçamento já tem uma ordem de serviço.');return}
 D.os.push({id:uid(),criadoEm:hojeISO(),...SPEC.os.aoCriar(),orcId:id,orcNum:o.num||'',orcAprov:o.aprovacao?`${dtHora(o.aprovacao.quando)} · ${o.aprovacao.meio} · ${o.aprovacao.porQuem}`:'',cliente:o.cliente,servico:o.servico,local:o.local||'',responsavel:o.responsavel||'',prioridade:'Normal',status:'Aberta',abertura:hojeISO(),prazo:o.termino||'',obs:o.obs||'',itens:itensOrc(o).map(i=>({desc:i.desc,tipo:i.tipo,un:i.un,qtd:i.qtd}))});
 salvar();alert('Ordem de serviço criada. Você a encontra no módulo Ordens de serviço.');rota()};
ACOES.osimp=async({id})=>{
 const o=D.os.find(x=>x.id===id),w=window.open('','_blank');if(!w){alert('Permita pop-ups para imprimir.');return}
 const c=D.clientes.find(x=>x.nome.trim().toLowerCase()===String(o.cliente).trim().toLowerCase())||{},lin=(l,v)=>v?`<p><b>${l}:</b> ${esc(v)}</p>`:'';
 w.document.write(`<!doctype html><meta charset="utf-8"><title>OS ${numOS(o)}</title><style>body{font:15px system-ui,sans-serif;margin:2.5rem;color:#1E2430}h1{color:#1F3A5F;margin:.2rem 0}table{width:100%;border-collapse:collapse;margin:1rem 0}td,th{border-bottom:1px solid #ccc;padding:.45rem;text-align:left}p{margin:.2rem 0}.ass{display:flex;gap:3rem;margin-top:4rem}.ass div{flex:1;border-top:1px solid #333;padding-top:.3rem;text-align:center}</style>
 <div style="text-align:right"><b>${esc(P.empresa)}</b><br>${P.documento?'CNPJ/CPF: '+esc(P.documento)+'<br>':''}${esc(P.telefone||'')}</div>
 <h1>Ordem de Serviço Nº ${numOS(o)}</h1><p>Aberta em ${dt(o.abertura||o.criadoEm)} · Prazo: ${o.prazo?dt(o.prazo):'—'} · Prioridade: ${esc(o.prioridade||'Normal')} · Situação: ${esc(o.status)}${o.orcNum?' · Orçamento Nº '+String(o.orcNum).padStart(4,'0'):''}</p><hr>
 <p><b>Cliente:</b> ${esc(o.cliente)}${c.telefone?' · '+esc(c.telefone):''}</p>${lin('Local',o.local)}${lin('Responsável pela execução',o.responsavel)}${lin('Serviço',o.servico)}
 ${(o.itens||[]).length?`<table><tr><th>Item</th><th>Tipo</th><th>Un.</th><th>Qtd.</th><th>Conferido</th></tr>${o.itens.map(i=>`<tr><td>${esc(i.desc)}</td><td>${esc(i.tipo)}</td><td>${esc(i.un)}</td><td>${i.qtd}</td><td>☐</td></tr>`).join('')}</table>`:''}
 ${lin('Autorização do cliente (orçamento aprovado em)',o.orcAprov)}${lin('Observações',o.obs)}<p style="margin-top:1.2rem">Executado em ____/____/______ &nbsp; Horário: ____:____ às ____:____</p>
 <div class="ass"><div>${esc(o.responsavel||'Responsável pela execução')}</div><div>${esc(o.cliente)} (conferência)</div></div><script>onload=()=>print()<\/script>`);
 w.document.close()};

// Reúne | automações simples (rodam quando alguém entra no painel)
const AUTO_PAD={recusarVencidos:false,orcParadoDias:7,recorrencia:true,backupDias:30};
const AUTO=()=>({...AUTO_PAD,...(P.auto||{})});
const KAU='reune-auto-'+P.id;
const lerAuto=()=>{try{return JSON.parse(localStorage.getItem(KAU)||'[]')}catch(e){return []}};
function registrarAuto(msgs){try{const a=lerAuto();msgs.forEach(m=>a.push({quando:new Date().toISOString(),msg:m}));localStorage.setItem(KAU,JSON.stringify(a.slice(-50)))}catch(e){}}
function executarAutomacoes(){
 const a=AUTO(),log=[];let mudou=false;
 if(a.recusarVencidos&&ativo('orcamentos'))D.orcamentos.forEach(o=>{if(['Novo','Em análise'].includes(o.status)&&o.validade&&dias(o.validade)<0){o.status='Recusado';o.recusadoAuto=true;mudou=true;log.push(`Orçamento ${numOrc(o)} de ${o.cliente} marcado como Recusado (validade vencida)`)}});
 if(a.recorrencia&&ativo('financeiro')){
  for(let n=0;n<12;n++){
   const x=D.financeiro.find(q=>q.repete==='Todo mês'&&!q.proximoGerado&&q.vencimento&&dias(q.vencimento)<=5);if(!x)break;
   const novo={...x,id:uid(),vencimento:mais(x.vencimento,'Mensal',1),status:'Pendente',proximoGerado:false,criadoEm:hojeISO(),origemId:x.id};delete novo.pagoEm;
   x.proximoGerado=true;D.financeiro.push(novo);mudou=true;log.push(`Conta recorrente criada: ${x.descricao} (vence em ${dt(novo.vencimento)})`)}}
 if(mudou){salvar();registrarAuto(log)}
 return log}
function avisosAuto(){
 const a=AUTO(),r=[];
 if(a.orcParadoDias>0&&ativo('orcamentos'))D.orcamentos.filter(o=>['Novo','Em análise'].includes(o.status)&&o.criadoEm&&-dias(o.criadoEm)>=a.orcParadoDias).forEach(o=>r.push({t:`Orçamento ${numOrc(o)} de ${o.cliente} sem resposta há ${-dias(o.criadoEm)} dias`,m:'orcamentos',b:'#D98E04'}));
 if(papel!=='gerente'){const u=usoArmazenamento()/LIMITE_ARM;if(u>=0.7)r.push({t:`O armazenamento do navegador está ${Math.round(u*100)}% cheio. Baixe um backup e apague o que não usa.`,m:'config',b:u>=0.85?'#dc3545':'#D98E04'})}
 if(a.backupDias>0&&papel!=='gerente'){const u=P.ultimoBackup,d=u?-dias(u.slice(0,10)):null;if(d===null||d>=a.backupDias)r.push({t:u?`Último backup há ${d} dias. Baixe um novo em Configurações.`:'Você ainda não fez backup dos dados. Baixe um em Configurações.',m:'config',b:'#dc3545'})}
 return r}
function formAuto(){
 const a=AUTO(),log=lerAuto().slice(-8).reverse();
 const chk=(id,v,l)=>`<div class="col-12"><div class="form-check"><input class="form-check-input" type="checkbox" id="${id}" ${v?'checked':''}><label class="form-check-label" for="${id}">${l}</label></div></div>`;
 const num=(id,l,v)=>`<div class="col-md-6"><label class="form-label" for="${id}">${l}</label><input class="form-control" id="${id}" type="number" min="0" max="365" value="${v}"></div>`;
 return `<hr class="my-4"><h2 class="h4">Automações</h2><p class="small text-secondary">Rodam sozinhas quando alguém entra no painel. Como não existe servidor, nada acontece com o site fechado.</p><div class="row g-3">`+
  chk('a_recorrencia',a.recorrencia,'Criar a próxima conta dos lançamentos marcados como <b>Repete: Todo mês</b> (a partir de 5 dias antes do vencimento)')+
  chk('a_recusar',a.recusarVencidos,'Marcar como <b>Recusado</b> os orçamentos Novos ou Em análise cuja validade venceu')+
  num('a_parado','Avisar orçamentos sem resposta após (dias, 0 desliga)',a.orcParadoDias)+num('a_backup','Lembrar de fazer backup após (dias, 0 desliga)',a.backupDias)+
  `</div><div class="mt-3">${btn('salvarauto','Salvar automações','','btn-reune')}</div>`+
  (log.length?`<h3 class="h6 mt-4">Últimas execuções</h3><ul class="small">${log.map(x=>`<li>${new Date(x.quando).toLocaleString('pt-BR')}: ${esc(x.msg)}</li>`).join('')}</ul>`:'')}
ACOES.salvarauto=async()=>{
 const n=id=>Math.max(0,Math.min(365,Math.floor(+$('#'+id).value||0)));
 P.auto={recorrencia:$('#a_recorrencia').checked,recusarVencidos:$('#a_recusar').checked,orcParadoDias:n('a_parado'),backupDias:n('a_backup')};
 salvarProjetos();alert('Automações salvas.');rota()};

// Reúne | exportação em Excel (.xlsx), montada aqui mesmo, sem biblioteca externa
const CRC=(()=>{const x=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;x[n]=c>>>0}return x})();
const crc32=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0};
const XMIME='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
function zipar(arqs){
 const enc=new TextEncoder(),partes=[],central=[],u16=v=>[v&255,(v>>8)&255],u32=v=>[v&255,(v>>8)&255,(v>>16)&255,(v>>>24)&255];let off=0;
 arqs.forEach(([nome,txt])=>{const n=enc.encode(nome),d=enc.encode(txt),c=crc32(d);
  const lh=[...u32(0x04034b50),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(c),...u32(d.length),...u32(d.length),...u16(n.length),...u16(0)];
  partes.push(new Uint8Array(lh),n,d);
  central.push([...u32(0x02014b50),...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(c),...u32(d.length),...u32(d.length),...u16(n.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off),...n]);
  off+=lh.length+n.length+d.length});
 const cd=new Uint8Array(central.flat()),fim=new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(arqs.length),...u16(arqs.length),...u32(cd.length),...u32(off),...u16(0)]);
 return new Blob([...partes,cd,fim],{type:XMIME})}
const colL=i=>{let s='';i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
const xe=s=>String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function xmlSheet(linhas){
 const larg=[];linhas.forEach(l=>l.forEach((v,i)=>{larg[i]=Math.min(60,Math.max(larg[i]||8,String(v??'').length+2))}));
 const rows=linhas.map((l,r)=>`<row r="${r+1}">${l.map((v,i)=>{const ref=colL(i)+(r+1),s1=r===0?' s="1"':'';if(typeof v==='number'&&isFinite(v))return `<c r="${ref}"${s1}><v>${v}</v></c>`;const s=String(v??'');return s===''?'':`<c r="${ref}" t="inlineStr"${s1}><is><t xml:space="preserve">${xe(s)}</t></is></c>`}).join('')}</row>`).join('');
 return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${larg.length?`<cols>${larg.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols>`:''}<sheetData>${rows}</sheetData></worksheet>`}
function xlsxBlob(abas){
 const usados=[],nomes=abas.map(a=>{let n=(a.nome.replace(/[\[\]:*?\/\\]/g,' ').trim().slice(0,31))||'Planilha',k=2,b=n;while(usados.includes(n.toLowerCase()))n=b.slice(0,28)+' '+k++;usados.push(n.toLowerCase());return n});
 const H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',NS='http://schemas.openxmlformats.org/spreadsheetml/2006/main',R='http://schemas.openxmlformats.org/officeDocument/2006/relationships',PR='http://schemas.openxmlformats.org/package/2006/relationships';
 return zipar([
  ['[Content_Types].xml',H+`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${abas.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
  ['_rels/.rels',H+`<Relationships xmlns="${PR}"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
  ['xl/workbook.xml',H+`<workbook xmlns="${NS}" xmlns:r="${R}"><sheets>${nomes.map((n,i)=>`<sheet name="${xe(n)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`],
  ['xl/_rels/workbook.xml.rels',H+`<Relationships xmlns="${PR}">${abas.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${R}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${abas.length+1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
  ['xl/styles.xml',H+`<styleSheet xmlns="${NS}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
  ...abas.map((a,i)=>[`xl/worksheets/sheet${i+1}.xml`,xmlSheet(a.linhas)])])}
const baixarXlsx=(nome,abas)=>baixar(nome,xlsxBlob(abas),XMIME);
function linhasModulo(m){
 const S=SPEC[m],c=S.campos,extra=m==='orcamentos';
 const val=(x,r)=>{const v=r[x.k];return x.t==='number'?(v===''||v==null?'':+v):x.t==='date'?dt(v):(v??'')};
 return [[...c.map(x=>x.l),...(extra?['Subtotal','Total']:[])],...D[m].map(r=>[...c.map(x=>val(x,r)),...(extra?[subOrc(r),totalOrc(r)]:[])])]}
const planilhaLinhas=f=>[f.cab,...f.linhas.map(l=>f.cab.map((_,i)=>{const t=f.tipos[i],v=l[i]??'';if(ehNum(t)){const n=num(v);return n===null?v:n}return t==='Data'&&v?dt(v):v}))];
ACOES.xlsx=async({m})=>baixarXlsx(`reune-${m}.xlsx`,[{nome:SPEC[m].nome,linhas:linhasModulo(m)}]);
ACOES.fxlsx=async()=>{const f=D.planilhas.find(x=>x.id===folhaId);garantir(f);baixarXlsx(`${f.nome}.xlsx`,[{nome:f.nome,linhas:planilhaLinhas(f)}])};
ACOES.xlsxtudo=async()=>{
 const abas=P.modulos.filter(ativo).filter(m=>SPEC[m].campos).map(m=>({nome:SPEC[m].nome,linhas:linhasModulo(m)}));
 if(ativo('orcamentos'))abas.push({nome:'Itens dos orçamentos',linhas:[['Nº','Cliente','Descrição','Tipo','Un.','Qtd.','Valor unit.','Total'],...D.orcamentos.flatMap(o=>itensOrc(o).map(i=>[numOrc(o),o.cliente,i.desc,i.tipo,i.un,+i.qtd||0,+i.valor||0,(+i.qtd||0)*(+i.valor||0)]))]});
 if(ativo('rh')&&D.ponto.length)abas.push({nome:'Ponto',linhas:[['Funcionário','Data','Entrada','Saída','Intervalo (min)','Trabalhado (min)'],...D.ponto.slice().sort((a,b)=>a.data.localeCompare(b.data)).map(p=>{const f=D.rh.find(x=>x.id===p.func);return [f?f.nome:'(excluído)',dt(p.data),p.entrada||'',p.saida||'',p.intervalo??60,trab(p)??'']})]});
 if(ativo('planilhas'))D.planilhas.forEach(f=>{garantir(f);abas.push({nome:'Planilha '+f.nome,linhas:planilhaLinhas(f)})});
 if(!abas.length){alert('Não há dados para exportar.');return}
 baixarXlsx(`reune-${P.id}-${hojeISO()}.xlsx`,abas)};

// Reúne | aprovação do orçamento (registro, trava dos valores e aditivo)
const dtHora=q=>new Date(q).toLocaleString('pt-BR');
const usuarioAtual=()=>{try{return JSON.parse(sessionStorage.getItem('reune-usuario'))||{nome:'—',perfil:''}}catch(e){return {nome:'—',perfil:''}}};
function aprovHtml(o){
 if(o.aprovacao)return '';
 return `<div class="col-12 ${o.status==='Aprovado'?'':'d-none'}" id="boxAprov"><div class="aviso-acesso"><b>Registro da aprovação</b><div class="row g-2 mt-1"><div class="col-md-6"><label class="form-label" for="o_meio">Como o cliente aprovou</label><select class="form-select" id="o_meio">${['WhatsApp','E-mail','Assinatura no orçamento','Verbalmente','Outro'].map(x=>`<option>${x}</option>`).join('')}</select></div><div class="col-md-6"><label class="form-label" for="o_quem">Quem aprovou (nome)</label><input class="form-control" id="o_quem" value="${esc(o.cliente)}" maxlength="80"></div></div><p class="small mb-0 mt-2">Depois de aprovado, os valores ficam travados. Mudanças viram um aditivo.</p></div></div>`}
const bannerAprov=o=>`<div class="alert alert-success"><b>Orçamento aprovado</b> em ${dtHora(o.aprovacao.quando)} por ${esc(o.aprovacao.porQuem)} (${esc(o.aprovacao.meio)}). Registrado por ${esc(o.aprovacao.registradoPor)}.${o.aprovacao.cancelada?` <b>Cancelado em ${dtHora(o.aprovacao.cancelada.quando)} por ${esc(o.aprovacao.cancelada.por)}.</b>`:''}<br>Itens e valores estão travados. Para mudar algo, use o botão <b>Aditivo</b> na lista. Aqui você só altera as observações ou cancela (Recusado).</div>`;
function salvarOrc(){
 const r=ctx.id?D.orcamentos.find(x=>x.id===ctx.id):null,st=$('#o_status').value;
 if(r&&r.aprovacao){
  r.obs=$('#o_obs').value.trim();
  if(st==='Recusado'&&r.status!=='Recusado'){r.status='Recusado';r.aprovacao.cancelada={quando:new Date().toISOString(),por:usuarioAtual().nome}}
  salvar();modal().hide();rota();return}
 const precisa=st==='Aprovado';
 if(precisa&&!$('#o_quem').value.trim()){$('#o_erro').textContent='Informe quem, da parte do cliente, aprovou o orçamento.';return}
 const antes=D.orcamentos.length;$('#o_erro').textContent='';
 salvarOrc0();
 const ok=ctx.id?!$('#o_erro').textContent:D.orcamentos.length===antes+1;
 if(precisa&&ok){const alvo=ctx.id?D.orcamentos.find(x=>x.id===ctx.id):D.orcamentos[D.orcamentos.length-1];
  if(alvo&&alvo.status==='Aprovado'&&!alvo.aprovacao){const u=usuarioAtual();alvo.aprovacao={quando:new Date().toISOString(),registradoPor:u.nome,perfil:u.perfil,meio:$('#o_meio').value,porQuem:$('#o_quem').value.trim()};salvar();rota()}}}
SPEC.orcamentos.fmt.status=r=>esc(r.status)+(r.aprovacao?`<small class="d-block text-secondary">${dtHora(r.aprovacao.quando)}</small>`:'');
document.addEventListener('change',e=>{if(e.target.id==='o_status'){const b=$('#boxAprov');if(b)b.classList.toggle('d-none',e.target.value!=='Aprovado')}});
ACOES.aditivo=async({id})=>{
 const o=D.orcamentos.find(x=>x.id===id),n={id:uid(),num:proxNum(),criadoEm:hojeISO(),cliente:o.cliente,servico:'Aditivo ao orçamento Nº '+numOrc(o)+': '+o.servico,local:o.local||'',responsavel:o.responsavel||'',itens:[],desconto:0,validade:new Date(Date.now()+10*864e5).toLocaleDateString('sv'),status:'Novo',pagamento:o.pagamento||'À vista',condPag:'',garantia:o.garantia||'',obs:'',aditivoDe:o.id};
 D.orcamentos.push(n);salvar();rota();abrirOrc(n.id)};

// Reúne | restauração de backup (substitui os dados do projeto atual)
function dadosBackup(o){
 if(!o||typeof o!=='object'||!o.projeto||!o.dados||typeof o.dados!=='object')return null;
 const r={};let ok=false;
 Object.keys(D).forEach(k=>{const v=o.dados[k];if(Array.isArray(v)){ok=true;r[k]=v.filter(x=>x&&typeof x==='object'&&!Array.isArray(x)).map(x=>({...x,id:String(x.id??'').replace(/[^\w-]/g,'')||uid()}))}else r[k]=[]});
 return ok?r:null}
document.addEventListener('change',e=>{
 if(e.target.id!=='fRest'||!e.target.files[0])return;
 const arq=e.target.files[0];e.target.value='';
 if(arq.size>8*1024*1024){alert('Arquivo grande demais para ser um backup do Reúne.');return}
 const rd=new FileReader();
 rd.onload=()=>{
  let o;try{o=JSON.parse(String(rd.result))}catch(x){alert('Este arquivo não é um backup válido (o conteúdo não é JSON).');return}
  const dados=dadosBackup(o);if(!dados){alert('Este arquivo não parece ser um backup do Reúne.');return}
  const resumo=Object.entries(dados).filter(([,v])=>v.length).map(([k,v])=>`${v.length} em ${SPEC[k]?SPEC[k].nome:k}`).join(', ')||'nenhum registro';
  if(!confirm(`Restaurar vai SUBSTITUIR todos os dados atuais deste projeto pelos do arquivo (${resumo}). Antes disso, será baixado um backup de segurança dos dados atuais. Continuar?`))return;
  ACOES.bkp({});
  setTimeout(()=>{Object.keys(D).forEach(k=>{D[k]=dados[k]||[]});salvar();alert('Backup restaurado.');rota()},400)};
 rd.readAsText(arq)});

// Reúne | proteções: armazenamento do navegador e exclusão com dependências
const LIMITE_ARM=5000000;
function usoArmazenamento(){let c=0;try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);c+=k.length+(localStorage.getItem(k)||'').length}}catch(e){}return c}
function formArmaz(){
 const u=usoArmazenamento(),p=Math.min(100,Math.round(u/LIMITE_ARM*100)),mb=n=>(n/1e6).toLocaleString('pt-BR',{maximumFractionDigits:2});
 return `<hr class="my-4"><h2 class="h4">Armazenamento</h2><p class="small text-secondary">Os dados ficam neste navegador, que guarda cerca de 5 MB por site. Baixe backups com frequência.</p><div class="progress mb-2" style="height:12px" role="progressbar" aria-label="Armazenamento em uso" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar ${p>=85?'bg-danger':p>=70?'bg-warning':'bg-success'}" style="width:${p}%"></div></div><p class="small">Em uso: <b>${mb(u)} MB</b> de cerca de ${mb(LIMITE_ARM)} MB (${p}%).${P.logo?` A logo da empresa ocupa cerca de ${mb(P.logo.length)} MB.`:''}</p>`}
function dependencias(m,id){
 const r=D[m].find(x=>x.id===id);if(!r)return '';const L=[];
 if(m==='clientes'){const n=String(r.nome||'').trim().toLowerCase(),is=x=>String(x.cliente||'').trim().toLowerCase()===n;
  const a=D.orcamentos.filter(is).length,b=D.financeiro.filter(is).length,c=D.os.filter(is).length;
  if(a)L.push(a+' orçamento(s)');if(b)L.push(b+' lançamento(s) financeiro(s)');if(c)L.push(c+' ordem(ns) de serviço');
  return L.length?`Este cliente tem ${L.join(', ')}. Eles NÃO serão apagados e continuarão com o nome "${r.nome}", sem cadastro. Excluir mesmo assim?`:''}
 if(m==='rh'){const p=D.ponto.filter(x=>x.func===id).length;return p?`Este funcionário tem ${p} registro(s) de ponto, que também serão APAGADOS. Excluir mesmo assim?`:''}
 if(m==='orcamentos'){const o=D.os.filter(x=>x.orcId===id).length,f=D.financeiro.filter(x=>x.orcId===id).length;if(o)L.push(o+' ordem(ns) de serviço');if(f)L.push(f+' conta(s) a receber');
  return (L.length||r.aprovacao)?`${r.aprovacao?'Este orçamento foi APROVADO e o registro da aprovação será perdido. ':''}${L.length?'Ele está ligado a '+L.join(' e ')+', que continuarão existindo. ':''}Excluir mesmo assim?`:''}
 return ''}
function limparDependentes(m,id){if(m==='rh')D.ponto=D.ponto.filter(x=>x.func!==id)}

// Reúne | módulo Documentos
SPEC.docs={nome:'Documentos',item:'documento',cor:'--c-docs',
  campos:[{k:'titulo',l:'Título',t:'text',req:1},{k:'categoria',l:'Categoria',t:'select',o:['Alvará','Contrato','Certidão','Fiscal','Outro']},{k:'vencimento',l:'Vencimento',t:'date'},{k:'obs',l:'Observações',t:'area'}],
  col:[['titulo','Título'],['categoria','Categoria'],['vencimento','Vencimento']]};
SPEC.docs.fmt={vencimento:r=>{if(!r.vencimento)return '';const n=dias(r.vencimento);const b=n<0?['danger','Vencido']:n<=30?['warning','Vence em '+n+' d']:null;return dt(r.vencimento)+(b?` <span class="badge text-bg-${b[0]}">${b[1]}</span>`:'')}};
SPEC.docs.avisos=()=>D.docs.filter(d=>d.vencimento&&dias(d.vencimento)<=30).map(d=>{const n=dias(d.vencimento);return n<0?{t:`Documento vencido: ${d.titulo} (${dt(d.vencimento)})`,m:'docs',b:'#dc3545'}:{t:`Documento vence em ${n} dia(s): ${d.titulo}`,m:'docs',b:'#D98E04'}});

// Reúne | módulo Agenda
SPEC.agenda={nome:'Agenda',item:'compromisso',cor:'--c-agenda',ord:r=>(r.data||'')+(r.hora||''),
  campos:[{k:'titulo',l:'Título',t:'text',req:1},{k:'data',l:'Data',t:'date',req:1},{k:'hora',l:'Hora',t:'time'},{k:'tipo',l:'Tipo',t:'select',o:['Interno','Cliente']},{k:'obs',l:'Cliente ou observações',t:'text',lista:'clientes'}],
  col:[['data','Data'],['hora','Hora'],['titulo','Título'],['tipo','Tipo']]};
SPEC.agenda.avisos=()=>D.agenda.filter(x=>x.data===hojeISO()).map(x=>({t:`Hoje${x.hora?' às '+x.hora:''}: ${x.titulo}`,m:'agenda',b:'#E2674F'}));

let mesAg=new Date(new Date().getFullYear(),new Date().getMonth(),1);
function calendario(){
 const a=mesAg.getFullYear(),m=mesAg.getMonth(),ini=mesAg.getDay(),tot=new Date(a,m+1,0).getDate(),hoje=hojeISO(),ocup={};
 D.agenda.forEach(x=>{if(x.data)ocup[x.data]=(ocup[x.data]||0)+1});
 let c='';for(let i=0;i<ini;i++)c+='<span></span>';
 for(let d=1;d<=tot;d++){const iso=`${a}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`,n=ocup[iso]||0;
  c+=`<button type="button" class="dia${n?' ocupado':''}${iso===hoje?' hoje':''}${iso<hoje?' passado':''}" data-a="adia" data-d="${iso}" aria-label="Dia ${d}: ${n?n+' compromisso(s)':'livre'}">${d}${n?`<small>${n}</small>`:''}</button>`}
 return `<h2 class="h4 mt-4">Calendário</h2><div class="d-flex flex-wrap align-items-center gap-2 mb-2">${btn('amant','‹ Anterior')}<b class="text-capitalize">${mesAg.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}</b>${btn('aprox','Próximo ›')}</div><p class="small text-secondary">Dias em destaque têm compromissos, os demais estão livres. Clique em um dia para marcar.</p><div class="cal">${['D','S','T','Q','Q','S','S'].map(x=>`<b>${x}</b>`).join('')}${c}</div>`}
SPEC.agenda.vista=()=>vLista('agenda')+calendario();
ACOES.amant=async()=>{mesAg=new Date(mesAg.getFullYear(),mesAg.getMonth()-1,1);rota()};
ACOES.aprox=async()=>{mesAg=new Date(mesAg.getFullYear(),mesAg.getMonth()+1,1);rota()};
ACOES.adia=async({e})=>{const d=e.target.closest('[data-a]').dataset.d;abrirForm('agenda');$('#f_data').value=d};

// Reúne | organização por data e mês (vale para todos os módulos)
const FILTRO={modo:'mes',mes:''};   // modo: mes | dia | nenhum — mes vazio = todos os meses
SPEC.financeiro.dataKey='vencimento';SPEC.agenda.dataKey='data';SPEC.docs.dataKey='vencimento';
SPEC.financeiro.total=l=>'saldo '+brl(l.reduce((s,x)=>s+(x.tipo==='A pagar'?-1:1)*(+x.valor||0),0));
const chave=(S,r)=>String((S.dataKey?r[S.dataKey]:r.criadoEm)||'').slice(0,10);
const nomeMes=k=>{const [a,m]=k.split('-');return new Date(a,m-1,1).toLocaleDateString('pt-BR',{month:'long',year:'numeric'})};
function barraData(){const o=(v,t)=>`<option value="${v}" ${FILTRO.modo===v?'selected':''}>${t}</option>`;
 return `<div class="d-flex flex-wrap align-items-end gap-3 mb-3"><div><label class="form-label small mb-1" for="fModo">Organizar por</label><select class="form-select form-select-sm" id="fModo">${o('mes','Mês')}${o('dia','Dia')}${o('nenhum','Sem agrupar')}</select></div><div><label class="form-label small mb-1" for="fMes">Mês</label><input class="form-control form-control-sm" id="fMes" type="month" value="${FILTRO.mes}"></div>${FILTRO.mes?btn('fmtodos','Ver todos os meses'):''}</div>`}
ACOES.fmtodos=async()=>{FILTRO.mes='';rota()};
document.addEventListener('change',e=>{if(e.target.id==='fModo'){FILTRO.modo=e.target.value;rota()}else if(e.target.id==='fMes'){FILTRO.mes=e.target.value;rota()}});

// Reúne | gráficos do painel (Chart.js)
let periodoGraf=6, graficosAntigos=[];
const mesesUlt=n=>{const r=[],h=new Date();for(let i=n-1;i>=0;i--){const d=new Date(h.getFullYear(),h.getMonth()-i,1);r.push(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'))}return r};
function blocoGraficos(){
 const fin=ativo('financeiro'),orc=ativo('orcamentos'),ag=ativo('agenda');
 if(!fin&&!orc&&!ag)return '';
 const card=(id,t,c)=>`<div class="${c}"><div class="cx-graf"><h3 class="h6">${t}</h3><div class="graf-alt"><canvas id="${id}" role="img" aria-label="${t}"></canvas></div></div></div>`;
 return `<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2"><h2 class="h4 mb-0">Visão geral</h2><div><label class="small me-2" for="gPer">Período</label><select class="form-select form-select-sm d-inline-block w-auto" id="gPer">${[3,6,12].map(n=>`<option value="${n}" ${n===periodoGraf?'selected':''}>Últimos ${n} meses</option>`).join('')}</select></div></div><div class="row g-3 mb-4">${fin?card('gFin','Receitas e despesas por mês (clique em uma barra para abrir o mês)','col-lg-8'):''}${orc?card('gOrc','Orçamentos por situação','col-lg-4'):''}${ag?card('gAg','Compromissos dos próximos 7 dias','col-12'):''}</div>`}
function graficos(){
 graficosAntigos.forEach(c=>{try{c.destroy()}catch(e){}});graficosAntigos=[];
 const el=id=>document.getElementById(id),vazio=(id,m)=>{el(id).parentElement.innerHTML=`<p class="vazio">${m}</p>`};
 if(typeof Chart==='undefined'){['gFin','gOrc','gAg'].forEach(id=>{if(el(id))vazio(id,'Os gráficos precisam de internet para carregar.')});return}
 const css=(v,f)=>{try{return getComputedStyle(document.documentElement).getPropertyValue(v).trim()||f}catch(e){return f}};
 Chart.defaults.color=css('--texto','#1E2430');Chart.defaults.borderColor=css('--borda','#D9DFE7');
 const base={responsive:true,maintainAspectRatio:false};
 const go=(h,fn)=>({onClick:(e,a)=>{if(a.length){if(fn)fn(a[0].index);location.hash=h}},onHover:(e,a)=>{if(e.native)e.native.target.style.cursor=a.length?'pointer':'default'}});
 if(el('gFin')){
  const ms=mesesUlt(periodoGraf),rec=ms.map(()=>0),des=ms.map(()=>0);
  D.financeiro.forEach(x=>{const i=ms.indexOf(String(x.vencimento||'').slice(0,7));if(i>=0)(x.tipo==='A pagar'?des:rec)[i]+=+x.valor||0});
  if(!D.financeiro.length)vazio('gFin','Cadastre contas no Financeiro para ver este gráfico.');
  else graficosAntigos.push(new Chart(el('gFin'),{type:'bar',data:{labels:ms.map(k=>nomeMes(k).slice(0,3)+'/'+k.slice(2,4)),datasets:[{label:'Receitas',data:rec,backgroundColor:css('--c-planilhas','#2E9E6B')},{label:'Despesas',data:des,backgroundColor:css('--c-agenda','#E2674F')}]},options:{...base,...go('#financeiro',i=>{FILTRO.mes=ms[i]}),scales:{y:{beginAtZero:true,ticks:{callback:v=>'R$ '+v.toLocaleString('pt-BR')}}},plugins:{tooltip:{callbacks:{label:c=>c.dataset.label+': '+brl(c.raw)}}}}}))}
 if(el('gOrc')){
  const st=['Novo','Em análise','Aprovado','Recusado'],cor=['#2A8FBF','#D98E04','#2E9E6B','#E2674F'],n=st.map(s=>D.orcamentos.filter(o=>o.status===s).length),vl=st.map(s=>D.orcamentos.filter(o=>o.status===s).reduce((a,o)=>a+totalOrc(o),0));
  if(!D.orcamentos.length)vazio('gOrc','Nenhum orçamento ainda.');
  else graficosAntigos.push(new Chart(el('gOrc'),{type:'doughnut',data:{labels:st,datasets:[{data:n,backgroundColor:cor}]},options:{...base,...go('#orcamentos'),plugins:{legend:{position:'bottom'},tooltip:{callbacks:{label:c=>`${c.label}: ${c.raw} (${brl(vl[c.dataIndex])})`}}}}}))}
 if(el('gAg')){
  const d7=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()+i);return d}),n=d7.map(d=>D.agenda.filter(x=>x.data===d.toLocaleDateString('sv')).length);
  graficosAntigos.push(new Chart(el('gAg'),{type:'bar',data:{labels:d7.map(d=>d.toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit'})),datasets:[{label:'Compromissos',data:n,backgroundColor:css('--c-agenda','#E2674F')}]},options:{...base,...go('#agenda'),scales:{y:{beginAtZero:true,ticks:{precision:0}}},plugins:{legend:{display:false}}}}))}
}
document.addEventListener('change',e=>{if(e.target.id==='gPer'){periodoGraf=+e.target.value;rota()}});
$('#tema').addEventListener('click',()=>setTimeout(()=>{if((location.hash||'#painel')==='#painel')rota()},80));

// Reúne | tela inicial do painel e avisos
function alertas(){return P.modulos.filter(ativo).flatMap(m=>SPEC[m].avisos?SPEC[m].avisos():[]).concat(avisosAuto());}
function vPainel(){
 const av=alertas();
 return head('Painel')+`<div class="row g-3 mb-4">${P.modulos.filter(ativo).map(m=>`<div class="col-6 col-lg-4 col-xl"><a class="kpi" style="--c:var(${SPEC[m].cor})" href="#${m}"><b>${D[m].length}</b>${SPEC[m].nome}</a></div>`).join('')}</div>
 ${blocoGraficos()}<h2 class="h4">Pendências e avisos</h2>`+(av.length?av.map(x=>`<a class="aviso" style="--b:${x.b}" href="#${x.m}">${esc(x.t)}</a>`).join(''):'<div class="vazio">Nada pendente por enquanto.</div>')+
 `<h2 class="h4 mt-4">Criar agora</h2><div class="d-flex flex-wrap gap-2">${P.modulos.filter(ativo).filter(m=>m!=='planilhas').map(m=>btn('novo',SPEC[m].nome,`data-m="${m}"`)).join('')}</div>`;
}

// Reúne | busca geral
function vBusca(){
 const q=busca.toLowerCase(),res=[];
 P.modulos.filter(ativo).forEach(m=>D[m].forEach(r=>{if(JSON.stringify(r).toLowerCase().includes(q))res.push({m,t:r.nome||r.titulo||r.cliente})}));
 return head(`Resultados para "${esc(busca)}"`)+(res.length?res.map(r=>`<a class="aviso" style="--b:var(${SPEC[r.m].cor})" href="#${r.m}"><b>${esc(r.t)}</b> em ${SPEC[r.m].nome}</a>`).join(''):'<div class="vazio">Nada encontrado.</div>');
}
$('#busca').addEventListener('input',e=>{busca=e.target.value.trim();if(busca){location.hash='busca';rota()}else{location.hash='painel';rota()}});

// Reúne | configurações, backup e troca de projeto
// ===== Dados da empresa (editáveis em Configurações) =====
function docValido(v){
 const d=String(v).replace(/\D/g,'');
 if(!/^\d+$/.test(d)||/^(\d)\1+$/.test(d))return false;
 if(d.length===11){const c=n=>{let s=0;for(let i=0;i<n;i++)s+=+d[i]*(n+1-i);return (s*10%11)%10};return c(9)===+d[9]&&c(10)===+d[10]}
 if(d.length===14){const c=n=>{const w=n===12?[5,4,3,2,9,8,7,6,5,4,3,2]:[6,5,4,3,2,9,8,7,6,5,4,3,2];let s=0;for(let i=0;i<n;i++)s+=+d[i]*w[i];const r=s%11;return r<2?0:11-r};return c(12)===+d[12]&&c(13)===+d[13]}
 return false}
const mascaraDoc=v=>{const d=v.replace(/\D/g,'').slice(0,14);return d.length<=11?d.replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d{1,2})$/,'$1-$2'):d.replace(/^(\d{2})(\d)/,'$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/,'$1.$2.$3').replace(/\.(\d{3})(\d)/,'.$1/$2').replace(/(\d{4})(\d)/,'$1-$2')};
document.addEventListener('input',e=>{if(e.target.id==='e_documento')e.target.value=mascaraDoc(e.target.value)});
const RAMOS_CFG={construcao:'Construção e reformas',comercio:'Comércio e varejo',servicos:'Prestação de serviços',industria:'Indústria',saude:'Saúde e bem-estar',educacao:'Educação',alimentacao:'Alimentação',tecnologia:'Tecnologia',outro:'Outro'};
const TAMANHOS=['Autônomo ou MEI','Pequena (até 20 pessoas)','Média (21 a 100 pessoas)','Grande (mais de 100 pessoas)'];
function formEmpresa(){
 const f=(id,l,v,x='',c='col-md-6')=>`<div class="${c}"><label class="form-label" for="e_${id}">${l}</label><input class="form-control" id="e_${id}" value="${esc(v)}" ${x}></div>`;
 const s=(id,l,op,v)=>`<div class="col-md-6"><label class="form-label" for="e_${id}">${l}</label><select class="form-select" id="e_${id}">${op.map(([k,x])=>`<option value="${esc(k)}" ${k===v?'selected':''}>${esc(x)}</option>`).join('')}</select></div>`;
 return `<hr class="my-4"><h2 class="h4">Dados da empresa</h2><p class="small text-secondary">Esses dados aparecem no PDF dos orçamentos. Só Dono e RH podem alterar.</p><div class="row g-3">`+
  f('empresa','Razão social (ou nome completo)',P.empresa,'maxlength="80"')+f('fantasia','Nome fantasia (opcional)',P.fantasia,'maxlength="80"')+
  f('documento','CNPJ ou CPF',P.documento,'inputmode="numeric" maxlength="18" placeholder="00.000.000/0000-00"')+f('telefone','Telefone',P.telefone,'type="tel" maxlength="20"')+
  f('email','E-mail',P.email,'type="email" maxlength="80"')+f('cidade','Cidade e estado',P.cidade,'maxlength="80"')+
  f('endereco','Endereço (rua, número, bairro e CEP)',P.endereco,'maxlength="140"','col-12')+
  s('ramo','Ramo de atuação',Object.entries(RAMOS_CFG),P.ramo)+f('ramoOutro','Qual é o ramo? (preencha se escolheu "Outro")',P.ramoOutro,'maxlength="80"')+
  s('tamanho','Tamanho da empresa',TAMANHOS.map(x=>[x,x]),P.tamanho)+f('funcionarios','Número de funcionários',P.funcionarios,'type="number" min="0" max="100000"')+
  `<div class="col-12"><label class="form-label" for="e_objetivo">Objetivo do projeto</label><textarea class="form-control" id="e_objetivo" rows="3" maxlength="500">${esc(P.objetivo)}</textarea></div></div><div class="text-danger small mt-2" id="eErro" role="alert"></div><div class="mt-3">${btn('salvaremp','Salvar dados da empresa','','btn-reune')}</div>`}
ACOES.salvaremp=async()=>{
 const v=id=>$('#e_'+id).value.trim(),err=$('#eErro');
 const e=!v('empresa')?'Informe a razão social.':!docValido(v('documento'))?'CNPJ ou CPF inválido.':!v('telefone')?'Informe o telefone.':!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('email'))?'Informe um e-mail válido.':!v('endereco')?'Informe o endereço.':!v('cidade')?'Informe a cidade.':(v('ramo')==='outro'&&!v('ramoOutro'))?'Descreva o ramo da empresa.':v('objetivo').length<10?'Escreva o objetivo (pelo menos 10 caracteres).':'';
 if(e){err.textContent=e;return}
 err.textContent='';
 Object.assign(P,{empresa:v('empresa'),fantasia:v('fantasia'),documento:v('documento'),telefone:v('telefone'),email:v('email'),cidade:v('cidade'),endereco:v('endereco'),ramo:v('ramo'),ramoOutro:v('ramo')==='outro'?v('ramoOutro'):'',tamanho:v('tamanho'),funcionarios:Number(v('funcionarios'))||0,objetivo:v('objetivo')});
 salvarProjetos();alert('Dados da empresa salvos.');rota()};

function vConfig(){
 return head('Configurações')+`<div class="row g-3"><div class="col-lg-7">
 <label class="form-label" for="cNome">Nome do espaço</label><input class="form-control mb-3" id="cNome" value="${esc(P.nomeEspaco)}">
 <span class="form-label d-block">Cor principal</span><div class="cores mb-3">${['--petroleo','--c-planilhas','--c-orcamentos','--c-rh','--c-docs','--c-agenda'].map(v=>`<label style="--c:var(${v})"><input type="radio" name="cCor" value="${v}" ${P.cor===v?'checked':''} aria-label="${v}"><span></span></label>`).join('')}</div>
 <span class="form-label d-block">Módulos (retirar só oculta, os dados continuam guardados)</span>
 ${Object.keys(SPEC).map(m=>`<div class="form-check"><input class="form-check-input" type="checkbox" id="m_${m}" value="${m}" ${P.modulos.includes(m)?'checked':''}><label class="form-check-label" for="m_${m}">${SPEC[m].nome}</label></div>`).join('')}
 <label class="form-label mt-3" for="cLogo">Logo da empresa (aparece no PDF do orçamento)</label><input class="form-control mb-1" id="cLogo" type="file" accept="image/png,image/jpeg"><div class="small text-secondary">${P.logo?'Já existe uma logo salva. Envie outra para trocar.':'PNG ou JPG, até 300 KB.'}</div><label class="form-label mt-3" for="cSenhaDono">Nova senha do Dono e RH (deixe em branco para manter)</label><input class="form-control mb-1" id="cSenhaDono" type="password" minlength="8" autocomplete="new-password">
 <label class="form-label mt-3" for="cSenha">Nova senha dos gerentes (deixe em branco para manter)</label><input class="form-control mb-3" id="cSenha" type="password" minlength="8" autocomplete="new-password">
 <div class="d-flex flex-wrap gap-2">${btn('salvarcfg','Salvar alterações','','btn-reune')}${btn('bkp','Baixar backup (JSON)')}${btn('xlsxtudo','Exportar tudo (Excel)')}<label class="btn btn-outline-reune btn-sm mb-0">Restaurar backup<input type="file" id="fRest" accept=".json,application/json" hidden></label></div><div class="text-danger small mt-2" id="cErro"></div></div>
 <div class="col-lg-5"><h2 class="h5">Seus projetos</h2>${projetos.map(p=>`<div class="aviso" style="--b:var(${p.cor})">${esc(p.nomeEspaco)} ${p.id===P.id?'<span class="badge text-bg-secondary">atual</span>':btn('trocar','Abrir',`data-id="${p.id}"`)}</div>`).join('')}<a class="btn btn-outline-reune btn-sm" href="criar-projeto.html">Novo projeto</a></div></div>${formEmpresa()}${formArmaz()}${formAuto()}`;
}


ACOES.bkp=async({m,id,e})=>{P.ultimoBackup=new Date().toISOString();salvarProjetos();
 baixar(`reune-backup-${P.id}.json`,JSON.stringify({versao:1,geradoEm:new Date().toISOString(),projeto:{...P,gerente:{ativo:P.gerente.ativo},donoSenhaHash:undefined},dados:D},null,2),'application/json');
};
ACOES.trocar=async({m,id,e})=>{
 {localStorage.setItem('reune-projeto-ativo',id);sessionStorage.removeItem('reune-papel');location.reload()}
};
ACOES.salvarcfg=async({m,id,e})=>{
 {
  const mods=$$('[id^="m_"]:checked').map(x=>x.value);
  if(!mods.length){$('#cErro').textContent='Mantenha pelo menos um módulo.';return}
  const s=$('#cSenha').value;
  if(s&&s.length<8){$('#cErro').textContent='A senha precisa ter pelo menos 8 caracteres.';return}
  P.nomeEspaco=$('#cNome').value.trim()||P.nomeEspaco;P.cor=$('input[name="cCor"]:checked').value;P.modulos=mods;
  if(s){P.gerente={ativo:true,senhaHash:await hashSenha(s)}}
  const sd=$('#cSenhaDono').value;
  if(sd){if(sd.length<8){$('#cErro').textContent='A senha do Dono e RH precisa ter pelo menos 8 caracteres.';return}P.donoSenhaHash=await hashSenha(sd)}
  const arq=$('#cLogo').files[0];
  if(arq){if(!/^image\/(png|jpeg)$/.test(arq.type)||arq.size>300*1024){$('#cErro').textContent='A logo precisa ser PNG ou JPG com até 300 KB.';return}
   P.logo=await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(arq)})}
  salvarProjetos();aplicar();rota();
 }
};

// Reúne | menu lateral e navegação entre telas
function menu(){
 const h=location.hash.slice(1)||'painel';
 const it=(id,t,c)=>`<a href="#${id}" class="${h===id?'ativa':''}" ${c?`style="--c:var(${c})"`:''}>${t}</a>`;
 $('#menu').innerHTML=it('painel','Painel')+P.modulos.filter(ativo).map(m=>it(m,SPEC[m].nome,SPEC[m].cor)).join('')+(papel==='gerente'?'':it('frequencia','Frequência')+it('config','Configurações'))+'<div class="rodape-menu"><a href="index.html">← Voltar ao início</a><a href="index.html#projetos">Meus projetos</a></div>';
}
function rota(){
 let h=location.hash.slice(1)||'painel';
 if((h==='config'||h==='frequencia')&&papel==='gerente')h='painel';
 const v=h==='busca'?vBusca:h==='config'?vConfig:h==='frequencia'?vFrequencia:SPEC[h]&&ativo(h)?(SPEC[h].vista||(()=>vLista(h))):vPainel;
 $('#conteudo').innerHTML=v(); if(v===vPainel)graficos(); if(v===vPlanilhas)graficoPl(); menu(); $('#nAvisos').textContent=alertas().length; $('#menu').classList.remove('aberto');
}
window.addEventListener('hashchange',()=>{folhaId=null;rota()});

// Reúne | eventos globais
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const {m,id}=b.dataset;const g=ACOES[b.dataset.a];if(g)g({m,id,e});});
$('#menuBtn').onclick=()=>$('#menu').classList.toggle('aberto');
$('#sair').onclick=()=>{sessionStorage.removeItem('reune-papel');location.reload()};

// Reúne | entrada como dono/RH ou gerente
function aplicar(){$('#nomeEspaco').textContent=P.nomeEspaco;document.title=P.nomeEspaco+' | Reúne';document.documentElement.style.setProperty('--acao',`var(${P.cor})`)}
const PERFIS={dono:'Dono',rh:'RH',gerente:'Gerente'};
const KA='reune-acessos-'+P.id;
const lerAc=()=>{try{return JSON.parse(localStorage.getItem(KA)||'[]')}catch(e){return []}};
function registrar(nome,perfil,ok){try{const a=lerAc();a.push({nome,perfil,quando:new Date().toISOString(),ok});localStorage.setItem(KA,JSON.stringify(a.slice(-500)))}catch(e){}}
function iniciar(nome,perfil){
 papel=perfil==='gerente'?'gerente':'dono';
 sessionStorage.setItem('reune-papel',papel);sessionStorage.setItem('reune-usuario',JSON.stringify({nome,perfil,projeto:P.id}));
 $('#entrada').hidden=true;aplicar();$('#nomeEspaco').textContent=P.nomeEspaco+' · '+nome+' ('+PERFIS[perfil]+')';executarAutomacoes();rota()}
const KL='reune-lock-'+P.id;
const lerLock=()=>{try{return JSON.parse(localStorage.getItem(KL)||'{}')}catch(e){return {}}};
const salvarLock=o=>{try{localStorage.setItem(KL,JSON.stringify(o))}catch(e){}};
function mostrarEntrada(){
 const sel=$('#entPerfil');$('#entrada').hidden=false;$('#entEspaco').textContent=P.nomeEspaco;
 if(!P.gerente.ativo)sel.querySelector('[value="gerente"]').remove();
 const nova=()=>sel.value!=='gerente'&&!P.donoSenhaHash;
 const atualiza=()=>{$('#entNova').hidden=!nova();$('#entErro').textContent=''};
 sel.onchange=atualiza;atualiza();
 $('#entForm').onsubmit=async e=>{e.preventDefault();
  const nome=$('#entNome').value.trim(),perfil=sel.value,s=$('#entSenha').value,err=$('#entErro');
  if(nome.length<3){err.textContent='Informe seu nome completo.';return}
  const lk=lerLock();
  if(lk.ate>Date.now()){err.textContent=`Muitas tentativas erradas. Tente de novo em ${Math.ceil((lk.ate-Date.now())/60000)} min.`;return}
  if(!(window.crypto&&crypto.subtle)){err.textContent='Abra o site pelo Live Server (endereço 127.0.0.1 ou localhost) para usar senhas.';return}
  if(nova()){if(s.length<8||s!==$('#entSenha2').value){err.textContent='Crie uma senha de pelo menos 8 caracteres e repita igual.';return}P.donoSenhaHash=await hashSenha(s);salvarProjetos()}
  else{
   const alvo=perfil==='gerente'?P.gerente.senhaHash:P.donoSenhaHash;
   if(!(await confereSenha(s,alvo))){
    registrar(nome,perfil,false);lk.n=(lk.n||0)+1;
    if(lk.n>=5){lk.n=0;lk.ate=Date.now()+5*60000;err.textContent='Muitas tentativas erradas. Acesso bloqueado por 5 minutos.'}else err.textContent=`Senha incorreta. Restam ${5-lk.n} tentativa(s).`;
    salvarLock(lk);return}
   if(hashLegado(alvo)){const nh=await hashSenha(s);if(perfil==='gerente')P.gerente.senhaHash=nh;else P.donoSenhaHash=nh;salvarProjetos()}}
  salvarLock({n:0,ate:0});registrar(nome,perfil,true);iniciar(nome,perfil)}}
function vFrequencia(){
 const a=lerAc(),R={},f=q=>new Date(q).toLocaleString('pt-BR');
 a.filter(x=>x.ok).forEach(x=>{const k=x.nome.toLowerCase()+'|'+x.perfil;const r=R[k]||(R[k]={nome:x.nome,perfil:x.perfil,n:0,ult:''});r.n++;r.ult=x.quando});
 const tab=(c,l)=>`<div class="table-responsive"><table class="table tabela"><thead><tr>${c.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${l}</tbody></table></div>`;
 return head('Frequência de acessos',btn('freqcsv','Exportar CSV'))+'<h2 class="h5">Resumo por pessoa</h2>'+
  (Object.keys(R).length?tab(['Nome','Perfil','Entradas','Última entrada'],Object.values(R).sort((x,y)=>y.n-x.n).map(r=>`<tr><td>${esc(r.nome)}</td><td>${PERFIS[r.perfil]}</td><td>${r.n}</td><td>${f(r.ult)}</td></tr>`).join('')):'<div class="vazio">Nenhuma entrada registrada.</div>')+
  '<h2 class="h5 mt-4">Registro completo</h2>'+tab(['Data e hora','Nome','Perfil','Resultado'],[...a].reverse().map(x=>`<tr><td>${f(x.quando)}</td><td>${esc(x.nome)}</td><td>${PERFIS[x.perfil]}</td><td>${x.ok?'<span class="badge text-bg-success">Entrou</span>':'<span class="badge text-bg-danger">Senha errada</span>'}</td></tr>`).join(''))}
ACOES.freqcsv=async()=>baixar('reune-frequencia.csv',toCSV([['Data e hora','Nome','Perfil','Resultado'],...lerAc().map(x=>[new Date(x.quando).toLocaleString('pt-BR'),x.nome,PERFIS[x.perfil],x.ok?'Entrou':'Senha errada'])]));
aplicar();
const U=(()=>{try{return JSON.parse(sessionStorage.getItem('reune-usuario')||'null')}catch(e){return null}})();
if(papel&&U&&U.projeto===P.id){$('#nomeEspaco').textContent=P.nomeEspaco+' · '+U.nome+' ('+PERFIS[U.perfil]+')';executarAutomacoes();rota()}
else{papel=null;sessionStorage.removeItem('reune-papel');mostrarEntrada()}

// ===== Sessão: sai sozinha após 30 minutos sem uso =====
let ultimoAtivo=Date.now();
function verificarInatividade(){
 if(papel&&Date.now()-ultimoAtivo>30*60*1000){sessionStorage.removeItem('reune-papel');sessionStorage.removeItem('reune-usuario');alert('Sessão encerrada por inatividade. Entre novamente.');location.reload()}}
['click','keydown','touchstart','mousemove'].forEach(ev=>document.addEventListener(ev,()=>{ultimoAtivo=Date.now()},{passive:true}));
setInterval(verificarInatividade,30000);