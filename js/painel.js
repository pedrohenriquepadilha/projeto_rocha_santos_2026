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
const D={planilhas:[],clientes:[],orcamentos:[],rh:[],docs:[],agenda:[]};
try{Object.assign(D,JSON.parse(localStorage.getItem(KD)||'{}'))}catch(e){}
const salvar=()=>{try{localStorage.setItem(KD,JSON.stringify(D))}catch(e){alert('Não foi possível salvar neste navegador.')}};
const salvarProjetos=()=>localStorage.setItem('reune-projetos',JSON.stringify(projetos));
async function gerarHash(t){if(window.crypto&&crypto.subtle){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}return null}

// Reúne | estado da sessão e permissões
let papel=sessionStorage.getItem('reune-papel'), folhaId=null, busca='';
const ativo=m=>P.modulos.includes(m)&&!(papel==='gerente'&&m==='rh');

// Reúne | base comum dos módulos: lista, formulário, exportação

const SPEC={};   // cada módulo se registra aqui
const ACOES={};  // cada ação de botão (data-a) se registra aqui
const head=(t,a='')=>`<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3"><h1 class="h2 mb-0">${t}</h1><div class="d-flex flex-wrap gap-2">${a}</div></div>`;
const btn=(a,t,x='',cl='btn-outline-reune')=>`<button class="btn ${cl} btn-sm" data-a="${a}" ${x}>${t}</button>`;


function cell(m,r,k){const S=SPEC[m];if(S.fmt&&S.fmt[k])return S.fmt[k](r);const c=(S.campos||[]).find(x=>x.k===k);return c&&c.t==='date'?dt(r[k]):esc(r[k]);}
function vLista(m){
 const S=SPEC[m]; let L=[...D[m]]; if(S.ord)L.sort((a,b)=>S.ord(a).localeCompare(S.ord(b)));
 return head(S.nome,btn('novo','Novo '+S.item,`data-m="${m}"`,'btn-reune')+btn('csv','Exportar CSV',`data-m="${m}"`))+
 (L.length?`<div class="table-responsive"><table class="table tabela"><thead><tr>${S.col.map(c=>`<th>${c[1]}</th>`).join('')}<th></th></tr></thead><tbody>${L.map(r=>`<tr>${S.col.map(c=>`<td>${cell(m,r,c[0])}</td>`).join('')}<td class="text-end text-nowrap">${S.extra?S.extra(r):''}${btn('edit','Editar',`data-m="${m}" data-id="${r.id}"`)} ${btn('del','Excluir',`data-m="${m}" data-id="${r.id}"`)}</td></tr>`).join('')}</tbody></table></div>`:`<div class="vazio">Nenhum registro ainda. Clique em "Novo ${S.item}" para começar.</div>`);
}
let ctx=null; const modal=()=>bootstrap.Modal.getOrCreateInstance($('#modal'));
function abrirForm(m,id){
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
 const {m,id}=ctx,S=SPEC[m],o={};let ok=true;
 S.campos.forEach(c=>{const el=$('#f_'+c.k);o[c.k]=c.t==='number'?(el.value===''?'':+el.value):el.value.trim();const bad=c.req&&!el.value.trim();el.classList.toggle('is-invalid',bad);if(bad)ok=false});
 if(!ok)return;
 if(id)Object.assign(D[m].find(x=>x.id===id),o);else D[m].push({id:uid(),...o});
 salvar();modal().hide();rota();
};


ACOES.novo=async({m,id,e})=>{
 abrirForm(m);
};
ACOES.edit=async({m,id,e})=>{
 abrirForm(m,id);
};
ACOES.del=async({m,id,e})=>{
 {if(confirm('Excluir este registro?')){D[m]=D[m].filter(x=>x.id!==id);salvar();rota()}}
};
ACOES.csv=async({m,id,e})=>{
 {const S=SPEC[m];baixar(`reune-${m}.csv`,toCSV([S.campos.map(c=>c.l),...D[m].map(r=>S.campos.map(c=>r[c.k]))]))}
};

