// ===== Dados =====
const MODULOS = [
  { id: 'planilhas',  nome: 'Planilhas',        desc: 'Tabelas e controles, com importação de Excel e CSV', cor: '--c-planilhas' },
  { id: 'clientes',    nome: 'Clientes',         desc: 'Cadastro de clientes e fornecedores com histórico',   cor: '--c-clientes' },
  { id: 'orcamentos', nome: 'Orçamentos',       desc: 'Cálculo automático e PDF com a logo da empresa',      cor: '--c-orcamentos' },
  { id: 'financeiro', nome: 'Financeiro',       desc: 'Contas a pagar e a receber, com resumo do caixa',     cor: '--c-financeiro' },
  { id: 'os',         nome: 'Ordens de serviço', desc: 'Controle da execução, com prazo, prioridade e impressão', cor: '--c-os' },
  { id: 'rh',         nome: 'Funcionários e RH', desc: 'Cadastro, férias, atestados, contratos e ponto',      cor: '--c-rh' },
  { id: 'docs',       nome: 'Documentos',       desc: 'Arquivos organizados e avisos de vencimento',         cor: '--c-docs' },
  { id: 'agenda',     nome: 'Agenda',           desc: 'Compromissos internos e horários para clientes',      cor: '--c-agenda' }
];

// Módulos sugeridos por ramo (vazio = todos)
const SUGESTOES = {
  construcao: ['clientes', 'orcamentos', 'os', 'financeiro', 'rh', 'docs', 'agenda'],
  comercio: ['planilhas', 'clientes', 'orcamentos', 'financeiro', 'rh'],
  servicos: ['clientes', 'orcamentos', 'os', 'financeiro', 'agenda', 'planilhas', 'docs'],
  industria: ['planilhas', 'financeiro', 'rh', 'docs'],
  saude: ['clientes', 'agenda', 'rh', 'docs'],
  educacao: ['clientes', 'agenda', 'rh', 'docs'],
  alimentacao: ['planilhas', 'rh', 'agenda'],
  tecnologia: ['clientes', 'orcamentos', 'financeiro', 'planilhas', 'agenda'],
  outro: []
};

const CORES = [
  { nome: 'Azul-petróleo', v: '--petroleo' },
  { nome: 'Verde', v: '--c-planilhas' },
  { nome: 'Âmbar', v: '--c-orcamentos' },
  { nome: 'Azul-violeta', v: '--c-rh' },
  { nome: 'Azul-claro', v: '--c-docs' },
  { nome: 'Coral', v: '--c-agenda' }
];

// ===== Elementos =====
const form = document.getElementById('formProjeto');
const etapas = [...document.querySelectorAll('.etapa')];
const btnAvancar = document.getElementById('avancar');
const btnVoltar = document.getElementById('voltar');
const listaModulos = document.getElementById('listaModulos');
const erroModulos = document.getElementById('erroModulos');
const temGerente = document.getElementById('temGerente');
let atual = 0;

// ===== Montagem dos módulos e das cores =====
listaModulos.innerHTML = MODULOS.map(m => `
  <div class="col-md-6">
    <label class="cartao-modulo" style="--c:var(${m.cor})">
      <input type="checkbox" name="modulo" value="${m.id}">
      <span class="corpo"><b>${m.nome}</b><span class="sugerido d-none" data-sug="${m.id}">Sugerido</span>
      <small>${m.desc}</small></span>
    </label>
  </div>`).join('');

document.getElementById('listaCores').innerHTML = CORES.map((c, i) => `
  <label title="${c.nome}" style="--c:var(${c.v})">
    <input type="radio" name="cor" value="${c.v}" aria-label="${c.nome}" ${i === 0 ? 'checked' : ''}>
    <span></span>
  </label>`).join('');

const marcados = () => [...form.querySelectorAll('input[name="modulo"]:checked')].map(i => i.value);

function definirTodos(valor) {
  form.querySelectorAll('input[name="modulo"]').forEach(i => (i.checked = valor));
  erroModulos.classList.add('d-none');
}
document.getElementById('marcarTodos').onclick = () => definirTodos(true);
document.getElementById('limparTodos').onclick = () => definirTodos(false);

// Sugestão por ramo: marca os módulos indicados
document.getElementById('ramo').addEventListener('change', e => {
  const lista = SUGESTOES[e.target.value];
  if (!lista) return;
  const sugeridos = lista.length ? lista : MODULOS.map(m => m.id);
  MODULOS.forEach(m => {
    const marcar = sugeridos.includes(m.id);
    form.querySelector(`input[value="${m.id}"]`).checked = marcar;
    document.querySelector(`[data-sug="${m.id}"]`).classList.toggle('d-none', !marcar);
  });
});

// Campos da senha do gerente
temGerente.addEventListener('change', () => {
  document.querySelectorAll('[data-gerente]').forEach(el => el.classList.toggle('d-none', !temGerente.checked));
  ['senhaGerente', 'senhaGerente2'].forEach(id => {
    const campo = document.getElementById(id);
    campo.required = temGerente.checked;
    if (!temGerente.checked) campo.value = '';
  });
});

