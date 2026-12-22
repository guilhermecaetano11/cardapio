# Cardápio com muito amor

Site estático em HTML, CSS e JavaScript (módulos ES). Não tem dependências, build nem serviços externos além das fontes do Google.

## Ver no computador

```powershell
powershell -ExecutionPolicy Bypass -File servidor.ps1
```

Depois abra http://localhost:4173. Abrir o `index.html` direto não funciona, porque o navegador bloqueia módulos fora de um servidor.

## Publicar na Vercel

1. Envie esta pasta para um repositório no GitHub.
2. Na Vercel, escolha **Add New > Project** e importe o repositório.
3. Deixe o preset em **Other** e publique. O `vercel.json` cuida do resto.

## Pratos

O site é só de leitura. Todos os pratos ficam em `data/receitas.json`, neste formato:

```json
{
  "id": "nome-unico-sem-espacos",
  "nome": "Carbonara",
  "categoria": "Massas",
  "descricao": "Um breve resumo do prato.",
  "imagem": "imagens/carbonara.png"
}
```

O índice se monta sozinho. A lista `categorias`, no começo do arquivo, define a ordem.

Para tirar o fundo de papel de uma ilustração:

```powershell
powershell -ExecutionPolicy Bypass -File ferramentas\recortar-desenho.ps1 -Entrada desenho.webp -Saida imagens\prato.png
```

## Onde está cada coisa

| Arquivo | O que faz |
| --- | --- |
| `data/receitas.json` | Os pratos |
| `js/receitas.js` | Lê o arquivo de pratos |
| `js/paginas.js` | Diagrama os pratos em páginas |
| `js/livro.js` | Capa, abertura, virada, toque e arraste |
| `js/folha.js` | Uma folha de papel que se curva |
| `js/ornamentos.js` | Vinhetas e douração em SVG |
| `imagens/capa.png`, `estampa.png` | O desenho, na capa e ao lado do índice |
| `css/` | Mesa, livro e páginas |
