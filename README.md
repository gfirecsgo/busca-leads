# Radar de Negócios

**Português** | [English](README.en.md)

Encontre no seu bairro quem ainda não tem site e mande a mensagem pronta pelo WhatsApp.

<p align="center">
  <img src="docs/previa.png" alt="Radar de Negócios no computador: busca em três passos, lista de negócios, mapa com os anéis do raio e a carta de um negócio" width="100%">
</p>

## O que o app faz

- **Busca por nicho e bairro, com raio.** Você escolhe o nicho, o bairro e o raio (500 m, 1, 2 ou 5 km). Cada busca traz até 20 negócios do Google Maps dentro do círculo.
- **Cores por situação do site.** Verde é quem não tem site (ou só tem Instagram, Facebook ou WhatsApp). Laranja é quem tem site fraco: não se ajusta ao celular, não tem cadeado (https), está parado há anos ou é uma página provisória, e o motivo aparece na linha. Vermelho é quem já tem um site que parece bom. As cores também aparecem nos pinos do radar.
- **Todos os contatos.** Telefone (celular ou fixo), e-mails, WhatsApp, Instagram, Facebook, TikTok, LinkedIn e YouTube, lidos do site do negócio e da página de contato.
- **Marcar e salvar.** Uma caixa em cada negócio, atalhos para marcar os sem site, e o botão "Salvar marcados" leva os escolhidos para a Minha lista.
- **Carta do negócio com o mapa à vista.** Clique num negócio, na lista ou no mapa, e abre uma carta com contatos, nota, status, mensagem e diagnóstico. A lista e o mapa continuam na tela (no celular, só o mapa), e as setas passam para o próximo.
- **Resumo da busca.** Quantos são quentes, quantos não têm site, quantos têm WhatsApp ou e-mail e a nota média.
- **Nota de oportunidade explicada.** De 0 a 100, com os motivos de cada ponto: quanto falta na internet do negócio e se dá para falar com ele. O que não deu para medir aparece como "não verificado" e baixa a confiança, não a nota. Dá para ordenar por ela.
- **Mensagem pronta no WhatsApp.** O texto muda conforme o caso (sem site, só Instagram, site fraco…) e tem variações, para não sair tudo igual. Dá para editar o modelo dentro do app.
- **Limite diário de mensagens.** O padrão é 20 por dia, e você pode mudar. Mandar muitas mensagens para quem não te conhece pode fazer o WhatsApp bloquear o número.
- **Prévia de site para o cliente.** Um link com uma página simples do negócio, avisando que é uma proposta, para mandar junto com a mensagem.
- **Diagnóstico para o cliente.** Um link com a situação atual, os canais encontrados e um plano curto, feito só com o que o app mediu. Você escolhe em quais mensagens ele vai.
- **Minha lista com status e retorno.** Novo, mensagem enviada, respondeu, fechado, descartado e "não quer contato". Quem não respondeu em 3 dias aparece em "Retornar", com uma segunda mensagem educada.
- **Bairros varridos.** Cada busca fica no mapa com o seu círculo, e o app avisa antes de repetir a mesma área e gastar a cota.
- **Desempenho.** Quantos você chamou, quantos responderam e quantos fecharam, por nicho, por bairro e por faixa da nota.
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
- [x] 139 testes automáticos passando (`npm test`), com lint, tipos e build a cada pull request.

Testado só no modo demonstração, no computador e em tela de celular: a carta do negócio, o resumo da busca, a nota de oportunidade, a ordenação por nota, o diagnóstico e a mensagem que leva os dois links. Os pontos da nota são um palpite inicial: ainda não foram comparados com respostas e fechamentos reais.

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

Rode também o [`supabase/preferencias.sql`](supabase/preferencias.sql) para guardar o seu nome e WhatsApp, os textos das mensagens, os bairros varridos e a contagem de mensagens do dia.

Na nuvem vão só o place ID e o que é seu: nicho, status, datas, anotações e os contatos lidos do site do negócio. Nome, telefone e endereço vêm do Google e ficam só no navegador, porque os termos do Google Maps Platform só deixam guardar o place ID. Num aparelho novo, cada contato aparece com um link para abrir no Google Maps.

## Nota de oportunidade

A nota é uma conta fixa sobre o que a busca já trouxe, sem IA e sem gastar mais cota. Clique na nota para ver os motivos: a soma deles é sempre igual à nota.

