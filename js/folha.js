/**
 * Uma folha de papel que vira. É dividida em tiras verticais encadeadas:
 * cada tira gira um pouco em relação à anterior, e o papel se curva.
 */
import { h, limitar, macio } from './util.js';

const ATRASO = 0.34; // quanto a borda solta se adianta em relação à lombada

export class Folha {
  constructor(frente, verso, largura, tiras) {
    this.n = tiras;
    this.el = h('div', { class: 'folha', 'aria-hidden': 'true', inert: true });
    this.tiras = [];
    const lt = largura / tiras;
    let pai = this.el;
    for (let i = 0; i < tiras; i++) {
      const face = (pagina, classe, desloca) => {
        const copia = pagina.cloneNode(true);
        copia.style.left = `${-desloca}px`;
        const tom = [h('div', { class: 'tom ini' }), h('div', { class: 'tom fim' })];
        const el = h('div', { class: `face ${classe}` }, copia, tom);
        // Um pixel a mais esconde a emenda entre as tiras.
        el.style.width = `${lt + 1}px`;
        return { el, tom };
      };
      const f = face(frente, 'frente', i * lt);
      const v = face(verso, 'verso', largura - (i + 1) * lt);
      const tira = h('div', { class: 'tira' }, f.el, v.el);
      tira.style.left = `${i ? lt : 0}px`;
      tira.style.width = `${lt}px`;
      v.el.style.transformOrigin = `${lt / 2}px 50%`;
      pai.append(tira);
      pai = tira;
      this.tiras.push({ el: tira, tomF: f.tom, tomV: v.tom });
    }
  }

  /**
   * p: 0 = repousando à direita, 1 = virada à esquerda.
   * z: altura da folha na pilha; voltando: a folha vem da esquerda.
   */
  posicionar(p, z, voltando = false) {
    this.el.style.transform = `translateZ(${z}px)`;
    const q = voltando ? 1 - p : p;
    const angulos = this.tiras.map((_, i) => {
      const k = i / (this.n - 1);
      const a = 180 * macio(limitar(q * (1 + ATRASO) - ATRASO * (1 - k)));
      return voltando ? 180 - a : a;
    });
    const tomFrente = (a) => (Math.sin((a * Math.PI) / 360) * 0.46).toFixed(3);
    const tomVerso = (a) => (Math.sin(((180 - a) * Math.PI) / 360) * 0.4).toFixed(3);
    this.tiras.forEach(({ el, tomF, tomV }, i) => {
      const a = angulos[i];
      el.style.transform = `rotateY(${((angulos[i - 1] ?? 0) - a).toFixed(3)}deg)`;
      // A sombra passa de uma tira para a outra sem degraus.
      const antes = (a + (angulos[i - 1] ?? a)) / 2, depois = (a + (angulos[i + 1] ?? a)) / 2;
      tomF[0].style.opacity = tomFrente(antes);
      tomF[1].style.opacity = tomFrente(depois);
      tomV[0].style.opacity = tomVerso(depois);
      tomV[1].style.opacity = tomVerso(antes);
    });
  }
}
