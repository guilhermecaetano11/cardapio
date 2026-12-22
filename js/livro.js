/**
 * O livro físico: capa, miolo, abertura e virada de páginas.
 * Não conhece receitas; recebe páginas prontas e cuida do movimento.
 */
import { h, svg, animar, limitar, misturar, trecho, suave, desacelera } from './util.js';
import { Folha } from './folha.js';
import { douracao } from './ornamentos.js';
import { paginaEmBranco, paginaExLibris } from './paginas.js';

const RAD = Math.PI / 180;

export class Livro {
  constructor(raiz, { aoMudar }) {
    this.raiz = raiz;
    this.aoMudar = aoMudar;
    this.estado = 'fechado';
    this.paginas = [];
    this.abertura = 0; // índice da abertura (par de páginas) atual
    this.lado = 0;     // no celular, página que a câmera mostra: 0 esquerda, 1 direita
    this.t = 0;        // 0 = fechado, 1 = aberto
    this.montar();
    this.ouvir();
  }

  montar() {
    this.$ = {
      sombra: h('div', { class: 'sombra' }),
      fundo: h('div', { class: 'contracapa' }, h('i', { class: 'borda-dir' }), h('i', { class: 'borda-pe' })),
      bloco: h('div', { class: 'bloco' }, h('i', { class: 'corte-dir' }), h('i', { class: 'corte-pe' })),
      frente: h('button', { type: 'button', class: 'capa-frente', 'aria-label': 'Abrir o livro Cardápio com muito amor' }),
      capa: h('div', { class: 'capa' }),
      dir: h('div', { class: 'lado direito' }),
      esq: h('div', { class: 'lado esquerdo' }),
      folhas: h('div', { class: 'folhas' }),
      fita: h('div', { class: 'fita', 'aria-hidden': 'true' }),
      livro: h('div', { class: 'livro' }),
    };
    const $ = this.$;
    $.capa.append($.frente, h('div', { class: 'capa-verso' }), h('i', { class: 'borda-dir' }), h('i', { class: 'borda-pe' }));
    $.livro.append($.sombra, $.fundo, $.bloco, $.fita, $.esq, $.dir, $.folhas, $.capa);
    this.raiz.append($.livro);
  }

  /** Aplica novas medidas e páginas, mantendo a pessoa onde estava. */
  definir({ largura, altura, duplo }, paginas, indice = -1) {
    this.virada?.concluir();
    Object.assign(this, { largura, altura, duplo, paginas });
    this.espessura = Math.round(largura * 0.03);
    this.tiras = duplo ? 8 : 6;
    const s = this.raiz.style;
    s.setProperty('--pl', `${largura}px`);
    s.setProperty('--pa', `${altura}px`);
    s.setProperty('--esp', `${this.espessura}px`);
    this.$.frente.replaceChildren(svg(douracao(largura, altura)));
    if (indice >= 0) { this.abertura = Math.ceil(indice / 2); this.lado = indice % 2 ? 0 : 1; }
    this.abertura = limitar(this.abertura, 0, this.total - 1);
    this.repousar();
    this.pose(this.t);
  }

  /** Quantidade de aberturas (pares de páginas). */
  get total() { return Math.ceil((this.paginas.length + 1) / 2); }
  /** Páginas à vista: as duas no computador, a que a câmera mostra no celular. */
  visiveis() {
    const par = [this.paginas[2 * this.abertura - 1], this.paginas[2 * this.abertura]];
    return (this.duplo ? par : [par[this.lado]]).filter(Boolean);
  }
  esquerda(a) { return a === 0 ? paginaExLibris() : this.paginas[2 * a - 1] || paginaEmBranco(); }
  direita(a) { return this.paginas[2 * a] || paginaEmBranco(); }

