# JWL Brasil — site

Site institucional e catálogo da JWL Brasil (microfones, mesas de som e áudio profissional), reconstruído a partir de <https://jwlbrasil.com.br/> como site estático em **HTML, CSS e TypeScript**, servido por **Cloudflare Workers** (static assets + um Worker pequeno para o formulário).

- 408 páginas geradas: home, catálogo, 7 categorias, 42 produtos, localizador de lojas, 24 páginas de estado, 324 páginas de loja, institucionais, legais e 404.
- Sem framework no navegador: ~3 kB de JS no núcleo, módulos carregados só nas páginas que usam.
- Imagens em AVIF + WebP responsivos, vídeos em AV1 + H.264, fonte variável única (Archivo) com fallback ajustado.

## Requisitos

- Node.js 24 (`.node-version`); o build roda TypeScript direto no Node, sem etapa de transpilação.
- `ffmpeg` no PATH, só para reprocessar vídeos (`npm run video`).

## Comandos

| Comando | O que faz |
| --- | --- |
| `npm install` | Instala as dependências |
| `npm run build` | Gera o site em `dist/` |
| `npm run dev` | Build + servidor local com recompilação ao salvar (<http://localhost:4321>) |
| `npm run preview` | Serve o `dist/` já gerado (`PORT=xxxx` muda a porta) |
| `npm run typecheck` | Checagem de tipos (build, cliente e Worker) |
| `npm run cf:dev` | Roda o Worker localmente com o Wrangler |
| `npm run cf:check` | Simula o deploy (`wrangler deploy --dry-run`) |
| `npm run deploy` | Build + deploy no Cloudflare |
| `npm run video` | Converte os vídeos de `assets-src/video/originais/` para web |

## Onde editar

| Conteúdo | Arquivo |
| --- | --- |
| Dados da empresa, telefones, redes, categorias, FAQs, depoimentos, menu | `src/data/site.ts` |
| Produtos (nome, categoria, ficha técnica, fotos, vídeo) | `src/data/products.json` |
| Lojas revendedoras (endereço, telefone, coordenadas) | `src/data/stores.json` |
| Política de privacidade e termos | `src/data/legal.json` |
| Páginas | `src/build/pages/*.ts` |
| Cabeçalho, rodapé, `<head>`, ícones | `src/build/layout.ts` |
| Componentes (cards, FAQ, mapa, CTA) | `src/build/components.ts` |
| Dados estruturados (JSON-LD) | `src/build/schema.ts` |
| sitemap, robots.txt, llms.txt, `_headers`, `_redirects` | `src/build/seo-files.ts` |
| Estilos | `src/styles/site.css` |
| Interações (onda sonora, localizador, galeria, formulário...) | `src/client/*.ts` |
| Microfone 3D do topo (geometria, materiais, luz, interação) | `src/client/mic3d.ts` |
| Fundo do topo (palco) | `assets-src/images/fundo/hero-palco.jpg` |
| Worker (formulário `/api/contato`, redirecionamentos) | `src/worker/index.ts` |

**Topo da home:** o microfone é desenhado em WebGL2 sem biblioteca (~10 kB): a geometria sai de um perfil de revolução no próprio código, então não há arquivo de modelo para baixar. Ele gira, inclina com o ponteiro, pode ser arrastado e acende a grade com a voz no "Teste com a sua voz". Com movimento reduzido fica parado; sem WebGL2 (ou sem JavaScript) aparece a foto do U-585. O fundo é uma imagem de palco gerada por IA (Codex), servida em AVIF de ~20 kB com baixa opacidade.

**Imagens:** coloque o original em `assets-src/images/<pasta>/` e referencie pelo caminho relativo (ex.: `produtos/u-585-1.png`). O build gera as variantes AVIF/WebP com hash e guarda cache em `.cache/img`.

**Novo produto:** adicione o objeto em `products.json` (use um produto existente como modelo). URL, ficha técnica, FAQ, JSON-LD, sitemap e llms.txt são gerados automaticamente.

**Nova loja:** adicione em `stores.json` com `lat`/`lng` (para aparecer no mapa e na busca por proximidade).

## Formulários

Os formulários de contato e assistência enviam para `POST /api/contato` (Worker), que valida, limita a 5 envios/minuto por IP e repassa o JSON para um webhook (n8n, Make, Zapier, etc.):

```bash
npx wrangler secret put FORM_WEBHOOK_URL     # URL do webhook que recebe os envios
npx wrangler secret put FORM_WEBHOOK_TOKEN   # opcional: enviado no cabeçalho X-JWL-Token
```

Enquanto o webhook não estiver configurado, o formulário oferece enviar a mensagem pelo WhatsApp ou por e-mail, sem perder o que a pessoa digitou.

## SEO, GEO e AEO

- Title, description, canonical, Open Graph e Twitter Card por página; imagens OG 1200×630 geradas no build.
- JSON-LD: Organization, WebSite, BreadcrumbList, Product (com especificações e vídeo), FAQPage, ItemList, Store, Service.
- `sitemap.xml` com imagens, `robots.txt` liberando buscadores e assistentes de IA, `llms.txt` e `llms-full.txt` (catálogo completo em texto).
- Respostas diretas (“answer capsules”) e FAQs geradas a partir da ficha técnica de cada produto.
- URLs antigas do WordPress/WooCommerce redirecionadas com 301 (`_redirects` e Worker).
- Em `*.workers.dev` o `robots.txt` bloqueia tudo, para a prévia não competir com o domínio oficial.

## Google Analytics e LGPD

A tag do Google (`GT-P84MMDT`) só carrega depois que a pessoa aceita os cookies no banner. A escolha fica salva no navegador e pode ser revista no link “Cookies” do rodapé.

## Deploy e domínio

```bash
npx wrangler login   # uma vez, na conta Cloudflare da P12
npm run deploy
```

O deploy publica em `https://jwlbrasil.<subdominio>.workers.dev`. Para colocar no domínio oficial, com a zona `jwlbrasil.com.br` no Cloudflare, adicione em `wrangler.jsonc`:

```jsonc
"routes": [
  { "pattern": "jwlbrasil.com.br", "custom_domain": true },
  { "pattern": "www.jwlbrasil.com.br", "custom_domain": true }
]
```

e rode `npm run deploy` de novo. Os canônicos e o sitemap já apontam para `https://jwlbrasil.com.br`.

## Estrutura

```
assets-src/        originais: imagens, fonte, vídeos web, geometria dos estados (IBGE)
scripts/           build.ts, serve.ts, video.ts
src/build/         gerador estático (páginas, layout, imagens, SEO)
src/client/        TypeScript do navegador
src/data/          conteúdo (empresa, produtos, lojas, textos legais)
src/styles/        CSS
src/worker/        Worker do Cloudflare
dist/              saída do build (não versionada)
```

---

Desenvolvido por [P12 Digital](https://p12digital.com.br/).
