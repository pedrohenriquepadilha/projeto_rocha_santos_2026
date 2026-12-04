// Lista de projetos já criados (guardados no navegador) e projeto de demonstração
(function () {
  const lista = document.getElementById('listaProjetos');
  if (!lista) return;

  const RAMOS = {
    construcao: 'Construção e reformas', comercio: 'Comércio e varejo', servicos: 'Prestação de serviços',
    industria: 'Indústria', saude: 'Saúde e bem-estar', educacao: 'Educação',
    alimentacao: 'Alimentação', tecnologia: 'Tecnologia', outro: 'Outro'
  };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ler = () => { try { return JSON.parse(localStorage.getItem('reune-projetos') || '[]'); } catch (e) { return []; } };
  async function hash(t) {
    if (!(window.crypto && crypto.subtle)) return null;
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }

  // ===== Demonstração: tudo fictício, datas relativas a hoje =====
  async function criarDemo() {
    const dono = await hashSenha('demo123'), ger = await hashSenha('gerente123');
    if (!dono) { alert('Abra o site pelo Live Server (127.0.0.1 ou localhost) para carregar a demonstração.'); return; }
    const iso = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv'); };
    const id = 'demo' + Date.now().toString(36), c = iso(-20);
    const cli = [['Maria Exemplo','Pessoa física','São Paulo'],['Padaria Modelo ME','Empresa','Campinas'],['Condomínio Jardim Fictício','Empresa','Jundiaí'],['João Teste','Pessoa física','Santos'],['Distribuidora Amostra Ltda','Fornecedor','Osasco']]
      .map((x, i) => ({ id: 'c' + i, nome: x[0], tipo: x[1], documento: '', telefone: '(11) 90000-000' + i, email: 'contato' + i + '@exemplo.com.br', cidade: x[2] + ', SP', obs: 'Cadastro fictício', criadoEm: c }));
    const it = (d, t, q, v) => ({ desc: d, tipo: t, un: 'un', qtd: q, valor: v });
    const orc = [
      ['Maria Exemplo','Reforma da cozinha','Aprovado',[it('Demolição e retirada','Mão de obra',1,2400),it('Revestimento','Material',24,85),it('Bancada em granito','Material',1,3200)],200,-18],
      ['Padaria Modelo ME','Pintura da fachada','Em análise',[it('Pintura externa','Mão de obra',1,3800),it('Tinta acrílica','Material',12,190)],0,-6],
      ['Condomínio Jardim Fictício','Manutenção do telhado','Novo',[it('Revisão do telhado','Mão de obra',1,2600),it('Telhas de reposição','Material',40,12)],100,-2],
      ['João Teste','Ampliação de varanda','Recusado',[it('Mão de obra','Mão de obra',1,9800),it('Estrutura metálica','Equipamento',1,4200)],0,-30]
    ].map((x, i) => ({ id: 'o' + i, num: i + 1, cliente: x[0], servico: x[1], local: 'Endereço fictício, ' + (i + 1) * 100, responsavel: 'Ana Exemplo', itens: x[3], desconto: x[4], validade: iso(x[5] + 10), status: x[2], inicio: iso(x[5] + 15), termino: iso(x[5] + 45), pagamento: i === 0 ? 'Parcelado' : 'À vista', condPag: i === 0 ? '3x sem juros' : '', garantia: '90 dias', obs: '', criadoEm: iso(x[5]) }));
    const f = (tipo, d, cl, v, venc, st, ex) => ({ id: 'f' + Math.random().toString(36).slice(2, 7), tipo, descricao: d, cliente: cl, valor: v, vencimento: iso(venc), status: st, multa: 2, mora: 1, criadoEm: c, ...ex });
    const par = (k, v, venc, st) => f('A receber', 'Reforma da cozinha (' + k + '/3)', 'Maria Exemplo', v, venc, st, { grupo: 'g1', gdesc: 'Reforma da cozinha', parcela: k + '/3', juros: 'Sem juros' });
    const fin = [
      par(1, 3133.33, -16, 'Pago'), par(2, 3133.33, 2, 'Pendente'), par(3, 3133.34, 32, 'Pendente'),
      f('A receber', 'Manutenção mensal', 'Padaria Modelo ME', 900, -5, 'Pendente'), f('A receber', 'Serviço de pintura', 'Condomínio Jardim Fictício', 4200, 14, 'Pendente'),
      f('A pagar', 'Material elétrico', 'Distribuidora Amostra Ltda', 1250, 3, 'Pendente'), f('A pagar', 'Aluguel do escritório', '', 2800, 9, 'Pendente'),
      f('A pagar', 'Folha de pagamento', '', 14500, 6, 'Pendente'), f('A receber', 'Obra concluída', 'João Teste', 6000, -41, 'Pago'),
      f('A pagar', 'Aluguel do escritório', '', 2800, -21, 'Pago'), f('A receber', 'Reforma anterior', 'Maria Exemplo', 7500, -72, 'Pago'), f('A pagar', 'Materiais', 'Distribuidora Amostra Ltda', 3900, -66, 'Pago')
    ];
    const rh = [['Ana Exemplo','Engenheira civil',9200,15],['Bruno Teste','Mestre de obras',5400,null],['Carla Modelo','Administrativo',3600,40],['Diego Amostra','Pedreiro',3100,null]]
      .map((x, i) => ({ id: 'r' + i, nome: x[0], cargo: x[1], admissao: iso(-900 + i * 120), salario: x[2], feriasIni: x[3] ? iso(x[3]) : '', feriasFim: x[3] ? iso(x[3] + 19) : '', obs: 'Dados fictícios', criadoEm: c }));
    const docs = [['Alvará de funcionamento','Alvará',20],['Seguro da obra','Fiscal',-3],['Certidão negativa de débitos','Certidão',45],['Contrato social','Contrato','']]
      .map((x, i) => ({ id: 'd' + i, titulo: x[0], categoria: x[1], vencimento: x[2] === '' ? '' : iso(x[2]), obs: '', criadoEm: c }));
    const ag = [['Visita técnica — Padaria Modelo',0,'09:00','Cliente'],['Reunião de equipe',1,'08:30','Interno'],['Entrega de orçamento',2,'14:00','Cliente'],['Vistoria do telhado',4,'10:00','Cliente'],['Treinamento de segurança',7,'13:30','Interno'],['Início da reforma da cozinha',9,'08:00','Cliente']]
      .map((x, i) => ({ id: 'a' + i, titulo: x[0], data: iso(x[1]), hora: x[2], tipo: x[3], obs: '', criadoEm: c }));
    const pl = [{ id: 'p0', nome: 'Controle de materiais', cab: ['Material','Qtd','Custo unitário','Data da compra'], tipos: ['Texto','Número','Moeda','Data'], calc: ['Contagem','Soma','Média','Nenhum'],
      linhas: [['Cimento 50kg','40','38,90',iso(-12)],['Areia média (m³)','6','120',iso(-12)],['Tijolo (milheiro)','3','890',iso(-9)],['Tinta acrílica 18L','8','310',iso(-4)],['Fio 2,5mm (rolo)','5','265',iso(-2)]] }];
    const proj = { id, demo: true, empresa: 'Construtora Exemplo Ltda', fantasia: 'Exemplo Obras', documento: '11.222.333/0001-81', telefone: '(11) 90000-0000', email: 'contato@exemplo.com.br',
      endereco: 'Rua Exemplo, 100, Centro, 00000-000', cidade: 'Cidade Exemplo, SP', ramo: 'construcao', ramoOutro: '', tamanho: 'Pequena (até 20 pessoas)', funcionarios: 4,
      objetivo: 'Demonstração do Reúne com dados fictícios.', modulos: ['planilhas','clientes','orcamentos','financeiro','rh','docs','agenda'],
      nomeEspaco: 'Demonstração Reúne', cor: '--c-docs', gerente: { ativo: true, senhaHash: ger }, donoSenhaHash: dono, criadoEm: new Date().toISOString() };
    try {
      localStorage.setItem('reune-projetos', JSON.stringify([...ler(), proj]));
      localStorage.setItem('reune-dados-' + id, JSON.stringify({ planilhas: pl, clientes: cli, financeiro: fin, orcamentos: orc, rh, docs, agenda: ag }));
      abrir(id);
    } catch (e) { alert('Não foi possível salvar a demonstração neste navegador.'); }
  }
  function abrir(id) {
    localStorage.setItem('reune-projeto-ativo', id);
    sessionStorage.removeItem('reune-papel');
    window.location.href = 'painel.html';
  }

  const cartaoDemo = () => `<div class="col-md-6 col-lg-4"><article class="modulo" style="--c:var(--c-docs)">
    <h3>Demonstração</h3><p class="proj-meta">Explore o Reúne com dados fictícios: clientes, orçamentos, financeiro, equipe, documentos e agenda.</p>
    <div class="proj-acoes"><button class="btn btn-reune btn-sm" type="button" data-demo>Carregar demonstração</button></div></article></div>`;

  function desenhar() {
    const projetos = ler();
    const cards = projetos.map(p => {
      const cor = /^--[\w-]+$/.test(p.cor) ? p.cor : '--petroleo';
      const data = p.criadoEm ? new Date(p.criadoEm).toLocaleDateString('pt-BR') : '';
      const n = (p.modulos || []).length;
      return `<div class="col-md-6 col-lg-4"><article class="modulo" style="--c:var(${cor})">
        <h3>${esc(p.nomeEspaco || p.empresa)}${p.demo ? ' <span class="badge text-bg-secondary">demo</span>' : ''}</h3>
        <p class="proj-meta">${esc(p.empresa)} · ${esc(RAMOS[p.ramo] || p.ramo)}<br>${n} módulo${n === 1 ? '' : 's'} · criado em ${esc(data)}${p.demo ? '<br>Senhas: Dono e RH <b>demo123</b> · Gerente <b>gerente123</b>' : ''}</p>
        <div class="proj-acoes">
          <button class="btn btn-reune btn-sm" type="button" data-abrir="${esc(p.id)}">Abrir</button>
          <button class="btn btn-outline-reune btn-sm" type="button" data-excluir="${esc(p.id)}">Excluir</button>
        </div></article></div>`;
    }).join('');
    const novo = `<div class="col-md-6 col-lg-4"><article class="modulo" style="--c:var(--apoio)">
        <h3>Novo projeto</h3><p>Crie o espaço de outra empresa.</p>
        <div class="proj-acoes"><a class="btn btn-outline-reune btn-sm" href="criar-projeto.html">Criar projeto</a></div></article></div>`;
    const rest = `<div class="col-md-6 col-lg-4"><article class="modulo" style="--c:var(--apoio)">
        <h3>Restaurar backup</h3><p class="proj-meta">Recria um projeto a partir de um arquivo de backup (.json) baixado no Reúne. As senhas não vão no arquivo, então você criará de novo.</p>
        <div class="proj-acoes"><label class="btn btn-outline-reune btn-sm mb-0">Escolher arquivo<input type="file" id="fImpBkp" accept=".json,application/json" hidden></label></div></article></div>`;
    lista.innerHTML = cards + novo + (projetos.some(p => p.demo) ? '' : cartaoDemo()) + rest;
  }

  lista.addEventListener('click', e => {
    const a = e.target.closest('[data-abrir]'), x = e.target.closest('[data-excluir]'), d = e.target.closest('[data-demo]');
    try {
      if (d) criarDemo();
      else if (a) abrir(a.dataset.abrir);
      else if (x) {
        const id = x.dataset.excluir, p = ler().find(q => q.id === id);
        if (!p || !confirm(`Excluir o projeto "${p.nomeEspaco || p.empresa}" e todos os dados dele? Não dá para desfazer.`)) return;
        localStorage.setItem('reune-projetos', JSON.stringify(ler().filter(q => q.id !== id)));
        localStorage.removeItem('reune-dados-' + id);
        localStorage.removeItem('reune-acessos-' + id);
        localStorage.removeItem('reune-lock-' + id);
        if (localStorage.getItem('reune-projeto-ativo') === id) localStorage.removeItem('reune-projeto-ativo');
        desenhar();
      }
    } catch (err) { alert('Não foi possível acessar o armazenamento do navegador.'); }
  });

  // ===== Restaurar backup como novo projeto =====
  const DADOS = ['planilhas','clientes','financeiro','orcamentos','rh','docs','agenda','ponto','os'];
  const MODS = ['planilhas','clientes','orcamentos','financeiro','os','rh','docs','agenda'];
  function restaurar(o) {
    const p = o && o.projeto;
    if (!p || typeof p !== 'object' || typeof p.empresa !== 'string' || !o.dados || typeof o.dados !== 'object') throw new Error('invalido');
    const id = 'r' + Date.now().toString(36), dados = {};
    DADOS.forEach(k => {
      const v = Array.isArray(o.dados[k]) ? o.dados[k] : [];
      dados[k] = v.filter(x => x && typeof x === 'object' && !Array.isArray(x)).map(x => ({ ...x, id: String(x.id ?? '').replace(/[^\w-]/g, '') || Math.random().toString(36).slice(2, 9) }));
    });
    const proj = { ...p, id, modulos: (Array.isArray(p.modulos) ? p.modulos : []).filter(m => MODS.includes(m)),
      cor: /^--[\w-]+$/.test(p.cor) ? p.cor : '--petroleo', gerente: { ativo: !!(p.gerente && p.gerente.ativo), senhaHash: null }, restauradoEm: new Date().toISOString() };
    delete proj.donoSenhaHash; delete proj.demo;
    if (!proj.modulos.length) proj.modulos = ['planilhas'];
    localStorage.setItem('reune-projetos', JSON.stringify([...ler(), proj]));
    localStorage.setItem('reune-dados-' + id, JSON.stringify(dados));
    return proj;
  }
  lista.addEventListener('change', e => {
    if (e.target.id !== 'fImpBkp' || !e.target.files[0]) return;
    const arq = e.target.files[0]; e.target.value = '';
    if (arq.size > 8 * 1024 * 1024) { alert('Arquivo grande demais para ser um backup do Reúne.'); return; }
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const proj = restaurar(JSON.parse(String(rd.result)));
        desenhar();
        alert(`Backup restaurado como o projeto "${proj.nomeEspaco || proj.empresa}".\n\nNo primeiro acesso, crie a senha do Dono e RH.${proj.gerente.ativo ? ' Os gerentes terão uma nova senha definida em Configurações.' : ''}`);
      } catch (err) { alert('Este arquivo não parece ser um backup válido do Reúne.'); }
    };
    rd.readAsText(arq);
  });

  desenhar();
})();