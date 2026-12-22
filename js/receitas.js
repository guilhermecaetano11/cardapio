/** Lê o cardápio de data/receitas.json, o único lugar onde os pratos ficam. */
const texto = (v) => String(v ?? '').trim();

/** Todos os pratos, na ordem das categorias. */
export async function carregar() {
  const resp = await fetch('data/receitas.json', { cache: 'no-cache' });
  if (!resp.ok) throw new Error(`receitas.json respondeu ${resp.status}`);
  const dados = await resp.json();
  const receitas = dados.receitas.map((r) => ({
    id: texto(r.id),
    nome: texto(r.nome),
    categoria: texto(r.categoria) || 'Outros pratos',
    descricao: texto(r.descricao),
    imagem: texto(r.imagem),
  }));
  const ordem = [...new Set([...(dados.categorias || []), ...receitas.map((r) => r.categoria)])];
  return receitas.sort((a, b) => ordem.indexOf(a.categoria) - ordem.indexOf(b.categoria));
}