  /** Próxima posição num sentido (1 avança, -1 volta), sempre uma página ou um par; null se não houver. */
  passo(s) {
    const { abertura: a, lado } = this;
    if (!this.duplo) {
      const branca = !this.paginas[2 * a] || this.paginas[2 * a].matches('.em-branco');
      if (s > 0 && lado === 0 && !branca) return { a, lado: 1 };
      if (s < 0 && lado === 1) return { a, lado: 0 };
    }
    const n = a + s;
    return n >= 0 && n < this.total ? { a: n, lado: s > 0 ? 0 : 1 } : null;
  }

  /** No celular, leva a câmera da página esquerda (0) à direita (1). */
  camera(lado) {
    const x = this.duplo ? 0 : this.largura * (0.5 - lado);
    this.$.livro.style.transform = `translate3d(${x}px,0,0)`;
  }

  por(lado, pagina) {
    lado.replaceChildren(pagina.cloneNode(true), h('div', { class: 'projetada' }));
  }
  /** Estado parado: só as duas páginas visíveis existem no documento. */
  repousar() {
    this.$.folhas.replaceChildren();
    this.por(this.$.esq, this.esquerda(this.abertura));
    this.por(this.$.dir, this.direita(this.abertura));
    const lido = this.total > 1 ? this.abertura / (this.total - 1) : 0;
    this.raiz.style.setProperty('--lido', lido.toFixed(3));
    const aberto = this.estado === 'aberto';
    if (aberto) this.camera(this.lado);
    // Parado no celular, o livro é uma folha plana só: em camadas 3D separadas, alguns navegadores
    // desenham o couro por cima da pontinha da página vizinha.
    this.raiz.classList.toggle('plano', aberto && !this.duplo);
    this.$.esq.inert = !aberto || (!this.duplo && this.lado === 1);
    this.$.dir.inert = !aberto || (!this.duplo && this.lado === 0);
    this.$.frente.disabled = this.estado !== 'fechado';
    this.raiz.dataset.estado = this.estado;
    this.aoMudar?.();
  }

  // ---------------------------------------------------------------- abertura

  /** Posição de todas as peças no instante t da abertura. */
  pose(t, folhas = [], espiada = 0) {
    const { largura: L, espessura: E, $ } = this;
    const e = suave(trecho(t, 0.04, 0.78));
    const c = suave(trecho(t, 0, 0.62));
    const altura = E * (1 - e);
    // No celular a câmera acompanha a capa e para na página da esquerda.
    const x = this.duplo ? misturar(-L / 2, 0, e) : misturar(-L / 2, L * (0.5 - this.lado), suave(trecho(t, 0.25, 1)));
    $.livro.style.transform = `translate3d(${x}px,0,0)`;
    $.bloco.style.transform = `scaleZ(${Math.max(0.001, 1 - e)})`;
    $.dir.style.transform = `translateZ(${altura}px)`;
    // A capa só desce até a mesa depois de passar da lombada.
    $.capa.style.transform = `translateZ(${misturar(altura + 6, -3, trecho(c, 0.5, 1))}px) rotateY(${-180 * c - espiada}deg)`;
    $.sombra.style.transform = `translateZ(-9px) scaleX(${misturar(0.5, 1, Math.max(0, -Math.cos(180 * c * RAD)))})`;
    // A luz some da capa quando ela fica de lado.
    $.capa.style.setProperty('--luz', (Math.sin(c * Math.PI) * 0.55).toFixed(3));

    const n = folhas.length;
    folhas.forEach((f, i) => {
      const p = suave(trecho(t, 0.26 + i * 0.12, 0.72 + i * 0.14));
      f.posicionar(p, altura + misturar(n - i, i + 1, p));
    });
  }

