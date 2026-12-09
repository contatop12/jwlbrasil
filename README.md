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
| Cabeçalho, rodapé, `<head>` | `src/build/layout.ts` (ícones em `src/build/icons.ts`) |
| Componentes (cards, FAQ, mapa, CTA) | `src/build/components.ts` |
| Dados estruturados (JSON-LD) | `src/build/schema.ts` |
| sitemap, robots.txt, llms.txt, `_headers`, `_redirects` | `src/build/seo-files.ts` |
| Estilos | `src/styles/site.css` |
| Interações (onda sonora, localizador, galeria, formulário...) | `src/client/*.ts` |
| Microfone 3D do topo (geometria, materiais, luz, interação) | `src/client/mic3d.ts` |
| Fundo do topo (palco) | `assets-src/images/fundo/hero-palco.jpg` |
| Worker (formulário `/api/contato`, redirecionamentos) | `src/worker/index.ts` |
| Contato e botão flutuante: opções, mensagens prontas de WhatsApp/e-mail, eventos de clique | `src/build/forms.ts` (`CANAIS`) |
| Formulários (desligados na Contato): campos, validação, eventos de envio | `src/shared/contato.ts` (HTML em `src/build/forms.ts`) |

**Topo da home:** o microfone é desenhado em WebGL2 sem biblioteca (~10 kB): a geometria sai de um perfil de revolução no próprio código, então não há arquivo de modelo para baixar. Ele gira, inclina com o ponteiro, pode ser arrastado e acende a grade com a voz no "Teste com a sua voz". Com movimento reduzido fica parado; sem WebGL2 (ou sem JavaScript) aparece a foto do U-585. O fundo é uma imagem de palco gerada por IA (Codex), servida em AVIF de ~20 kB com baixa opacidade.

**Imagens:** coloque o original em `assets-src/images/<pasta>/` e referencie pelo caminho relativo (ex.: `produtos/u-585-1.png`). O build gera as variantes AVIF/WebP com hash e guarda cache em `.cache/img`.

**Novo produto:** adicione o objeto em `products.json` (use um produto existente como modelo). URL, ficha técnica, FAQ, JSON-LD, sitemap e llms.txt são gerados automaticamente.

**Nova loja:** adicione em `stores.json` com `lat`/`lng` (para aparecer no mapa e na busca por proximidade).

## Contato: WhatsApp e e-mail com mensagem pronta

A página **Contato** e o **botão flutuante** (“Fale conosco”, em todas as páginas) mostram as mesmas seis opções de “Como podemos ajudar?”. Escolhida a opção, aparecem os botões **WhatsApp** e **e-mail** com a mensagem já escrita para aquele assunto; a pessoa completa e envia pelo próprio app. Textos, mensagens, destinatário e evento de cada opção ficam em `CANAIS`, em `src/build/forms.ts`. Sem JavaScript, o botão flutuante abre o WhatsApp direto.

| Opção | WhatsApp / e-mail para | Evento de clique |
| --- | --- | --- |
| Quero comprar para revender | (11) 99850-2939 / vendas@ | `jwl_novo_revendedor_clique` |
| Já revendo JWL | (11) 99850-2939 / vendas@ | `jwl_revendedor_atual_clique` |
| Quero encontrar uma loja | busca em `/lojas/` ou pedido de indicação: (11) 99850-2939 / vendas@ | `jwl_encontrar_loja_clique`, `jwl_indicacao_loja_clique` |
| Dúvida sobre um produto | (11) 99850-2939 / vendas@ | `jwl_duvida_produto_clique` |
| Assistência técnica ou garantia | (11) 99850-2939 / assistencia@ | `jwl_assistencia_clique` |
| Parcerias e outros assuntos | (11) 99850-2939 / vendas@ | `jwl_parceria_clique` |

Em Onde comprar, quando a busca não acha loja, aparecem os botões “Pedir indicação” (WhatsApp/e-mail) com a cidade buscada já na mensagem.

Link direto para campanhas: `https://jwlbrasil.com.br/contato/?assunto=revenda` abre a página com “Quero comprar para revender” marcado e os botões à vista; UTMs e gclid na mesma URL continuam valendo. Outras chaves: `revendedor`, `loja`, `duvida`, `assistencia`, `parceria`.

### Reativar os formulários

