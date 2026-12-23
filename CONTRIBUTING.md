# Como contribuir

O Radar de Negócios é aberto e feito pela comunidade. Toda ajuda conta: corrigir um erro, melhorar um texto, adicionar um nicho ou construir um item do [Roadmap](README.md#roadmap).

## Antes de começar

- Procure nas [issues](../../issues) se alguém já está cuidando do assunto.
- Para uma mudança grande, abra uma issue primeiro e conte a ideia. Assim ninguém faz trabalho em dobro.
- Itens do Roadmap marcados com 🌱 são os mais simples.

## Passo a passo

1. Faça um fork do repositório e crie uma branch com um nome que diga o que ela faz, por exemplo `exportar-csv`.
2. Instale e rode o projeto:

   ```bash
   npm install
   npm run dev
   ```

   Sem chave do Google, o app roda em modo demonstração, o que basta para quase tudo na interface. Para testar a busca real, veja "Pegar a chave do Google" no [README](README.md).
3. Antes de enviar, confira que está tudo certo:

   ```bash
   npm run lint
   npm run typecheck
   npm test
   npm run build
   ```

4. Abra um pull request explicando o que mudou e por quê. Se mexeu na tela, coloque um print.

## Combinados

- Textos da interface em **português do Brasil**, simples e diretos.
- O README existe em português ([README.md](README.md)) e em inglês ([README.en.md](README.en.md)). Ao mudar um, mude o outro no mesmo pull request.
- Nunca coloque chaves, senhas ou tokens no código. Use o `.env.local`, que não vai para o GitHub.
- Respeite os dados dos negócios: use só informação pública e não guarde mais do que o app precisa.
- Ao contribuir, você concorda que seu código fica sob a [licença MIT](LICENSE) do projeto.
- Seja gentil nas issues e nas revisões. Todo mundo aqui está aprendendo.

## Onde fica cada coisa

| Arquivo | O que faz |
| --- | --- |
| `src/app/api/buscar/route.ts` | Busca na Places API (New) e classifica cada negócio |
| `src/app/api/enriquecer/route.ts` | Abre o site do negócio e extrai os contatos |
| `src/lib/classificar.ts` | Decide se o negócio tem site próprio e se o telefone é celular ou fixo |
| `src/lib/extrair.ts` | Acha e-mails, WhatsApp e redes sociais no HTML |
| `src/lib/oportunidade.ts` | A nota de oportunidade e a tabela de pontos |
| `src/lib/diagnostico.ts` | O link do diagnóstico para o cliente |
| `src/lib/mensagem.ts` | Monta a mensagem do WhatsApp |
| `src/lib/nichos.ts` | A lista de nichos |
| `src/components/` | As telas: busca, lista, mapa e contatos |
