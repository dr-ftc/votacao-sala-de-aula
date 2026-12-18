# Sistema de Votação em Sala de Aula (A, B, C, D)

**Google Sites + Google Apps Script**  
*Elaborado por prof. Fábio Tremea Cichelero*

---

## O que vem neste pacote

| Arquivo | Onde usar | Descrição |
| --- | --- | --- |
| `Código.gs` | Google Apps Script | Código do servidor |
| `Resultados.html` | Google Apps Script | Painel do professor com `%` ao vivo, PIN e CSV |
| `Index.html` | Google Sites *(Incorporar código)* | Página de votação dos alunos (apenas letras A–D) |

---

## Passo 1: Configurar o servidor (Google Apps Script)

1. Acesse [script.google.com](https://script.google.com) e clique em **Novo projeto**.
2. No arquivo que já vem aberto (`Código.gs`), apague tudo e cole o conteúdo do arquivo **`Código.gs`** deste pacote.
3. *(Opcional)* Na primeira linha do `Código.gs`, troque o PIN padrão por uma senha de sua preferência (mantenha as aspas):
   ```javascript
   const RESET_PIN = '1234';
   ```
4. Na barra lateral, em **Arquivos**, clique no botão **`+`** > **HTML**.  
   Dê o nome exato de **`Resultados`** *(com **R** maiúsculo, sem `.html`)*.  
   Apague o que vier preenchido e cole o conteúdo de **`Resultados.html`**.
5. Salve tudo (`Ctrl+S` ou ícone de disquete).

---

## Passo 2: Publicar (implantar) o script

1. No canto superior direito, clique em **Implantar** > **Nova implantação**.
2. Clique no ícone de engrenagem ao lado de **Selecionar tipo** e escolha **App da Web**.
3. Preencha assim:
   - **Executar como:** `Eu` *(seu e-mail)*
   - **Quem pode acessar:** `Qualquer pessoa`
4. Clique em **Implantar** e autorize as permissões da sua conta Google *(como o script foi criado por você, é normal aparecer o aviso de app não verificado: clique em **Avançado** > **Acessar projeto**)*.
5. **Copie a URL do app da Web** gerada (ela termina com `/exec`). Você vai precisar dela nos passos 3 e 4!

> **Dica:** se a sua conta institucional bloquear a opção *"Qualquer pessoa"*, faça este passo usando um e-mail `@gmail.com` pessoal.

---

## Passo 3: Configurar a página dos alunos (Google Sites)

1. Abra o arquivo **`Index.html`** deste pacote no Bloco de Notas (ou qualquer editor de texto).
2. Localize a linha:
   ```javascript
   const API_URL = '...';
   ```
   e substitua a URL que está entre aspas pela **sua URL** copiada no Passo 2 (mantendo as aspas e o `/exec` no final).
3. No [Google Sites](https://sites.google.com), crie um novo site.
4. Na página inicial (a que os alunos vão acessar), clique em:  
   **Inserir** > **Incorporar** > aba **Incorporar código**
5. Cole **todo** o conteúdo já editado do `Index.html`, clique em **Próxima** e depois em **Inserir**.
6. Redimensione a caixa para ficar bem visível no celular e no computador.
7. Clique em **Publicar**.
8. Em configurações de compartilhamento, deixe o site publicado como **Público** *(qualquer pessoa com o link pode ver)*. Isso garante que os alunos votem sem login e sem precisar abrir aba anônima.

---

## Passo 4: Acessar o painel do professor (Resultados + Reset + CSV)

O painel de resultados **não** usa o link do Google Sites.  
Para abri-lo, pegue a URL copiada no Passo 2 e acrescente `?page=resultados` no final:

```text
[https://script.google.com/macros/s/SEU_ID/exec?page=resultados](https://script.google.com/macros/s/SEU_ID/exec?page=resultados)
```

Salve esse link nos favoritos do seu navegador!

- Ao abrir, digite o PIN definido em `Código.gs` *(padrão: `1234`)*.
- Enquanto a aba estiver aberta, os botões de reset e histórico **não** pedem o PIN novamente.
- Cada rodada com votos é salva automaticamente no histórico em formato CSV (`timestamp,rodada,votosA,votosB,votosC,votosD`) ao clicar em **Nova questão (zerar votos)** ou **Zerar votos e rodadas**.
- Para baixar, copiar ou limpar o histórico, use a faixa **Histórico (CSV)** na parte inferior do painel *(o botão **Limpar histórico** fica dentro de **Ver / Copiar**)*.

---

## Dica importante: como atualizar no futuro sem mudar o link

Sempre que alterar `Código.gs` ou `Resultados.html`:

1. Salve (`Ctrl+S`).
2. Clique em **Implantar** > **Gerenciar implantações**.
3. Clique no ícone de lápis (**Editar**).
4. Em **Versão**, selecione **Nova versão** e clique em **Implantar**.

Assim, a URL `/exec` continua exatamente a mesma e você não precisa alterar nada no Google Sites nem nos seus favoritos.