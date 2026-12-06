# HN Lente

Interface estática do leitor de Hacker News, publicada no GitHub Pages.

## Desenvolvimento

```sh
npm ci
npm run dev
```

O build `npm run build` gera `dist/`. O workflow em `.github/workflows/pages.yml` publica o site após cada push em `main`. O Vite usa o caminho base `/hn-lente/` correspondente ao repositório.

## Dados e leitor

O GitHub Pages serve apenas a interface. Os filtros, comentários e o modo de leitura dos artigos usam a API pública do HN Lente, hospedada separadamente em `https://hn-lente.gabriel-pagelkopf.chatgpt.site`. Portanto, essa API precisa continuar ativa e pública. As fontes são o Hacker News e a busca HN da Algolia. Se o artigo externo não puder ser extraído, a interface oferece o link original.

Para usar outra API compatível, defina `VITE_API_BASE` no build.
