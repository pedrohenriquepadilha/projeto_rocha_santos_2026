// Tema claro/escuro (lembra a escolha do usuário)
(function () {
  const html = document.documentElement;
  const botao = document.getElementById('tema');

  function aplicar(tema) {
    html.setAttribute('data-bs-theme', tema);
    botao.textContent = tema === 'dark' ? 'Modo claro' : 'Modo escuro';
  }

  let salvo = null;
  try { salvo = localStorage.getItem('reune-tema'); } catch (e) {}
  const preferido = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  aplicar(salvo || preferido);

  botao.addEventListener('click', function () {
    const novo = html.getAttribute('data-bs-theme') === 'dark' ? 'light' : 'dark';
    aplicar(novo);
    try { localStorage.setItem('reune-tema', novo); } catch (e) {}
  });

  const ano = document.getElementById('ano');
  if (ano) ano.textContent = new Date().getFullYear();
})();