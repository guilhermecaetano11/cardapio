/** Diagramação: transforma os pratos em páginas de papel. */
import { h, svg } from './util.js';
import { arabesco, divisoria, vinheta } from './ornamentos.js';

export function novaPagina(classe = '', ...conteudo) {
  return h('article', { class: `pagina ${classe}` }, h('div', { class: 'corpo' }, ...conteudo));
}

export const paginaEmBranco = () => novaPagina('em-branco');

export const paginaExLibris = () => novaPagina('ex-libris',
  h('p', {}, 'Este livro pertence à minha linda namorada perfeita Zoe.'), svg(divisoria()));

const folhaDeRosto = () => novaPagina('rosto',
  h('h1', {}, 'Cardápio com ', h('br'), 'muito amor'),
  svg(divisoria()),
  h('p', {}, 'Escolha com calma.', h('br'), 'A janta fica por minha conta.'));

const estampa = () => novaPagina('estampa',
  h('img', { src: 'imagens/estampa.png', alt: 'Desenho de nós dois', decoding: 'sync', draggable: 'false' }));

const paginaFinal = () => novaPagina('final',
  svg(vinheta()),
  h('p', {}, 'As próximas páginas ainda vão ser escritas.'));

function paginaDoPrato(r) {
  // Nomes compridos diminuem a letra para caber em duas linhas e não espremer o desenho.
  const palavras = r.nome.split(/\s+/);
  const linha = Math.min(...palavras.map((_, i) => Math.max(
    palavras.slice(0, i + 1).join(' ').length, palavras.slice(i + 1).join(' ').length)));
  const tamanho = Math.min(3.78, 37 / linha).toFixed(2);
  const pagina = novaPagina('prato',
    h('header', {}, svg(arabesco()), h('h2', { style: `--tamanho: ${tamanho}em` }, r.nome)),
    r.descricao && h('p', {}, r.descricao),
    r.imagem ? h('img', { src: r.imagem, alt: '', decoding: 'sync', draggable: 'false' }) : svg(divisoria()));
  pagina.dataset.id = r.id;
  return pagina;
}

/** O índice cresce com o cardápio e abre outra página quando enche. */
function comporIndice(receitas, medidor, numeros) {
  const paginas = [];
  let corpo;
  const abrir = (...topo) => {
    const p = novaPagina('indice', ...topo);
    p.dataset.id = 'indice';
    medidor.append(p);
    paginas.push(p);
    corpo = p.firstElementChild;
  };
  const estourou = () => corpo.scrollHeight > corpo.clientHeight + 1;

  abrir(h('h2', {}, 'Índice'), svg(divisoria()));
  for (const cat of new Set(receitas.map((r) => r.categoria))) {
    let lista = null;
    for (const r of receitas.filter((x) => x.categoria === cat)) {
      const item = h('li', {}, h('div', {},
        h('span', { class: 'titulo' }, r.nome), h('i', { 'aria-hidden': 'true' }), h('span', { class: 'pag' }, numeros[r.id] ?? '')));
      // O nome da categoria acompanha sempre o primeiro prato dela.
      const bloco = lista ? [] : [h('h3', {}, cat), (lista = h('ul', { class: 'sumario' }))];
      corpo.append(...bloco);
      lista.append(item);
      if (estourou()) {
        item.remove();
        bloco.forEach((b) => b.remove());
        abrir();
        if (!bloco.length) lista = h('ul', { class: 'sumario' });
        corpo.append(...(bloco.length ? bloco : [lista]));
        lista.append(item);
      }
    }
  }
  const fecho = svg(vinheta());
  corpo.append(fecho);
  if (estourou()) fecho.remove();
  return paginas;
}

/** Monta o livro inteiro. Devolve a lista de páginas em ordem. */
export function diagramar(receitas, medidor) {
  medidor.replaceChildren();
  const montar = (numeros) => {
    const indice = comporIndice(receitas, medidor, numeros);
    // A dedicatória fica no verso da capa, antes desta lista.
    const p = [folhaDeRosto()];
    if (indice.length % 2) p.push(estampa());
    p.push(...indice, ...receitas.map(paginaDoPrato), paginaFinal());
    // A última abertura precisa das duas páginas.
    if (p.length % 2 === 0) p.push(paginaEmBranco());
    return p;
  };
  // A primeira passada descobre os números; a segunda os imprime no índice.
  const numeros = {};
  montar({}).forEach((p, i) => { if (p.matches('.prato')) numeros[p.dataset.id] = i + 1; });
  const paginas = montar(numeros);
  paginas.forEach((p, i) => {
    if (p.matches('.prato, .indice')) p.append(h('footer', { class: 'folio' }, i + 1));
  });
  medidor.replaceChildren();
  return paginas;
}