  async mover(abrir) {
    if (this.estado !== (abrir ? 'fechado' : 'aberto')) return;
    this.virada?.concluir();
    if (abrir) this.abertura = this.lado = 0;
    cancelAnimationFrame(this.idEspiada);
    this.estado = abrir ? 'abrindo' : 'fechando';
    this.repousar();
    const a = this.abertura;
    const branca = paginaEmBranco();
    const guarda = h('article', { class: 'pagina guarda' });
    const ultima = this.esquerda(a);
    const quantas = 3;
    const folhas = Array.from({ length: quantas }, (_, i) =>
      new Folha(i === 0 ? guarda : branca, i === quantas - 1 ? ultima : branca, this.largura, this.tiras));
    this.$.folhas.replaceChildren(...folhas.map((f) => f.el));
    this.virada = animar(abrir ? 2700 : 1900, (t) => this.pose((this.t = abrir ? t : 1 - t), folhas));
    await this.virada.fim;
    this.virada = null;
    this.estado = abrir ? 'aberto' : 'fechado';
    if (!abrir) this.abertura = this.lado = 0;
    this.livre = performance.now() + 250;
    this.repousar();
  }
  abrir() { return this.mover(true); }
  fechar() { return this.mover(false); }

  /** A capa se levanta um pouco, convidando a abrir. */
  espiar(alvo) {
    if (this.estado !== 'fechado' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    cancelAnimationFrame(this.idEspiada);
    const passo = () => {
      if (this.estado !== 'fechado') return;
      this.anguloEspiada = misturar(this.anguloEspiada || 0, alvo, 0.09);
      if (Math.abs(this.anguloEspiada - alvo) < 0.05) this.anguloEspiada = alvo;
      else this.idEspiada = requestAnimationFrame(passo);
      this.pose(0, [], this.anguloEspiada);
    };
    passo();
  }

  // ------------------------------------------------------------------ virada

  /** Enquanto algo se move, novos toques são ignorados: cada toque vale uma página. */
  get ocupado() { return !!this.virada || this.arrastando || performance.now() < (this.livre || 0); }

  /** Prepara o movimento até a posição vizinha; quadro(p) desenha de 0 (aqui) a 1 (lá). */
  preparar(s) {
    const destino = this.passo(s);
    if (destino.a === this.abertura) {
      const de = this.lado;
      return { destino, pagina: false, quadro: (p) => this.camera(misturar(de, destino.lado, p)) };
    }
    this.raiz.classList.remove('plano'); // a folha que vira precisa do 3D
    const volta = s < 0;
    const primeira = Math.min(this.abertura, destino.a);
    const folha = new Folha(this.direita(primeira), this.esquerda(primeira + 1), this.largura, this.tiras);
    const quadro = (p) => {
      const q = volta ? 1 - p : p;
      folha.posicionar(q, 1, volta);
      const sombra = Math.sin(limitar(q) * Math.PI) * 0.8;
      this.$.dir.lastElementChild.style.opacity = sombra;
      this.$.esq.lastElementChild.style.opacity = sombra;
      this.camera(1 - suave(trecho(q, 0.12, 1)));
    };
    this.$.folhas.replaceChildren(folha.el);
    this.por(this.$.esq, this.esquerda(primeira));
    this.por(this.$.dir, this.direita(primeira + 1));
    quadro(0);
    return { destino, pagina: true, quadro };
  }

  mudar(s) {
    if (this.estado !== 'aberto' || this.ocupado || !this.passo(s)) return;
    const { destino, pagina, quadro } = this.preparar(s);
    this.lancar(destino, pagina ? 1000 : 620, (t) => quadro(pagina ? desaceleraNoFim(t) : suave(t)));
  }
  lancar({ a, lado }, ms, quadro) {
    this.abertura = a;
    this.lado = lado;
    const v = animar(ms, quadro);
    this.virada = {
      concluir: () => { v.concluir(); this.assentar(v); },
    };
    this.atual = v;
    v.fim.then(() => this.assentar(v));
  }
  assentar(v) {
    if (this.atual !== v) return;
    this.atual = this.virada = null;
    this.livre = performance.now() + 90;
    this.repousar();
  }
  avancar() { this.mudar(1); }
  /** Antes da primeira página está a capa: voltar dali fecha o livro. */
  voltar() {
    if (this.estado !== 'aberto' || this.ocupado) return;
    if (this.passo(-1)) this.mudar(-1); else this.fechar();
  }

  // ----------------------------------------------------------------- entrada

  ouvir() {
    const { frente } = this.$;
    frente.addEventListener('click', () => { if (!this.ocupado) this.abrir(); });
    frente.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && this.espiar(9));
    frente.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && this.espiar(0));
    frente.addEventListener('focus', () => frente.matches(':focus-visible') && this.espiar(9));
    frente.addEventListener('blur', () => this.espiar(0));