Os formulários completos de cada fluxo continuam no código, configurados e testados (validação, envio ao webhook do n8n, planilha de leads e eventos de envio confirmado). Para voltar a usá-los na página Contato e na indicação de loja, troque `FORMULARIOS_CONTATO` para `true` em `src/build/forms.ts` e publique (`npm run deploy`). O botão flutuante continua com WhatsApp/e-mail. A página **Assistência técnica** sempre usa o formulário dela (chamado → assistencia@).

## Formulários

Todos os formulários enviam para `POST /api/contato` (Worker), que valida, limita a 5 envios/minuto por IP e repassa o JSON para um webhook (n8n, Make, Zapier, etc.):

```bash
npx wrangler secret put FORM_WEBHOOK_URL     # URL do webhook que recebe os envios
npx wrangler secret put FORM_WEBHOOK_TOKEN   # opcional: enviado no cabeçalho X-JWL-Token
```

Enquanto o webhook não estiver configurado, a API responde 503 e o formulário **não** mostra confirmação: avisa a falha, mantém o que a pessoa digitou (dá para tentar de novo) e oferece WhatsApp ou e-mail com o texto pronto.

Campos, opções e regras de cada fluxo ficam em `src/shared/contato.ts`, usado pelo HTML (`src/build/forms.ts`), pelo navegador (`src/client/form.ts`) e pelo Worker: a validação é a mesma nos dois lados. Cada formulário é um `<form>` próprio e só manda os campos do seu fluxo; o Worker descarta qualquer outro.

### Fluxos (`motivo`) e destinos

| Onde | Opção / formulário | `motivo` | Identificação | `destino` → e-mail |
| --- | --- | --- | --- | --- |
| Contato* | Quero comprar para revender | `novo_revendedor` | Novo revendedor | `comercial` → vendas@ |
| Contato* | Já revendo JWL | `revendedor_atual` | Revendedor atual | `comercial` → vendas@ |
| Contato | Quero encontrar uma loja | — (leva para `/lojas/`) | | |
| Onde comprar (busca sem loja)* | Pedir indicação de loja | `indicacao_loja` | Indicação de loja | `contato` → vendas@ |
| Contato* | Dúvida sobre um produto | `duvida_produto` | Dúvida sobre produto | `contato` → vendas@ |
| Contato | Assistência técnica ou garantia | — (WhatsApp/e-mail da assistência) | | |
| Contato* | Parcerias e outros assuntos | `parceria` | Parcerias e outros assuntos | `contato` → vendas@ |
| Assistência técnica | Abrir um chamado | `assistencia` | Assistência técnica | `assistencia` → assistencia@ |

\* Só com `FORMULARIOS_CONTATO = true`; hoje essas opções usam WhatsApp/e-mail.

### O que o webhook recebe

```jsonc
{
  // campos que o fluxo do n8n «Sites P12 — Formulários → Planilhas de Leads» já lê (não remover sem ajustar o n8n)
  "nome": "…", "email": "", "telefone": "+5519987654321", "tipo": "contato",   // tipo: contato | assistencia
  "produto": "", "mensagem": "Novo revendedor — Loja X — Campinas/SP",           // resumo + mensagem digitada
  "cidade": "São Paulo", "pais": "BR",                                           // geolocalização do IP (coluna «Cidade (IP)»)
  "campos": { "Motivo": "Novo revendedor", "Empresa": "Loja X", "Tipo de operação": "Loja física", "Cidade": "Campinas", "UF": "SP" },
  // formato completo por fluxo
  "motivo": "novo_revendedor",
  "identificacao": "Novo revendedor",
  "destino": "comercial",                       // comercial | contato | assistencia
  "destino_email": "vendas@jwlbrasil.com.br",   // e-mail publicado do destino, para rotear no n8n
  "resumo": "Novo revendedor — Loja X — Campinas/SP",   // use como assunto do e-mail / título no CRM
  "texto": "[Novo revendedor]\nNome: …\nWhatsApp: …",  // corpo pronto, só com campos preenchidos
  "dados": { "nome": "…", "whatsapp": "(19) 98765-4321", "whatsapp_e164": "+5519987654321", "empresa": "…",
             "operacao": "Loja física", "cidade": "Campinas", "uf": "SP", "cnpj": "11.222.333/0001-81", "linhas": ["Microfones"] },
  "whatsapp_link": "https://wa.me/5519987654321",
  "pagina": "/contato/", "utm": { "utm_source": "google", "gclid": "…" }, "landing": "/contato/?assunto=revenda", "referrer": "",
  "origem": "site", "recebido_em": "2026-12-09T14:53:32.505Z", "geo_pais": "BR", "geo_cidade": "São Paulo"
}
```