// ===== Navegação entre passos =====
function mostrar(i) {
  atual = i;
  etapas.forEach((e, n) => e.classList.toggle('ativa', n === i));
  document.getElementById('barra').style.width = ((i + 1) / etapas.length * 100) + '%';
  document.getElementById('passoTexto').textContent = `Passo ${i + 1} de ${etapas.length}: ${etapas[i].dataset.titulo}`;
  btnVoltar.style.visibility = i === 0 ? 'hidden' : 'visible';
  btnAvancar.textContent = i === etapas.length - 1 ? 'Criar projeto' : 'Continuar';
  window.scrollTo({ top: 0 });
}

function validar() {
  const etapa = etapas[atual];
  let ok = true;
  etapa.querySelectorAll('input, select, textarea').forEach(c => {
    if (c.name === 'modulo' || c.name === 'cor') return;
    c.setCustomValidity('');
    if (c.id === 'documento') c.setCustomValidity(docValido(c.value) ? '' : 'inválido');
    if (c.id === 'senhaDono2') c.setCustomValidity(c.value === document.getElementById('senhaDono').value ? '' : 'diferentes');
    if (c.id === 'senhaGerente2' && temGerente.checked && c.value !== document.getElementById('senhaGerente').value) {
      c.setCustomValidity('As senhas não são iguais.');
    }
    c.classList.toggle('is-invalid', !c.checkValidity());
    if (!c.checkValidity()) ok = false;
  });
  if (atual === 2) {
    const tem = marcados().length > 0;
    erroModulos.classList.toggle('d-none', tem);
    if (!tem) ok = false;
  }
  if (!ok) { const p = etapa.querySelector('.is-invalid'); if (p) p.focus(); }
  return ok;
}

// Sugere o nome do espaço ao chegar no último passo
function sugerirNome() {
  const campo = document.getElementById('nomeEspaco');
  if (!campo.value) campo.value = document.getElementById('empresa').value.trim();
}

btnVoltar.onclick = () => mostrar(atual - 1);
btnAvancar.onclick = async () => {
  if (!validar()) return;
  if (atual < etapas.length - 1) {
    mostrar(atual + 1);
    if (atual === etapas.length - 1) sugerirNome();
  } else {
    await salvar();
  }
};

// ===== Salvamento (protótipo: localStorage) =====
async function gerarHash(texto) {
  if (window.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  return null; // sem suporte (ex.: página aberta sem HTTPS): a senha não é guardada em texto
}

async function salvar() {
  const v = id => document.getElementById(id).value.trim();
  const senha = temGerente.checked ? document.getElementById('senhaGerente').value : '';
  const projeto = {
    id: Date.now().toString(36),
    empresa: v('empresa'), fantasia: v('fantasia'), documento: v('documento'), telefone: v('telefone'), email: v('email'), endereco: v('endereco'),
    ramo: v('ramo'), ramoOutro: v('ramoOutro'), tamanho: v('tamanho'),
    funcionarios: Number(v('funcionarios')), cidade: v('cidade'),
    objetivo: v('objetivo'), modulos: marcados(),
    nomeEspaco: v('nomeEspaco'),
    cor: form.querySelector('input[name="cor"]:checked').value,
    gerente: { ativo: temGerente.checked, senhaHash: senha ? await gerarHash(senha) : null },
    donoSenhaHash: await gerarHash(document.getElementById('senhaDono').value),
    criadoEm: new Date().toISOString()
  };
  try {
    const projetos = JSON.parse(localStorage.getItem('reune-projetos') || '[]');
    projetos.push(projeto);
    localStorage.setItem('reune-projetos', JSON.stringify(projetos));
    localStorage.setItem('reune-projeto-ativo', projeto.id);
    window.location.href = 'painel.html'; // próxima etapa
  } catch (e) {
    alert('Não foi possível salvar o projeto neste navegador. Verifique se o armazenamento está permitido.');
  }
}

// ===== CNPJ / CPF (valida os dígitos verificadores) =====
function docValido(v) {
  const d = v.replace(/\D/g, '');
  if (!/^\d+$/.test(d) || /^(\d)\1+$/.test(d)) return false;
  if (d.length === 11) {
    const c = n => { let s = 0; for (let i = 0; i < n; i++) s += +d[i] * (n + 1 - i); return (s * 10 % 11) % 10; };
    return c(9) === +d[9] && c(10) === +d[10];
  }
  if (d.length === 14) {
    const c = n => {
      const w = n === 12 ? [5,4,3,2,9,8,7,6,5,4,3,2] : [6,5,4,3,2,9,8,7,6,5,4,3,2];
      let s = 0; for (let i = 0; i < n; i++) s += +d[i] * w[i];
      const r = s % 11; return r < 2 ? 0 : 11 - r;
    };
    return c(12) === +d[12] && c(13) === +d[13];
  }
  return false;
}
document.getElementById('documento').addEventListener('input', e => {
  const d = e.target.value.replace(/\D/g, '').slice(0, 14);
  e.target.value = d.length <= 11
    ? d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2')
    : d.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2');
});
document.getElementById('ramo').addEventListener('change', e => {
  const outro = e.target.value === 'outro';
  document.getElementById('boxRamoOutro').classList.toggle('d-none', !outro);
  document.getElementById('ramoOutro').required = outro;
});

// Atalho vindo da página inicial: criar-projeto.html?ramo=construcao
(function () {
  const r = new URLSearchParams(location.search).get('ramo'), campo = document.getElementById('ramo');
  if (r && Object.prototype.hasOwnProperty.call(SUGESTOES, r)) { campo.value = r; campo.dispatchEvent(new Event('change')); }
})();

mostrar(0);