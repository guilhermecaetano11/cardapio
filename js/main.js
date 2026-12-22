import { carregar } from './receitas.js';
import { diagramar } from './paginas.js';
import { Livro } from './livro.js';

const $ = (id) => document.getElementById(id);

let livro, receitas = [], medidas = {};

/** Escolhe o tamanho do livro para a tela atual. */
function medir() {
  const vw = document.documentElement.clientWidth, vh = window.innerHeight;
  // No celular em pé o livro também tem duas páginas, mas a câmera mostra uma de cada vez.
  const duplo = vw >= 660 && vw > vh * 1.05;
  const par = (v) => Math.floor(v / 2) * 2;
  let largura, altura, corpo;
  if (duplo) {
    altura = Math.min(vh - 104, (vw * 0.93) / 2 / 0.74, 1000);
    altura = par(Math.max(430, altura));
    largura = par(altura * 0.74);
    corpo = Math.min(21, Math.max(13.5, altura / 42));
  } else {
    altura = Math.max(430, vh - 104);
    largura = par(Math.min(vw - 30, 580, altura * 0.8));
    altura = par(Math.min(altura, largura * 1.72));
    corpo = Math.min(20, Math.max(15.5, largura / 22));
  }
  return { largura, altura, duplo, corpo };
}

/** Página onde a pessoa está, para voltar a ela depois de rediagramar. */
function marcador() {
  const p = livro.visiveis().find((x) => x.dataset.id);
  return p?.dataset.id ?? null;
}

function rediagramar(id = livro.paginas.length ? marcador() : null) {
  const raiz = document.documentElement.style;
  raiz.setProperty('--pl', `${medidas.largura}px`);
  raiz.setProperty('--pa', `${medidas.altura}px`);
  raiz.setProperty('--corpo', `${medidas.corpo}px`);
  document.body.classList.toggle('simples', !medidas.duplo);
  const paginas = diagramar(receitas, $('medidor'));
  const i = id ? paginas.findIndex((p) => p.dataset.id === id) : -1;
  livro.definir(medidas, paginas, i);
}

function aoMudar() {
  document.body.dataset.estado = livro.estado;
  if (livro.estado === 'aberto' && (livro.abertura > 0 || livro.lado > 0)) document.body.classList.add('ja-folheou');
  const nomes = livro.visiveis().map((p) => p.querySelector('h1, h2, .cabeco')?.textContent).filter(Boolean);
  $('aviso').textContent = livro.estado === 'aberto' ? [...new Set(nomes)].join(', ') : '';
}

function ouvir() {
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') livro.estado === 'fechado' ? livro.abrir() : livro.avancar();
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') livro.voltar();
    else if (e.key === 'Escape' && livro.estado === 'aberto' && !livro.ocupado) livro.fechar();
    else return;
    e.preventDefault();
  });
  let espera;
  addEventListener('resize', () => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      const novas = medir();
      // A barra de endereço do celular muda a altura; pequenas variações são ignoradas.
      const igual = novas.duplo === medidas.duplo && Math.abs(novas.largura - medidas.largura) < 3 && Math.abs(novas.altura - medidas.altura) < (novas.duplo ? 3 : 70)
        && novas.altura >= medidas.altura - 70;
      if (igual) return;
      medidas = novas;
      rediagramar();
    }, 160);
  });
}

async function iniciar() {
  livro = new Livro($('palco'), { aoMudar });
  medidas = medir();
  const fontes = Promise.all(['1em "IM Fell Double Pica"', 'italic 1em "IM Fell Double Pica"', '1em "Sorts Mill Goudy"', 'italic 1em "Sorts Mill Goudy"']
    .map((f) => document.fonts.load(f, 'ãçé'))).catch(() => {});
  // A capa só aparece com os desenhos já carregados.
  const desenho = Promise.all(['capa', 'estampa'].map((n) => Object.assign(new Image(), { src: `imagens/${n}.png` }).decode())).catch(() => {});
  const limite = new Promise((r) => setTimeout(r, 3000));
  [receitas] = await Promise.all([carregar(), Promise.race([Promise.all([fontes, desenho]), limite])]);
  rediagramar();
  ouvir();
  // Se as fontes demorarem, o livro é diagramado outra vez quando chegarem.
  fontes.then(() => rediagramar());
  setTimeout(() => { livro.espiar(7); setTimeout(() => livro.espiar(0), 700); }, 900);
}

iniciar().catch((erro) => {
  console.error(erro);
  document.body.dataset.estado = 'erro';
  $('convite').textContent = 'Não foi possível carregar as receitas. Verifique a conexão e recarregue a página.';
});