// Reúne | módulo Planilhas
SPEC.planilhas={nome:'Planilhas',cor:'--c-planilhas'};
const num=v=>{v=String(v??'').trim();if(v==='')return null;const n=v.includes(',')?parseFloat(v.replace(/\./g,'').replace(',','.')):Number(v);return isNaN(n)?null:n};
function rodape(f){const s=f.cab.map((_,i)=>{const v=f.linhas.map(l=>num(l[i])).filter(x=>x!==null);return v.length?v.reduce((a,b)=>a+b,0).toLocaleString('pt-BR',{maximumFractionDigits:2}):''});return s.some(x=>x)?`<tfoot><tr>${s.map(x=>`<td class="fw-bold px-3">${x?'Σ '+x:''}</td>`).join('')}<td></td></tr></tfoot>`:''}
function vPlanilhas(){
 const f=D.planilhas.find(x=>x.id===folhaId);
 if(!f){folhaId=null;return head('Planilhas',btn('fnova','Nova planilha','','btn-reune')+`<label class="btn btn-outline-reune btn-sm mb-0">Importar CSV<input type="file" id="fImp" accept=".csv,text/csv" hidden></label>`)+
  (D.planilhas.length?`<div class="row g-3">${D.planilhas.map(p=>`<div class="col-md-6 col-xl-4"><a href="#planilhas" class="kpi" style="--c:var(--c-planilhas)" data-a="fabrir" data-id="${p.id}"><b>${esc(p.nome)}</b>${p.linhas.length} linhas · ${p.cab.length} colunas</a></div>`).join('')}</div>`:'<div class="vazio">Nenhuma planilha ainda. Crie uma ou importe um CSV (no Excel: Salvar como CSV).</div>');}
 return head(esc(f.nome),btn('fvoltar','Voltar')+btn('flinha','+ Linha')+btn('fcol','+ Coluna')+btn('fmcol','− Coluna')+btn('fcsv','Exportar CSV')+btn('fdel','Excluir'))+
 `<div class="table-responsive"><table class="table planilha"><thead><tr>${f.cab.map((h,i)=>`<th><input class="cel cab" data-c="${i}" value="${esc(h)}" aria-label="Cabeçalho ${i+1}"></th>`).join('')}<th></th></tr></thead><tbody>${f.linhas.map((l,r)=>`<tr>${f.cab.map((_,i)=>`<td><input class="cel" data-r="${r}" data-c="${i}" value="${esc(l[i]??'')}"></td>`).join('')}<td><button class="btn btn-sm" type="button" data-a="fdlinha" data-r="${r}" aria-label="Excluir linha ${r+1}">✕</button></td></tr>`).join('')}</tbody>${rodape(f)}</table></div>`;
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

// Reúne | módulo Clientes
SPEC.clientes={nome:'Clientes',item:'cliente',cor:'--c-clientes',
 campos:[{k:'nome',l:'Nome ou razão social',t:'text',req:1},{k:'tipo',l:'Tipo',t:'select',o:['Pessoa física','Empresa','Fornecedor']},{k:'documento',l:'CPF ou CNPJ',t:'text'},{k:'telefone',l:'Telefone / WhatsApp',t:'text'},{k:'email',l:'E-mail',t:'email'},{k:'cidade',l:'Cidade',t:'text'},{k:'obs',l:'Observações',t:'area'}],
 col:[['nome','Nome'],['tipo','Tipo'],['telefone','Telefone'],['email','E-mail'],['historico','Orçamentos']]};
SPEC.clientes.fmt={historico:r=>{const o=D.orcamentos.filter(x=>String(x.cliente||'').trim().toLowerCase()===String(r.nome||'').trim().toLowerCase());if(!o.length)return '—';const ap=o.filter(x=>x.status==='Aprovado').reduce((s,x)=>s+(+x.qtd||0)*(+x.valor||0),0);return `${o.length} (${brl(ap)} aprovado)`}};
SPEC.clientes.extra=r=>{const d=String(r.telefone||'').replace(/\D/g,'');return d.length>=10?`<a class="btn btn-outline-reune btn-sm" href="https://wa.me/${d.length<=11?'55'+d:d}" target="_blank" rel="noopener">WhatsApp</a> `:''};

// Reúne | módulo Orçamentos
SPEC.orcamentos={nome:'Orçamentos',item:'orçamento',cor:'--c-orcamentos',
  campos:[{k:'cliente',l:'Cliente',t:'text',req:1,lista:'clientes'},{k:'servico',l:'Serviço',t:'text',req:1},{k:'qtd',l:'Quantidade',t:'number',def:1},{k:'valor',l:'Valor unitário (R$)',t:'number'},{k:'status',l:'Status',t:'select',o:['Novo','Em análise','Aprovado','Recusado']}],
  col:[['cliente','Cliente'],['servico','Serviço'],['total','Total'],['status','Status']]};
SPEC.orcamentos.fmt={total:r=>brl((+r.qtd||0)*(+r.valor||0))};
SPEC.orcamentos.extra=r=>btn('pdf','PDF',`data-id="${r.id}"`)+' ';
SPEC.orcamentos.avisos=()=>{const p=D.orcamentos.filter(o=>['Novo','Em análise'].includes(o.status)).length;return p?[{t:`${p} orçamento(s) aguardando resposta`,m:'orcamentos',b:'#D98E04'}]:[]};
function pdf(id){
 const o=D.orcamentos.find(x=>x.id===id),t=(+o.qtd||0)*(+o.valor||0),w=window.open('','_blank');
 if(!w){alert('Permita pop-ups para gerar o PDF.');return}
 w.document.write(`<!doctype html><meta charset="utf-8"><title>Orçamento ${esc(o.cliente)}</title><style>body{font:16px system-ui,sans-serif;margin:3rem;color:#1E2430}h1{color:#1F3A5F}table{width:100%;border-collapse:collapse;margin:2rem 0}td,th{border-bottom:1px solid #ccc;padding:.6rem;text-align:left}</style>${P.logo&&/^data:image\/(png|jpeg);base64,/.test(P.logo)?`<img src="${P.logo}" alt="" style="max-height:70px;display:block;margin-bottom:1rem">`:''}<h1>${esc(P.empresa)}</h1><p>Orçamento para <b>${esc(o.cliente)}</b><br>Data: ${new Date().toLocaleDateString('pt-BR')} · Situação: ${esc(o.status)}</p><table><tr><th>Serviço</th><th>Qtd</th><th>Unitário</th><th>Total</th></tr><tr><td>${esc(o.servico)}</td><td>${+o.qtd||0}</td><td>${brl(o.valor)}</td><td>${brl(t)}</td></tr></table><h2>Total: ${brl(t)}</h2><script>onload=()=>print()<\/script>`);
 w.document.close();
}


ACOES.pdf=({id})=>pdf(id);

// Reúne | módulo Funcionários e RH
SPEC.rh={nome:'Funcionários e RH',item:'funcionário',cor:'--c-rh',
  campos:[{k:'nome',l:'Nome',t:'text',req:1},{k:'cargo',l:'Cargo',t:'text'},{k:'admissao',l:'Admissão',t:'date'},{k:'salario',l:'Salário (R$)',t:'number'},{k:'feriasIni',l:'Início das férias',t:'date'},{k:'feriasFim',l:'Fim das férias',t:'date'},{k:'obs',l:'Atestados, contratos e observações',t:'area'}],
  col:[['nome','Nome'],['cargo','Cargo'],['admissao','Admissão'],['salario','Salário'],['ferias','Férias']]};
SPEC.rh.fmt={salario:r=>r.salario===''||r.salario==null?'':brl(r.salario),ferias:r=>r.feriasIni?dt(r.feriasIni)+(r.feriasFim?' a '+dt(r.feriasFim):''):''};
SPEC.rh.avisos=()=>D.rh.filter(f=>{if(!f.feriasIni)return false;const n=dias(f.feriasIni);return n>=0&&n<=30}).map(f=>({t:`Férias de ${f.nome} começam em ${dias(f.feriasIni)} dia(s)`,m:'rh',b:'#5B6CD9'}));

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

// Reúne | tela inicial do painel e avisos
function alertas(){return P.modulos.filter(ativo).flatMap(m=>SPEC[m].avisos?SPEC[m].avisos():[]);}
function vPainel(){
 const av=alertas();
 return head('Painel')+`<div class="row g-3 mb-4">${P.modulos.filter(ativo).map(m=>`<div class="col-6 col-lg-4 col-xl"><a class="kpi" style="--c:var(${SPEC[m].cor})" href="#${m}"><b>${D[m].length}</b>${SPEC[m].nome}</a></div>`).join('')}</div>
 <h2 class="h4">Pendências e avisos</h2>`+(av.length?av.map(x=>`<a class="aviso" style="--b:${x.b}" href="#${x.m}">${esc(x.t)}</a>`).join(''):'<div class="vazio">Nada pendente por enquanto.</div>')+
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
function vConfig(){
 return head('Configurações')+`<div class="row g-3"><div class="col-lg-7">
 <label class="form-label" for="cNome">Nome do espaço</label><input class="form-control mb-3" id="cNome" value="${esc(P.nomeEspaco)}">
 <span class="form-label d-block">Cor principal</span><div class="cores mb-3">${['--petroleo','--c-planilhas','--c-orcamentos','--c-rh','--c-docs','--c-agenda'].map(v=>`<label style="--c:var(${v})"><input type="radio" name="cCor" value="${v}" ${P.cor===v?'checked':''} aria-label="${v}"><span></span></label>`).join('')}</div>
 <span class="form-label d-block">Módulos (retirar só oculta, os dados continuam guardados)</span>
 ${Object.keys(SPEC).map(m=>`<div class="form-check"><input class="form-check-input" type="checkbox" id="m_${m}" value="${m}" ${P.modulos.includes(m)?'checked':''}><label class="form-check-label" for="m_${m}">${SPEC[m].nome}</label></div>`).join('')}
 <label class="form-label mt-3" for="cLogo">Logo da empresa (aparece no PDF do orçamento)</label><input class="form-control mb-1" id="cLogo" type="file" accept="image/png,image/jpeg"><div class="small text-secondary">${P.logo?'Já existe uma logo salva. Envie outra para trocar.':'PNG ou JPG, até 300 KB.'}</div><label class="form-label mt-3" for="cSenha">Nova senha dos gerentes (deixe em branco para manter)</label><input class="form-control mb-3" id="cSenha" type="password" minlength="6" autocomplete="new-password">
 <div class="d-flex flex-wrap gap-2">${btn('salvarcfg','Salvar alterações','','btn-reune')}${btn('bkp','Baixar backup (JSON)')}</div><div class="text-danger small mt-2" id="cErro"></div></div>
 <div class="col-lg-5"><h2 class="h5">Seus projetos</h2>${projetos.map(p=>`<div class="aviso" style="--b:var(${p.cor})">${esc(p.nomeEspaco)} ${p.id===P.id?'<span class="badge text-bg-secondary">atual</span>':btn('trocar','Abrir',`data-id="${p.id}"`)}</div>`).join('')}<a class="btn btn-outline-reune btn-sm" href="criar-projeto.html">Novo projeto</a></div></div>`;
}


ACOES.bkp=async({m,id,e})=>{
 baixar(`reune-backup-${P.id}.json`,JSON.stringify({projeto:{...P,gerente:{ativo:P.gerente.ativo}},dados:D},null,2),'application/json');
};
ACOES.trocar=async({m,id,e})=>{
 {localStorage.setItem('reune-projeto-ativo',id);sessionStorage.removeItem('reune-papel');location.reload()}
};
ACOES.salvarcfg=async({m,id,e})=>{
 {
  const mods=$$('[id^="m_"]:checked').map(x=>x.value);
  if(!mods.length){$('#cErro').textContent='Mantenha pelo menos um módulo.';return}
  const s=$('#cSenha').value;
  if(s&&s.length<6){$('#cErro').textContent='A senha precisa ter pelo menos 6 caracteres.';return}
  P.nomeEspaco=$('#cNome').value.trim()||P.nomeEspaco;P.cor=$('input[name="cCor"]:checked').value;P.modulos=mods;
  if(s){P.gerente={ativo:true,senhaHash:await gerarHash(s)}}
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
 $('#menu').innerHTML=it('painel','Painel')+P.modulos.filter(ativo).map(m=>it(m,SPEC[m].nome,SPEC[m].cor)).join('')+(papel==='gerente'?'':it('config','Configurações'))+'<div class="rodape-menu"><a href="index.html">← Voltar ao início</a><a href="index.html#projetos">Meus projetos</a></div>';
}
function rota(){
 let h=location.hash.slice(1)||'painel';
 if(h==='config'&&papel==='gerente')h='painel';
 const v=h==='busca'?vBusca:h==='config'?vConfig:SPEC[h]&&ativo(h)?(SPEC[h].vista||(()=>vLista(h))):vPainel;
 $('#conteudo').innerHTML=v(); menu(); $('#nAvisos').textContent=alertas().length; $('#menu').classList.remove('aberto');
}
window.addEventListener('hashchange',()=>{folhaId=null;rota()});

// Reúne | eventos globais
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const {m,id}=b.dataset;const g=ACOES[b.dataset.a];if(g)g({m,id,e});});
$('#menuBtn').onclick=()=>$('#menu').classList.toggle('aberto');
$('#sair').onclick=()=>{sessionStorage.removeItem('reune-papel');location.reload()};

// Reúne | entrada como dono/RH ou gerente
function aplicar(){$('#nomeEspaco').textContent=P.nomeEspaco;document.title=P.nomeEspaco+' | Reúne';document.documentElement.style.setProperty('--acao',`var(${P.cor})`)}
function iniciar(p){papel=p;sessionStorage.setItem('reune-papel',p);$('#entrada').hidden=true;rota()}
aplicar();
if(papel){rota()}else{
 $('#entrada').hidden=false;$('#entEspaco').textContent=P.nomeEspaco;$('#entGerente').hidden=!P.gerente.ativo;
 $('#entDono').onclick=()=>iniciar('dono');
 $('#entOk').onclick=async()=>{const h=await gerarHash($('#entSenha').value);
  if(h&&h===P.gerente.senhaHash)iniciar('gerente');else $('#entErro').textContent='Senha incorreta.'};
}