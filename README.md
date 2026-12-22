# Busca Leads

Ache negócios locais sem site, bairro por bairro, e mande a mensagem pronta pelo WhatsApp.

1. **Busque um nicho num bairro.** Cada busca traz até 20 negócios do Google Maps, na lista e no mapa.
2. **Veja quem não tem site.** Sem site, só Instagram, só Facebook, só WhatsApp ou site provisório (Linktree, Google Sites, Wix grátis…) vêm primeiro. O app também diz se o telefone é celular ou fixo.
3. **Veja todos os contatos.** Telefone, e-mails, WhatsApp, Instagram, Facebook, TikTok, LinkedIn e YouTube, lidos do site do negócio e da página de contato.
4. **Mande a mensagem.** Ela sai escrita para cada negócio e muda conforme o caso. Um toque abre o WhatsApp, e o negócio entra em "Minha lista", com status (enviado, respondeu, fechado…).

![Busca Leads](docs/previa.png)

Sem chave do Google, o app roda em **modo demonstração**, com negócios de exemplo.

## Rodar no computador

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo.

```bash
npm install
cp .env.example .env.local   # e cole a sua chave nele
npm run dev
```

Abra http://localhost:3000.

## Pegar a chave do Google

1. Entre em [console.cloud.google.com](https://console.cloud.google.com) e crie um projeto.
2. Vincule uma conta de faturamento (o Google pede cartão, mas tem uma cota grátis por mês). Crie também um alerta de orçamento.
3. Em **APIs e serviços > Biblioteca**, ative **Places API (New)** e **Maps JavaScript API**.
4. Em **APIs e serviços > Credenciais**, crie uma **Chave de API** e, em "Restrições de API", deixe só essas duas marcadas.
5. Cole a chave em `GOOGLE_MAPS_API_KEY` e em `NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY`.

## Publicar na Vercel

Importe o repositório em [vercel.com/new](https://vercel.com/new) e adicione as duas variáveis acima em **Settings > Environment Variables**.

## Como funciona

- `src/app/api/buscar` chama a busca de texto da Places API (New) e classifica cada negócio.
- `src/app/api/enriquecer` abre o site de cada negócio (e a página de contato) e extrai e-mails, WhatsApp e redes sociais.
- `src/lib/mensagem.ts` monta a mensagem. Ela também pode ser editada dentro do app.
- "Minha lista" fica salva no navegador (localStorage).

Feito com Next.js, Tailwind e `@vis.gl/react-google-maps`.
