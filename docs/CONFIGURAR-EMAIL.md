# CompraÊ — Envio de pedidos pelo aplicativo de e-mail

O destinatário dos pedidos está definido como **comprae.shopper@gmail.com**.

## Como funciona

O site usa um link `mailto:`. Quando o cliente preenche o checkout e clica em **Enviar pedido**, o navegador solicita a abertura do aplicativo de e-mail padrão do dispositivo (por exemplo, Gmail, Outlook ou Mail), com o destinatário, assunto e corpo da mensagem preenchidos.

O corpo inclui:
- Nome, WhatsApp e e-mail do cliente;
- Endereço, número, bairro e referência;
- Produtos, quantidades, preços e subtotal;
- Forma de pagamento e observações.

## Precisa configurar servidor?

Não. Para esse método simples, não é necessário Resend, Cloudflare Worker, API Key ou backend. Basta publicar os arquivos atualizados do site.

## Limitações importantes

1. O `mailto:` apenas abre o aplicativo de e-mail. O cliente precisa conferir a mensagem e tocar em **Enviar**. O site não consegue confirmar se a mensagem foi efetivamente enviada ou recebida.
2. O dispositivo precisa ter um aplicativo/serviço de e-mail configurado para tratar links de e-mail. Se não houver, o navegador pode não abrir nada ou pedir para escolher um aplicativo.
3. O link de e-mail não anexa automaticamente arquivos PDF. Portanto, nesta versão, os formatos A4 e 58 mm não são anexados. Para envio automático com PDFs anexos, será necessário manter uma integração de servidor, como Cloudflare Worker + Resend.
4. O carrinho não é apagado automaticamente ao abrir o e-mail. Isso evita perder o pedido antes de o cliente concluir o envio.

## Teste

1. Publique a pasta do site no GitHub Pages.
2. Abra o site em um computador com aplicativo de e-mail configurado e faça um pedido de teste.
3. Repita em um celular com Gmail ou outro aplicativo de e-mail configurado.
4. Confira se o destinatário `comprae.shopper@gmail.com`, o assunto e os dados do pedido aparecem corretamente.
5. Toque em **Enviar** no aplicativo de e-mail e confirme o recebimento na caixa de entrada (e na pasta Spam, se necessário).


## Editar produtos
O catálogo fica no `index.html`, dentro do bloco `CATÁLOGO DE PRODUTOS — EDITE AQUI!`. Edite nome, foto, preço, peso, unidade e descrição diretamente nesse bloco. As imagens devem ficar em `assets/products/`.
