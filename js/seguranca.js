// Reúne | segurança de senhas: PBKDF2 com sal (compartilhado pelas páginas)
(function () {
  const enc = new TextEncoder(), ITER = 150000;
  const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))), ub64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const ok = () => !!(window.crypto && crypto.subtle);
  async function derivar(senha, sal, iter) {
    const k = await crypto.subtle.importKey('raw', enc.encode(senha), 'PBKDF2', false, ['deriveBits']);
    return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: iter }, k, 256);
  }
  async function sha256hex(t) {
    const b = await crypto.subtle.digest('SHA-256', enc.encode(t));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  // Gera "pbkdf2$iterações$sal$hash". Devolve null se o navegador não oferece criptografia (página sem HTTPS/localhost).
  window.hashSenha = async senha => {
    if (!ok()) return null;
    const sal = crypto.getRandomValues(new Uint8Array(16));
    return `pbkdf2$${ITER}$${b64(sal)}$${b64(await derivar(senha, sal, ITER))}`;
  };
  // Confere a senha, aceitando também o formato antigo (SHA-256 puro) para não trancar projetos já criados.
  window.confereSenha = async (senha, guardado) => {
    if (!ok() || !guardado) return false;
    if (guardado.startsWith('pbkdf2$')) {
      const [, it, sal, h] = guardado.split('$');
      return b64(await derivar(senha, ub64(sal), +it)) === h;
    }
    return (await sha256hex(senha)) === guardado;
  };
  window.hashLegado = h => !!h && !h.startsWith('pbkdf2$');
})();