Telefone sai normalizado (DDD válido, sem números repetidos), e-mail validado, CNPJ opcional validado e formatado (aceita o CNPJ alfanumérico da Receita). Link de site em texto livre é tratado como spam: o navegador pede para tirar o link; se chegar mesmo assim ao Worker, o envio é descartado com resposta “ok”.

### Medição (GA4 / Google Ads)

Eventos enviados pela tag do Google (`src/client/analytics.ts`), sem nome, telefone, e-mail, empresa, CNPJ ou texto livre. Quem tocou em “Não quero” no aviso de cookies não gera evento. Qualquer link com `data-track="evento"` (e `data-track-<parâmetro>="valor"`) é medido no clique, em qualquer página (`src/client/core.ts`).

**Cliques (modo atual, WhatsApp/e-mail):** os eventos da tabela de opções acima, com `canal` (`whatsapp` ou `email`) e `origem` (`contato`, `botao_flutuante` ou `lojas_sem_resultado`). `jwl_encontrar_loja_clique` leva `origem` `contato_loja` (com `com_busca`), `contato_duvida` ou `botao_flutuante`. O clique mostra a intenção; a mensagem em si é enviada fora do site.

**Envios (só com os formulários ligados):** disparam depois que a API confirma o recebimento, uma vez por envio.

| Evento | Quando | Parâmetros |
| --- | --- | --- |
| `jwl_novo_revendedor_enviado` | cadastro de revendedor confirmado | `motivo`, `tipo_operacao`, `uf` |
| `jwl_revendedor_atual_enviado` | mensagem do revendedor atual confirmada | `motivo`, `assunto` |
| `jwl_indicacao_loja_enviada` | pedido de indicação confirmado (Onde comprar) | `motivo`, `uf` |
| `jwl_duvida_produto_enviada` | dúvida confirmada | `motivo` |
| `jwl_parceria_enviada` | mensagem de parceria confirmada | `motivo` |
| `jwl_assistencia_chamado_enviado` | chamado da página Assistência técnica confirmado | `motivo` |

**Conversão primária da campanha de novos revendedores no Google Ads: `jwl_novo_revendedor_clique`** enquanto a Contato usar WhatsApp/e-mail (passa a ser `jwl_novo_revendedor_enviado` se os formulários forem reativados; troque a ação principal no Google Ads junto). No GA4, marque-o como evento-chave (Administrador → Eventos) e importe-o no Google Ads (Metas → Conversões → Importar → Google Analytics 4) como ação **principal** da campanha de captação de revendedores. Os demais ficam como secundários (medem atendimento e navegação, sem otimizar lance). Para o relatório separar `canal` e `origem` (e, com formulários, `tipo_operacao` e `uf`), cadastre-os como dimensões personalizadas de evento no GA4.

## SEO, GEO e AEO

- Title, description, canonical, Open Graph e Twitter Card por página; imagens OG 1200×630 geradas no build.
- JSON-LD: Organization, WebSite, BreadcrumbList, Product (com especificações e vídeo), FAQPage, ItemList, Store, Service.
- `sitemap.xml` com imagens, `robots.txt` liberando buscadores e assistentes de IA, `llms.txt` e `llms-full.txt` (catálogo completo em texto).
- Respostas diretas (“answer capsules”) e FAQs geradas a partir da ficha técnica de cada produto.
- URLs antigas do WordPress/WooCommerce redirecionadas com 301 (`_redirects` e Worker).
- Em `*.workers.dev` o `robots.txt` bloqueia tudo, para a prévia não competir com o domínio oficial.

## Google Analytics e LGPD

A tag do Google (`GT-P84MMDT`) mede desde o primeiro acesso; quem toca em “Não quero” no aviso de cookies tem a medição interrompida e os cookies de medição apagados, e a escolha vale por 12 meses (detalhes em `src/client/core.ts` e na Política de privacidade).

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
