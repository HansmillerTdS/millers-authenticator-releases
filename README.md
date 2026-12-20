# Miller's Authenticator — versões assinadas

Este repositório publica, **fora do servidor do app**, a lista assinada dos arquivos de cada versão do
[Miller's Authenticator](https://millers.com.br/authenticator/) (autenticador 2FA da Miller's Tech).

O app roda no navegador: quem controla o servidor pode, em tese, trocar o código entregue. Aqui fica um
registro independente do que foi publicado. Se alguém alterar os arquivos no servidor, eles deixam de bater
com a lista assinada. Se alguém alterar o servidor e também esta lista, a assinatura deixa de conferir,
porque a chave privada não fica no servidor nem neste repositório.

## O que tem aqui

| Arquivo | Conteúdo |
|---|---|
| `public-key.pem`, `public-key.txt` | Chave pública Ed25519 e a impressão digital dela |
| `releases/<versão>.json` | SHA-256 de cada arquivo de código (JS, CSS, service worker, ferramenta e Kit de Recuperação) daquela versão |
| `releases/<versão>.json.sig` | Assinatura Ed25519 (base64) dos bytes exatos do `.json` |
| `LATEST` | Última versão publicada |
| `verify.mjs` | Verificador (Node.js 18 ou mais novo, sem dependências) |

Impressão digital da chave (SHA-256 dos 32 bytes):

```
632f 0b70 b094 615a 7134 b193 96ce 9117 969b 73e5 9c14 5fb3 f1f3 8ce4 4d89 e4b0
```

A mesma impressão digital aparece na página
[Segurança e Transparência](https://millers.com.br/authenticator/security).

## Como verificar

```sh
git clone https://github.com/HansmillerTdS/millers-authenticator-releases.git
cd millers-authenticator-releases
node verify.mjs              # última versão: assinatura + arquivos no ar
node verify.mjs 2.4.31       # uma versão específica
node verify.mjs --offline    # só a assinatura da lista
node verify.mjs --file recovery-tool.html   # um arquivo que você tem (ex.: do Kit de Recuperação)
```

Sem Node.js: baixe um arquivo do site sem `?v=` (por exemplo
`https://millers.com.br/authenticator/assets/js/app.js`), calcule o SHA-256 (`sha256sum app.js` ou
`Get-FileHash app.js`) e compare com o valor em `releases/<versão>.json`.

## Limitações

- A assinatura prova que a lista foi feita por quem tem a chave privada da Miller's Tech; não prova que o
  código não tem erros. O código é proprietário e ainda não passou por auditoria independente.
- O navegador não confere a assinatura sozinho: a verificação é feita por você, com este repositório.
  Uma alteração no servidor dirigida só a algumas pessoas, em algum momento, pode passar despercebida por
  quem não verifica.
- Páginas geradas pelo servidor (PHP) e imagens não entram na lista (as imagens são recomprimidas pela CDN).
- Logo depois de uma versão nova, a CDN pode entregar por alguns minutos um arquivo antigo.

Contato: millerstech.2fa@gmail.com
