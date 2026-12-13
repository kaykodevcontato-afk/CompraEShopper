# CompraÊ — Configuração do recebimento de pedidos por e-mail

O destinatário central já está definido no projeto: **comprae.shopper@gmail.com**.

> Importante: o site estático do GitHub Pages não pode enviar e-mails sozinho. O projeto inclui um Cloudflare Worker que envia os pedidos usando a API do Resend. O envio só ficará ativo depois de publicar o Worker e configurar as credenciais abaixo.

## 1. Criar conta no Resend

1. Acesse https://resend.com/ e crie sua conta.
2. Cadastre e verifique um domínio seu em Domains. O endereço remetente precisa usar esse domínio verificado, por exemplo `pedidos@seudominio.com.br`.
3. Crie uma API Key em API Keys e copie-a. Não coloque essa chave no JavaScript do site.

## 2. Publicar o Worker na Cloudflare

1. Acesse https://dash.cloudflare.com/ e abra Workers & Pages.
2. Crie um Worker chamado `comprae-pedidos-email`.
3. Copie o conteúdo de `functions/api/order-email.js` para o editor do Worker e publique.
4. Em Settings > Variables and Secrets, adicione:
   - `RESEND_API_KEY` como **Secret**, com a chave criada no Resend.
   - `EMAIL_FROM` como variável, por exemplo `CompraÊ <pedidos@seudominio.com.br>` (use o domínio verificado no Resend).
   - `ALLOWED_ORIGIN` como variável com a origem exata do site, por exemplo `https://SEU-USUARIO.github.io` ou seu domínio personalizado.
5. Publique novamente após salvar as variáveis.

## 3. Conectar o site ao Worker

No arquivo `js/app.js`, localize:

```js
const ORDER_EMAIL_ENDPOINT = "";
```

Preencha com a URL publicada do Worker, acrescentando `/api/order-email`, por exemplo:

```js
const ORDER_EMAIL_ENDPOINT = "https://comprae-pedidos-email.SUA-CONTA.workers.dev/api/order-email";
```

Salve, envie os arquivos atualizados ao GitHub Pages e teste um pedido real de baixo valor/demonstração.

## 4. Teste e segurança

- Confirme que o e-mail chega em `comprae.shopper@gmail.com` (verifique Spam também).
- A API Key fica somente como Secret no Worker.
- O destinatário é fixo no Worker e não pode ser alterado pelo visitante.
- O Worker calcula o subtotal a partir dos itens recebidos, mas este catálogo atual é demonstrativo. Antes de operar comercialmente, valide preços, disponibilidade, taxas e estoque no servidor/banco de dados.
- Configure limites/rate limiting no Worker antes de divulgar o site para reduzir spam e pedidos automatizados.

## 5. Anexos de impressão do pedido

Após atualizar e publicar o Worker acima, cada e-mail enviado para `comprae.shopper@gmail.com` incluirá automaticamente dois arquivos PDF:

- `Pedido_CE-XXXXXXXX_A4.pdf`: versão A4 para arquivo, conferência e impressão comum.
- `Pedido_CE-XXXXXXXX_58mm.pdf`: versão estreita para impressora térmica de 58 mm.

Os dois arquivos são gerados no servidor a partir dos mesmos dados validados do pedido. Não é necessário configurar impressora no site. A impressão é feita pelo estabelecimento ao abrir o anexo recebido no Gmail.

**Atenção:** substitua o código antigo do Worker pelo conteúdo atualizado de `functions/api/order-email.js` e publique novamente. A integração só enviará anexos depois dessa atualização e da configuração do Resend.
