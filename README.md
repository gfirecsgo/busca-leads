# Radar de Negócios

**Português** | [English](README.en.md)

Encontre no seu bairro quem ainda não tem site e mande a mensagem pronta pelo WhatsApp.

<p align="center">
  <img src="docs/previa.png" alt="Radar de Negócios no computador: resultados com cores e o radar com os pinos" width="100%">
</p>

## O que o app faz

- **Busca por nicho e bairro, com raio.** Você escolhe o nicho, o bairro e o raio (500 m, 1, 2 ou 5 km). Cada busca traz até 20 negócios do Google Maps dentro do círculo.
- **Cores por situação do site.** Verde é quem não tem site (ou só tem Instagram, Facebook ou WhatsApp). Laranja é quem tem site fraco: não se ajusta ao celular, não tem cadeado (https), está parado há anos ou é uma página provisória, e o motivo aparece na linha. Vermelho é quem já tem um site que parece bom. As cores também aparecem nos pinos do radar.
- **Todos os contatos.** Telefone (celular ou fixo), e-mails, WhatsApp, Instagram, Facebook, TikTok, LinkedIn e YouTube, lidos do site do negócio e da página de contato.
- **Marcar e salvar.** Uma caixa em cada negócio, atalhos para marcar os sem site, e o botão "Salvar marcados" leva os escolhidos para a Minha lista.
- **Mensagem pronta no WhatsApp.** O texto muda conforme o caso (sem site, só Instagram, site fraco…) e tem variações, para não sair tudo igual. Dá para editar o modelo dentro do app.
- **Limite diário de mensagens.** O padrão é 20 por dia, e você pode mudar. Mandar muitas mensagens para quem não te conhece pode fazer o WhatsApp bloquear o número.
- **Prévia de site para o cliente.** Um link com uma página simples do negócio, avisando que é uma proposta, para mandar junto com a mensagem.
- **Minha lista com status e retorno.** Novo, mensagem enviada, respondeu, fechado, descartado e "não quer contato". Quem não respondeu em 3 dias aparece em "Retornar", com uma segunda mensagem educada.
- **Bairros varridos.** Cada busca fica no mapa com o seu círculo, e o app avisa antes de repetir a mesma área e gastar a cota.
- **Desempenho.** Quantos você chamou, quantos responderam e quantos fecharam, por nicho e por bairro.
- **Planilha e nuvem.** A lista pode ser baixada em planilha para o Excel e, se você quiser, guardada na nuvem (Supabase), com login por e-mail.

Funciona no computador e no celular. Sem chave do Google, o app roda em **modo demonstração**, com negócios de exemplo.

## O que já foi testado de verdade

Testado com uma chave real do Google, no computador do mantenedor, no plano grátis e com cotas diárias baixas:

- [x] Busca real no Google Maps com raio: barbearias num bairro de Vitória-ES (20 resultados, 13 sem site próprio) e clínicas veterinárias num bairro de Viana-ES (raio de 2 km).
- [x] Leitura dos contatos nos sites reais desses negócios. Alguns sites não deixam ler, e o app mostra "site não verificado".
- [x] Prévia de site publicada na Netlify com `SO_PREVIA=1`: só as prévias abrem, a busca fica fechada e a página não aparece em buscadores.
- [x] Login por e-mail na lista na nuvem (Supabase), com acesso só para o e-mail dono.
- [x] Proteção das rotas da API: pedidos de outros sites recebem 403.
- [x] Atalho no Windows, que liga o app e abre o navegador.
- [x] 91 testes automáticos passando (`npm test`), com lint, tipos e build a cada pull request.

Ainda não testado com dados reais: a gravação de um contato na nuvem, a planilha aberta no Excel, o limite diário em uso, as cores de site fraco em sites reais e o lembrete de retorno depois de 3 dias. Se você testar, conte numa issue.