    let g = null; // gesto em andamento
    /** Metade esquerda volta (-1), metade direita avança (1). */
    const zona = (x) => {
      const r = this.raiz.getBoundingClientRect();
      const d = x - (r.left + r.width / 2);
      return this.duplo && Math.abs(d) > this.largura * 1.05 ? 0 : d < 0 ? -1 : 1;
    };
    this.raiz.addEventListener('pointermove', (e) => {
      if (g || e.pointerType !== 'mouse') return;
      const z = this.estado === 'aberto' ? zona(e.clientX) : 0;
      this.raiz.dataset.zona = z > 0 && !this.passo(1) ? 0 : z;
    });
    this.raiz.addEventListener('pointerdown', (e) => {
      if (this.estado !== 'aberto' || this.ocupado || g || !e.isPrimary || e.button) return;
      g = { id: e.pointerId, x: e.clientX, x0: e.clientX, y: e.clientY, z: zona(e.clientX), t: performance.now() };
      if (e.pointerType === 'mouse') e.preventDefault();
    });
    addEventListener('pointermove', (e) => {
      if (!g || e.pointerId !== g.id) return;
      const dx = e.clientX - g.x;
      if (!g.virar) {
        if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(e.clientY - g.y) * 1.2) return;
        const sentido = dx < 0 ? 1 : -1;
        if (this.ocupado || !this.passo(sentido)) { g = null; if (sentido < 0) this.voltar(); return; }
        // A página tocada sai do documento ao virar; o palco segura o dedo até o fim do gesto.
        try { this.raiz.setPointerCapture(e.pointerId); } catch { /* o dedo já saiu da tela */ }
        g.virar = this.preparar(sentido);
        g.sentido = sentido;
        g.x = e.clientX;
        this.arrastando = true;
        return;
      }
      g.v = (e.clientX - (g.ux ?? e.clientX)) / Math.max(1, e.timeStamp - (g.ut ?? e.timeStamp));
      g.ux = e.clientX; g.ut = e.timeStamp;
      g.p = limitar((-dx * g.sentido) / (this.largura * (this.duplo ? 1.6 : 1)));
      g.virar.quadro(g.p);
    });
    const soltar = (e) => {
      if (!g || e.pointerId !== g.id) return;
      const gesto = g;
      g = null;
      this.arrastando = false;
      if (!gesto.virar) {
        const toque = e.type === 'pointerup' && Math.hypot(e.clientX - gesto.x, e.clientY - gesto.y) < 9 && performance.now() - gesto.t < 500;
        if (toque && gesto.z) { if (gesto.z > 0) this.avancar(); else this.voltar(); }
        return;
      }
      const p0 = gesto.p || 0;
      const impulso = -(gesto.v || 0) * gesto.sentido;
      // Um arraste rápido pode chegar com poucos movimentos: vale a distância total.
      const rapido = performance.now() - gesto.t < 400 && (gesto.x0 - e.clientX) * gesto.sentido > 36;
      const vai = e.type === 'pointerup' && (rapido || impulso > 0.35 || (p0 > 0.36 && impulso > -0.3));
      const fim = vai ? 1 : 0;
      const aqui = { a: this.abertura, lado: this.lado };
      this.lancar(vai ? gesto.virar.destino : aqui, 260 + 480 * Math.abs(fim - p0), (t) => gesto.virar.quadro(misturar(p0, fim, desacelera(t))));
    };
    addEventListener('pointerup', soltar);
    addEventListener('pointercancel', soltar);
  }
}

/** Começa com a mão puxando e termina com o papel pousando. */
const desaceleraNoFim = (t) => misturar(t, 1 - (1 - t) ** 2.2, 0.55);