| Necessidade | Pontos | Contato e chance de fechar | Pontos |
| --- | --- | --- | --- |
| Sem site próprio | +40 | Tem WhatsApp ou celular | +25 |
| Só rede social ou WhatsApp | +35 | Tem só outro telefone | +8 |
| Página provisória | +28 | Tem e-mail | +5 |
| Site não se ajusta ao celular | +14 | Tem rede social | +5 |
| Site sem cadeado | +8 | 50 avaliações ou mais | +15 |
| Site parado há anos | +8 | De 10 a 49 avaliações | +10 |
| Site parece bom | −15 | Peso do nicho (palpite, ajustável) | 0 a +4 |
| Nenhuma rede social no site | +5 | | |
| Nem WhatsApp nem e-mail no site | +5 | | |
| Nota do Google abaixo de 4 (com 5 avaliações ou mais) | +6 | | |
| Menos de 10 avaliações (se a linha acima não valer) | +4 | | |

**Quente** é 75 ou mais, **morno** de 45 a 74 e **frio** abaixo de 45. Sem nenhum canal de contato, a nota para em 40. A confiança é alta com 4 ou 5 sinais verificados (site, avaliações, telefone, redes e e-mail), média com 3 e baixa com menos. Para calibrar, mude a tabela em `src/lib/oportunidade.ts`. A nota não é salva em lugar nenhum: o app refaz a conta na tela.

## Diagnóstico para o cliente

Clique num negócio, ou na nota dele, para ver os motivos da nota (só para você) e o link de uma página (`/d/...`) com a situação do site, os canais encontrados, o que não foi verificado e um plano curto. Se o negócio está na busca aberta, ela também diz quantos daquela busca têm site próprio. Marque **Incluir na mensagem do WhatsApp** para usar o modelo que leva diagnóstico e prévia. O envio continua manual.

Funciona como a prévia: tudo vai dentro do link, nada fica em servidor e a página não aparece em buscadores. A nota de oportunidade não vai no link: ela serve só para você decidir quem chamar primeiro. As avaliações do Google também não, porque os termos não deixam guardar nem repassar esse dado. Assim como a prévia, o link não tem assinatura: alguém pode montar um com outros dados.

## Prévia de site para o cliente

O botão **Prévia** monta uma página simples com o nome, o nicho e o bairro do negócio, a nota do Google e o botão de WhatsApp dele. No topo, ela avisa que é uma proposta, não o site oficial, e tem um botão para o cliente falar com você. Se o seu WhatsApp for de outro país, escreva com + e o código do país. Nada fica guardado em servidor: tudo vai dentro do próprio link (`/p/...`). A página não aparece em buscadores e não inventa preços, avaliações ou serviços.

Para o cliente abrir no celular, publique as prévias (veja abaixo) com `SO_PREVIA=1`: assim o endereço público só mostra as prévias e os diagnósticos, e a busca com a sua chave continua só no seu computador. Depois coloque esse endereço em `NEXT_PUBLIC_PREVIA_URL` no `.env.local`, e a mensagem do WhatsApp já leva o link.

## Publicar as prévias

Use uma hospedagem cujo plano grátis permita uso comercial, porque a prévia serve para vender sites. A Netlify permite; o plano grátis (Hobby) da Vercel é só para uso pessoal ou não comercial.

Na Netlify, crie o projeto a partir do repositório e adicione `SO_PREVIA=1` em **Project configuration > Environment variables**. Não coloque a chave do Google lá.

## Publicar o app inteiro, só com o seu login

Assim você usa o Radar no celular e não depende do computador. Os links `/p/...` e `/d/...` continuam abertos para os clientes; o resto pede login, e cada rota da API confere no servidor se quem chamou é o dono, antes de gastar qualquer busca.

