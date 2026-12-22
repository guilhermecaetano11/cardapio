/**
 * Ornamentos do livro, desenhados em traço de gravura.
 * Usam currentColor para a tinta e --fundo para o preenchimento.
 */
const n = (v) => Math.round(v * 10) / 10;

/** Folha recortada (acanto) ao longo de uma curva quadrática. */
function acanto([x0, y0], [cx, cy], [x1, y1], largura, lobos = 5) {
  const P = (t) => [(1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1];
  const T = (t) => {
    const dx = 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx), dy = 2 * (1 - t) * (cy - y0) + 2 * t * (y1 - cy);
    const m = Math.hypot(dx, dy) || 1;
    return [dx / m, dy / m];
  };
  const em = (t, d) => { const [x, y] = P(t), [a, b] = T(t); return [n(x - b * d), n(y + a * d)]; };
  const perfil = (t) => largura * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.1)) ** 0.8;
  let nervuras = `M${n(x0)} ${n(y0)}Q${n(cx)} ${n(cy)} ${n(x1)} ${n(y1)}`;
  for (let i = 1; i < lobos; i++) {
    const t = i / lobos;
    for (const s of [1, -1]) nervuras += `M${em(t - 0.12, 0)}L${em(t + 0.02, s * perfil(t) * 0.62)}`;
  }
  return `<path d="${folha([x0, y0], [x1, y1], P, em, perfil, lobos)}" fill="var(--fundo,none)"/><path d="${nervuras}" stroke-width=".7"/>`;
}

/** Contorno da folha: vai por um lado, volta pelo outro. */
function folha(ini, fim, P, em, perfil, lobos) {
  let d = `M${n(ini[0])} ${n(ini[1])}`;
  for (let i = 0; i < lobos; i++) {
    const a = i / lobos, b = (i + 1) / lobos;
    d += `Q${em(a + 0.03, perfil(b) * 1.15)} ${em(Math.min(1, b + 0.04), perfil(b))}`;
    if (i < lobos - 1) d += `L${em(b, perfil(b) * 0.5)}`;
  }
  d += `L${n(fim[0])} ${n(fim[1])}`;
  for (let i = lobos - 1; i >= 0; i--) {
    const a = i / lobos, b = (i + 1) / lobos;
    d += `L${em(Math.min(1, b + 0.04), -perfil(b))}Q${em(a + 0.03, -perfil(b) * 1.15)} ${em(a, i ? -perfil(a) * 0.5 : 0)}`;
  }
  return d + 'Z';
}

function espiral(cx, cy, raio, voltas, inicio, sentido = 1) {
  const passos = Math.round(voltas * 22);
  let d = '';
  for (let i = 0; i <= passos; i++) {
    const t = i / passos, r = raio * (1 - t) ** 0.8 + 0.6, a = inicio + sentido * t * voltas * Math.PI * 2;
    d += `${i ? 'L' : 'M'}${n(cx + Math.cos(a) * r)} ${n(cy + Math.sin(a) * r)}`;
  }
  return d;
}

const traco = 'fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"';

/** Divisória fina com duas folhas. */
export const divisoria = () => `<svg class="divisoria" viewBox="0 0 240 20" ${traco} stroke-width="1">
  <path d="M0 10H84M156 10H240" stroke-width=".7"/>
  ${acanto([116, 10], [104, 5], [88, 10], 5, 4)}${acanto([124, 10], [136, 5], [152, 10], 5, 4)}
  <path d="M120 6.500L123.500 10L120 13.500L116.500 10Z" fill="currentColor"/></svg>`;

/** Arabesco que coroa o nome do prato. */
export function arabesco() {
  const lado = `${acanto([156, 20], [138, 6], [106, 15], 7, 5)}
    <path d="M108 16C84 24 62 8 38 10C22 11 13 20 14 32${espiral(23, 32, 9, 1.5, Math.PI, -1)}"/>
    ${acanto([64, 13], [52, 25], [38, 23], 4.5, 4)}`;
  return `<svg class="arabesco" viewBox="0 0 320 46" ${traco}>
    <g>${lado}</g><g transform="translate(320 0) scale(-1 1)">${lado}</g>
    <path d="M160 9L165 18L160 27L155 18Z" fill="currentColor"/></svg>`;
}

/** Vinheta para fechar uma página com espaço livre. */
export const vinheta = () => `<svg class="vinheta" viewBox="0 0 160 70" ${traco}>
  ${acanto([76, 30], [48, 4], [14, 26], 11, 6)}${acanto([84, 30], [112, 4], [146, 26], 11, 6)}
  <path d="${espiral(62, 42, 9, 1.4, -0.6)}M69.500 37Q76 32 80 26${espiral(98, 42, 9, 1.4, Math.PI + 0.6, -1)}M90.500 37Q84 32 80 26"/>
  <path d="M80 26V52M80 52L83 58L80 66L77 58Z"/></svg>`;

/** Douração da capa, desenhada na proporção exata do livro. */
export function douracao(largura, altura) {
  const W = 500, H = Math.round((W * altura) / largura);
  const canto = `${acanto([44, 44], [70, 58], [92, 92], 13, 5)}
    <path d="${espiral(114, 58, 14, 1.6, Math.PI)}M100 58Q92 44 66 46${espiral(58, 114, 14, 1.6, -Math.PI / 2, -1)}M58 100Q44 92 46 66"/>
    ${acanto([128, 56], [150, 44], [176, 50], 7, 4)}${acanto([56, 128], [44, 150], [50, 176], 7, 4)}`;
  const cantos = [[1, 1, 0, 0], [-1, 1, W, 0], [1, -1, 0, H], [-1, -1, W, H]]
    .map(([sx, sy, tx, ty]) => `<g transform="translate(${tx} ${ty}) scale(${sx} ${sy})">${canto}</g>`).join('');
  const moldura = (m, e) => `<rect x="${m}" y="${m}" width="${W - 2 * m}" height="${H - 2 * m}" stroke-width="${e}"/>`;
  const topo = H * 0.2;
  // O desenho ocupa o espaço livre entre o título e o pé da moldura.
  const [ini, fim] = [topo + 94, H - 74], proporcao = 1026 / 984;
  const larg = Math.min(356, (fim - ini) / proporcao), alt = larg * proporcao;
  return `<svg class="douracao" viewBox="0 0 ${W} ${H}" fill="none" stroke="url(#ouro)" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
    <defs><linearGradient id="ouro" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="${H}">
      <stop offset="0" stop-color="#c39a55"/><stop offset=".22" stop-color="#dcbd7e"/><stop offset=".45" stop-color="#a98044"/>
      <stop offset=".68" stop-color="#cfa965"/><stop offset="1" stop-color="#8d6935"/></linearGradient></defs>
    ${moldura(24, 3.4)}${moldura(32, 1)}${cantos}
    <g fill="url(#ouro)" stroke="none" text-anchor="middle" font-family="'IM Fell Double Pica', Georgia, serif">
      <text x="250" y="${topo + 14}" font-size="56">Cardápio com</text>
      <text x="250" y="${topo + 72}" font-size="56">muito amor</text>
    </g>
    <image href="imagens/capa.png" x="${250 - larg / 2}" y="${(ini + fim - alt) / 2}" width="${larg}" height="${alt}"/>
  </svg>`;
}
