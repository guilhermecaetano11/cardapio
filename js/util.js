/** Cria um elemento. Texto entra sempre como texto, nunca como HTML. */
export function h(tag, attrs = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...filhos.flat().filter((f) => f !== null && f !== undefined && f !== false));
  return el;
}

/** Converte um SVG gerado por nós (ornamentos) em elemento. */
export function svg(texto) {
  const t = document.createElement('template');
  t.innerHTML = texto.trim();
  return t.content.firstElementChild;
}

export const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const misturar = (a, b, t) => a + (b - a) * t;
/** Progresso de t dentro do intervalo [a, b]. */
export const trecho = (t, a, b) => limitar((t - a) / (b - a));
export const suave = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const macio = (t) => t * t * (3 - 2 * t);
export const desacelera = (t) => 1 - (1 - t) ** 3;

/**
 * Executa quadro(t) com t de 0 a 1.
 * O livro só se move em resposta a um gesto, então a animação vale também
 * para quem pede movimento reduzido; os movimentos espontâneos são cortados.
 * Devolve { fim: Promise, concluir() }; concluir() salta para o final.
 */
export function animar(ms, quadro) {
  let id, resolver, acabou = false;
  const fim = new Promise((r) => (resolver = r));
  const encerrar = () => {
    if (acabou) return;
    acabou = true;
    cancelAnimationFrame(id);
    quadro(1);
    resolver();
  };
  let inicio;
  const passo = (agora) => {
    inicio ??= agora;
    const t = (agora - inicio) / ms;
    if (t >= 1) return encerrar();
    quadro(t);
    id = requestAnimationFrame(passo);
  };
  quadro(0);
  id = requestAnimationFrame(passo);
  return { fim, concluir: encerrar };
}
