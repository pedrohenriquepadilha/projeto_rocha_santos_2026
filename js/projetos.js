// Lista de projetos já criados (guardados no navegador)
(function () {
  const lista = document.getElementById('listaProjetos');
  if (!lista) return;

  const RAMOS = {
    construcao: 'Construção e reformas', comercio: 'Comércio e varejo', servicos: 'Prestação de serviços',
    industria: 'Indústria', saude: 'Saúde e bem-estar', educacao: 'Educação',
    alimentacao: 'Alimentação', tecnologia: 'Tecnologia', outro: 'Outro'
  };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function ler() {
    try { return JSON.parse(localStorage.getItem('reune-projetos') || '[]'); } catch (e) { return []; }
  }

  function desenhar() {
    const projetos = ler();
    if (!projetos.length) {
      lista.innerHTML = `<div class="col-12"><div class="modulo" style="--c:var(--apoio)">
        <h3>Nenhum projeto ainda</h3>
        <p>Quando você criar o primeiro, ele aparece aqui.</p>
        <div class="proj-acoes"><a class="btn btn-reune" href="criar-projeto.html">Criar meu primeiro projeto</a></div>
      </div></div>`;
      return;
    }
    lista.innerHTML = projetos.map(p => {
      const cor = /^--[\w-]+$/.test(p.cor) ? p.cor : '--petroleo';
      const data = p.criadoEm ? new Date(p.criadoEm).toLocaleDateString('pt-BR') : '';
      const n = (p.modulos || []).length;
      return `<div class="col-md-6 col-lg-4"><article class="modulo" style="--c:var(${cor})">
        <h3>${esc(p.nomeEspaco || p.empresa)}</h3>
        <p class="proj-meta">${esc(p.empresa)} · ${esc(RAMOS[p.ramo] || p.ramo)}<br>${n} módulo${n === 1 ? '' : 's'} · criado em ${esc(data)}</p>
        <div class="proj-acoes">
          <button class="btn btn-reune btn-sm" type="button" data-abrir="${esc(p.id)}">Abrir</button>
          <button class="btn btn-outline-reune btn-sm" type="button" data-excluir="${esc(p.id)}">Excluir</button>
        </div>
      </article></div>`;
    }).join('') + `<div class="col-md-6 col-lg-4"><article class="modulo" style="--c:var(--apoio)">
        <h3>Novo projeto</h3><p>Crie o espaço de outra empresa.</p>
        <div class="proj-acoes"><a class="btn btn-outline-reune btn-sm" href="criar-projeto.html">Criar projeto</a></div>
      </article></div>`;
  }

  lista.addEventListener('click', e => {
    const abrir = e.target.closest('[data-abrir]');
    const excluir = e.target.closest('[data-excluir]');
    try {
      if (abrir) {
        localStorage.setItem('reune-projeto-ativo', abrir.dataset.abrir);
        sessionStorage.removeItem('reune-papel'); // pede a entrada de novo
        window.location.href = 'painel.html';
      } else if (excluir) {
        const id = excluir.dataset.excluir;
        const p = ler().find(x => x.id === id);
        if (!p || !confirm(`Excluir o projeto "${p.nomeEspaco || p.empresa}" e todos os dados dele? Não dá para desfazer.`)) return;
        localStorage.setItem('reune-projetos', JSON.stringify(ler().filter(x => x.id !== id)));
        localStorage.removeItem('reune-dados-' + id);
        if (localStorage.getItem('reune-projeto-ativo') === id) localStorage.removeItem('reune-projeto-ativo');
        desenhar();
      }
    } catch (err) { alert('Não foi possível acessar o armazenamento do navegador.'); }
  });

  desenhar();
})();