1. Faça a [lista na nuvem](#lista-na-nuvem-opcional) e rode também o [`supabase/preferencias.sql`](supabase/preferencias.sql).
2. No Supabase, em **Authentication > URL Configuration**, ponha o endereço do app em **Site URL** e em **Redirect URLs** (deixe também `http://localhost:3000`). Em **Sign In / Providers**, desligue o cadastro de novos usuários depois de entrar pela primeira vez.
3. No Google Cloud, na chave do mapa, acrescente `https://seu-app.netlify.app/*` aos sites permitidos.
4. Na Netlify, em **Environment variables**, apague `SO_PREVIA` e crie `COM_LOGIN=1`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_PREVIA_URL`, `GOOGLE_MAPS_API_KEY` (marque como secreta) e `NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY` (não marque: ela aparece no navegador e é protegida pela lista de sites).
5. Publique de novo. As variáveis só valem depois disso.

As cotas diárias do Google continuam sendo o limite do gasto: não aumente.

## Como funciona

- `src/app/api/buscar` acha o centro do bairro pelo OpenStreetMap (grátis, sem gastar cota do Google), chama a busca de texto da Places API (New) limitada a um quadrado em volta do raio, tira o que ficou fora do círculo e classifica cada negócio.
- `src/app/api/enriquecer` abre o site de cada negócio (e a página de contato), extrai e-mails, WhatsApp e redes sociais e procura sinais de site fraco (`src/lib/qualidade.ts`).
- `src/lib/mensagem.ts` monta a mensagem. Ela também pode ser editada dentro do app.
- `src/lib/oportunidade.ts` calcula a nota, e `src/lib/diagnostico.ts` monta e confere o link do diagnóstico.
- "Minha lista" fica salva no navegador (localStorage). Quem recebeu mensagem e não respondeu em 3 dias aparece em "Retornar", com uma segunda mensagem pronta (`src/lib/retorno.ts`), no máximo 2 vezes.
- "Bairros varridos" guarda cada busca com o seu círculo (`src/lib/varreduras.ts`). Antes de gastar uma busca do Google, `src/app/api/local` acha o centro de graça e o app avisa se a área já foi varrida para o mesmo nicho. Só o círculo, o nicho e as contagens ficam guardados, porque os termos do Google não deixam guardar os dados dos lugares.

Feito com Next.js, Tailwind e `@vis.gl/react-google-maps`.

## Roadmap

Itens com 🌱 são bons para quem está começando.

**Deixar mais confiável**
- [ ] Confirmar com uso real a gravação na nuvem, a planilha no Excel, o limite diário e o retorno
- [ ] Calibrar os pontos da nota de oportunidade com respostas e fechamentos reais
- [ ] Ajustar a classificação de site (sem site, fraco, bom) e de telefone com mais buscas reais
- [ ] Testar a leitura de contatos em sites reais de vários nichos
- [ ] Limitar o número de buscas por hora, para quem publicar o app não pagar a conta do Google de estranhos
- [ ] 🌱 Testes para as rotas da API, com respostas do Google simuladas
- [ ] Acessibilidade: navegação pelo teclado e leitor de tela na lista e no mapa

**Novidades**
- [ ] Mais de 20 resultados por busca, com a próxima página do Google
- [ ] Avisar quando um negócio já foi contatado em outra busca
- [ ] Mais sinais de site fraco, como site lento ou sem botão de WhatsApp
- [ ] 🌱 Botão "Copiar mensagem" e mensagem por e-mail
- [ ] 🌱 Mais nichos e uma mensagem própria para cada nicho
- [ ] 🌱 Atalho para abrir o app no macOS e no Linux
- [ ] 🌱 Versão em inglês da interface do app

**Já feito**
- [x] App publicado com login: busca no celular, só para o dono
- [x] WhatsApp, textos das mensagens e bairros varridos guardados na nuvem
- [x] Busca real com raio e classificação de quem não tem site
- [x] Cores por situação do site (sem site, fraco, bom) e seleção para salvar
- [x] Prévia de site publicada na Netlify
- [x] Minha lista na nuvem (Supabase), com login por e-mail
- [x] Lembrete de retorno e lista de "não quer contato"
- [x] Mapa dos bairros já varridos, com aviso antes de repetir a busca
- [x] Planilha para o Excel, limite diário e mensagens com variações
- [x] Painel de desempenho por nicho e bairro
- [x] Nota de oportunidade explicada e diagnóstico para o cliente
- [x] Atalho no Windows
- [x] Revisão de segurança: API só no computador, leitura de sites sem acesso à rede interna, regras no banco

Tem outra ideia? [Abra uma issue](../../issues/new/choose).

## Como contribuir

Toda ajuda é bem-vinda: código, textos, ideias ou testes. Leia o [guia de contribuição](CONTRIBUTING.md), escolha um item do [Roadmap](#roadmap) e abra um pull request. Cada pull request passa por uma checagem automática (lint, tipos, testes e build).

## Apoie o projeto

Se o Radar de Negócios te ajudou e você quiser ajudar a manter o projeto, apoie pelo [Patreon](https://www.patreon.com/c/gfirecsgo). Contribuir com código, testes e ideias também ajuda muito.

## Licença

[MIT](LICENSE): pode usar, copiar, modificar e distribuir, inclusive em projetos comerciais, desde que mantenha o aviso de licença.