> **Projeto aberto e em construção.** Quer ajudar? Veja o [Roadmap](#roadmap) e o guia [Como contribuir](CONTRIBUTING.md).

## Rodar no computador

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo.

```bash
npm install
cp .env.example .env.local   # e cole a sua chave nele
npm run dev
```

Abra http://localhost:3000.

### Atalho no Windows

Para abrir o app com dois cliques, rode uma vez `scripts\criar-atalho.ps1` (botão direito > Executar com o PowerShell). Ele cria o atalho **Radar de Negócios** na Área de Trabalho. O atalho liga o app, se estiver desligado, e abre o navegador. O app fica numa janela minimizada na barra de tarefas (o título dela vira "next-server"). Para desligar, feche essa janela.

## Pegar as chaves do Google

1. Entre em [console.cloud.google.com](https://console.cloud.google.com) e crie um projeto.
2. Vincule uma conta de faturamento (o Google pede cartão, mas tem uma cota grátis por mês). Crie também um orçamento com alerta por e-mail.
3. Em **APIs e serviços > Biblioteca**, ative **Places API (New)** e **Maps JavaScript API**.
4. Em **APIs e serviços > Credenciais**, crie **duas** chaves de API:
   - **Chave do servidor:** em "Restrições de API", deixe só **Places API (New)**. Ela vai em `GOOGLE_MAPS_API_KEY`.
   - **Chave do mapa:** em "Restrições de API", deixe só **Maps JavaScript API**, e em "Restrições de aplicativos" escolha **Sites** com `http://localhost:3000/*` (e o endereço do seu site, se publicar). Ela vai em `NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY`.
   Se trocar uma pela outra, a busca dá erro 403 e o mapa mostra `ApiTargetBlockedMapError`.
5. **Para não pagar nada**, em **Google Maps Platform > Cotas** limite por dia: `SearchTextRequest per day` (por exemplo 20, que fica dentro das 1.000 grátis por mês), as outras cotas diárias da Places API (New) em 0 e `Map loads per day` da Maps JavaScript API em 100. O orçamento do Google só avisa; quem bloqueia de verdade são as cotas.

Para usar só no seu computador, rode `npx next dev -p 3000 -H localhost`: assim ninguém na sua rede usa a sua cota. As rotas da API só respondem à tela do app aberta em `localhost`; para abrir de outro endereço (por exemplo, do celular na mesma rede), coloque esse endereço em `HOSTS_DA_API` no `.env.local`.

## Lista na nuvem (opcional)

Sem isso, a Minha lista fica só no navegador. Para guardar na nuvem e não perder ao limpar o navegador:

1. Crie um projeto grátis em [supabase.com](https://supabase.com).
2. No **SQL Editor**, rode o arquivo [`supabase/lista.sql`](supabase/lista.sql), com o seu e-mail na última linha. Só esse e-mail consegue ler e gravar a lista.
3. Em **Project Settings > API**, copie a URL e a chave publicável para `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` no `.env.local`.
4. No app, clique em **Salvar a lista na nuvem** e entre pelo link que chega no e-mail. A lista que já estava no navegador sobe sozinha.

Na nuvem vão só o place ID e o que é seu: nicho, status, datas, anotações e os contatos lidos do site do negócio. Nome, telefone e endereço vêm do Google e ficam só no navegador, porque os termos do Google Maps Platform só deixam guardar o place ID. Num aparelho novo, cada contato aparece com um link para abrir no Google Maps.

## Prévia de site para o cliente

O botão **Prévia** monta uma página simples com o nome, o nicho e o bairro do negócio, a nota do Google e o botão de WhatsApp dele. No topo, ela avisa que é uma proposta, não o site oficial, e tem um botão para o cliente falar com você. Nada fica guardado em servidor: tudo vai dentro do próprio link (`/p/...`). A página não aparece em buscadores e não inventa preços, avaliações ou serviços.

Para o cliente abrir no celular, publique as prévias (veja abaixo) com `SO_PREVIA=1`: assim o endereço público só mostra as prévias, e a busca com a sua chave continua só no seu computador. Depois coloque esse endereço em `NEXT_PUBLIC_PREVIA_URL` no `.env.local`, e a mensagem do WhatsApp já leva o link.

## Publicar as prévias

Use uma hospedagem cujo plano grátis permita uso comercial, porque a prévia serve para vender sites. A Netlify permite; o plano grátis (Hobby) da Vercel é só para uso pessoal ou não comercial.

Na Netlify, crie o projeto a partir do repositório e adicione `SO_PREVIA=1` em **Project configuration > Environment variables**. Não coloque a chave do Google lá. Para publicar o app inteiro, proteja antes as rotas da API (veja o Roadmap).

## Como funciona

- `src/app/api/buscar` acha o centro do bairro pelo OpenStreetMap (grátis, sem gastar cota do Google), chama a busca de texto da Places API (New) limitada a um quadrado em volta do raio, tira o que ficou fora do círculo e classifica cada negócio.
- `src/app/api/enriquecer` abre o site de cada negócio (e a página de contato), extrai e-mails, WhatsApp e redes sociais e procura sinais de site fraco (`src/lib/qualidade.ts`).
- `src/lib/mensagem.ts` monta a mensagem. Ela também pode ser editada dentro do app.
- "Minha lista" fica salva no navegador (localStorage). Quem recebeu mensagem e não respondeu em 3 dias aparece em "Retornar", com uma segunda mensagem pronta (`src/lib/retorno.ts`), no máximo 2 vezes.
- "Bairros varridos" guarda cada busca com o seu círculo (`src/lib/varreduras.ts`). Antes de gastar uma busca do Google, `src/app/api/local` acha o centro de graça e o app avisa se a área já foi varrida para o mesmo nicho. Só o círculo, o nicho e as contagens ficam guardados, porque os termos do Google não deixam guardar os dados dos lugares.

Feito com Next.js, Tailwind e `@vis.gl/react-google-maps`.

## Roadmap

Itens com 🌱 são bons para quem está começando.

**Deixar mais confiável**
- [ ] Confirmar com uso real a gravação na nuvem, a planilha no Excel, o limite diário e o retorno
- [ ] Ajustar a classificação de site (sem site, fraco, bom) e de telefone com mais buscas reais
- [ ] Testar a leitura de contatos em sites reais de vários nichos
- [ ] Limitar o número de buscas por hora, para quem publicar o app não pagar a conta do Google de estranhos
- [ ] 🌱 Testes para as rotas da API, com respostas do Google simuladas
- [ ] Acessibilidade: navegação pelo teclado e leitor de tela na lista e no mapa

**Novidades**
- [ ] Usar a lista no celular (precisa publicar o app com login)
- [ ] Mais de 20 resultados por busca, com a próxima página do Google
- [ ] Avisar quando um negócio já foi contatado em outra busca
- [ ] Mais sinais de site fraco, como site lento ou sem botão de WhatsApp
- [ ] 🌱 Botão "Copiar mensagem" e mensagem por e-mail
- [ ] 🌱 Mais nichos e uma mensagem própria para cada nicho
- [ ] 🌱 Atalho para abrir o app no macOS e no Linux
- [ ] 🌱 Versão em inglês da interface do app

**Já feito**
- [x] Busca real com raio e classificação de quem não tem site
- [x] Cores por situação do site (sem site, fraco, bom) e seleção para salvar
- [x] Prévia de site publicada na Netlify
- [x] Minha lista na nuvem (Supabase), com login por e-mail
- [x] Lembrete de retorno e lista de "não quer contato"
- [x] Mapa dos bairros já varridos, com aviso antes de repetir a busca
- [x] Planilha para o Excel, limite diário e mensagens com variações
- [x] Painel de desempenho por nicho e bairro
- [x] Atalho no Windows
- [x] Revisão de segurança: API só no computador, leitura de sites sem acesso à rede interna, regras no banco

Tem outra ideia? [Abra uma issue](../../issues/new/choose).

## Como contribuir

Toda ajuda é bem-vinda: código, textos, ideias ou testes. Leia o [guia de contribuição](CONTRIBUTING.md), escolha um item do [Roadmap](#roadmap) e abra um pull request. Cada pull request passa por uma checagem automática (lint, tipos, testes e build).

## Apoie o projeto

Se o Radar de Negócios te ajudou e você quiser ajudar a manter o projeto, apoie pelo [Patreon](https://www.patreon.com/c/gfirecsgo). Contribuir com código, testes e ideias também ajuda muito.

## Licença

[MIT](LICENSE): pode usar, copiar, modificar e distribuir, inclusive em projetos comerciais, desde que mantenha o aviso de licença.
