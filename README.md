# report-drive

API Node.js para geração de documentos Google Docs a partir de templates, com suporte a texto e imagens, integrado ao Google Drive.

---

## Índice

1. [Visão Geral](#visão-geral)
2. [Status do Projeto](#status-do-projeto)
3. [O que foi testado](#o-que-foi-testado)
4. [Pré-requisitos e Configuração](#pré-requisitos-e-configuração)
5. [Autenticação](#autenticação)
6. [Scripts](#scripts)
7. [Estrutura do Projeto](#estrutura-do-projeto)
8. [Endpoints](#endpoints)
9. [Templates](#templates)
10. [Comparação Opção 2 vs Opção 3 (imagens)](#comparação-opção-2-vs-opção-3)
11. [Próximos Passos](#próximos-passos)
12. [Configuração Google Cloud Console](#configuração-google-cloud-console)

---

## Visão Geral

O `report-drive` é uma API REST que permite gerar documentos Google Docs de forma programática a partir de templates com placeholders (`{{variavel}}`). Os documentos são salvos automaticamente em uma pasta no Google Drive.

**Casos de uso:**
- Geração automática de relatórios, fichas e notificações
- Documentos com texto parametrizado + imagens
- Integração com outros sistemas via HTTP

**Fluxo geral:**
```
Sistema externo → POST /doc → renderiza template → cria Google Doc no Drive → retorna URL
```

---

## Status do Projeto

> Fase: **POC validada — pronta para evolução**

| Funcionalidade | Status |
|---|---|
| Autenticação OAuth2 com refresh token automático | ✅ Concluído |
| Endpoint `/render` — renderização local de templates | ✅ Concluído e testado |
| Endpoint `/doc` — criação de Google Doc no Drive | ✅ Concluído e testado |
| Pasta `report-doc` criada automaticamente no Drive | ✅ Concluído e testado |
| Endpoint `/doc/image` — imagem via Docs API (Opção 2) | ✅ Concluído e testado |
| Endpoint `/doc/image-html` — imagem via HTML (Opção 3) | ✅ Concluído e testado |
| Estrutura MVC (controllers / services / routes) | ✅ Concluído |
| Hot reload com nodemon | ✅ Concluído |
| Documentação interna | ✅ Concluído |

---

## O que foi testado

Todos os testes abaixo foram executados manualmente via `curl` com o servidor rodando em `http://localhost:3000`.

### ✅ `POST /render` — relatorio
```bash
curl -X POST http://localhost:3000/render \
  -H "Content-Type: application/json" \
  -d '{"type":"relatorio","titulo":"Vendas Marco","data":"01/03/2026","responsavel":"Joao","texto":"Resultado positivo.","valor":"15.000,00"}'
```
**Resultado:** Texto renderizado corretamente com os valores substituídos.

---

### ✅ `POST /render` — notificacao
```bash
curl -X POST http://localhost:3000/render \
  -H "Content-Type: application/json" \
  -d '{"type":"notificacao","destinatario":"Maria","texto":"Reunião amanhã às 10h.","status":"Pendente","referencia":"MTG-07"}'
```
**Resultado:** Texto renderizado corretamente.

---

### ✅ `POST /render` — type inválido (erro 400)
```bash
curl -X POST http://localhost:3000/render \
  -H "Content-Type: application/json" \
  -d '{"type":"inexistente"}'
```
**Resultado:** `{ "error": "type inválido. Use: relatorio, notificacao, ficha-inspecao" }`

---

### ✅ `POST /render` — campo faltando (placeholder mantido)
```bash
curl -X POST http://localhost:3000/render \
  -H "Content-Type: application/json" \
  -d '{"type":"relatorio","titulo":"Parcial"}'
```
**Resultado:** Campos não fornecidos mantêm `{{variavel}}` no texto sem quebrar.

---

### ✅ `POST /doc` — relatorio com nome
```bash
curl -X POST http://localhost:3000/doc \
  -H "Content-Type: application/json" \
  -d '{"type":"relatorio","nome":"Relatorio Vendas Marco","titulo":"Vendas Marco","data":"01/03/2026","responsavel":"Joao","texto":"Resultado positivo.","valor":"15.000,00"}'
```
**Resultado:** Google Doc criado na pasta `report-doc` no Drive. URL retornada.

---

### ✅ `POST /doc` — sem campo `nome` (nome gerado automaticamente)
```bash
curl -X POST http://localhost:3000/doc \
  -H "Content-Type: application/json" \
  -d '{"type":"relatorio","titulo":"Auto","data":"01/03/2026","responsavel":"Carlos","texto":"Teste.","valor":"5.000,00"}'
```
**Resultado:** Documento criado com nome gerado no formato `relatorio-{timestamp}`.

---

### ✅ `POST /doc/image` — Opção 2 (batchUpdate via Docs API)
```bash
curl -X POST http://localhost:3000/doc/image \
  -F "nome=Ficha Inspecao Opcao2" \
  -F "titulo=Inspecao Marco 2026" \
  -F "data=01/03/2026" \
  -F "responsavel=Joao" \
  -F "descricao=Equipamento em bom estado." \
  -F "foto=@/caminho/imagem.jpg"
```
**Resultado:** Google Doc criado com imagem inserida no lugar do placeholder `{{foto}}` via Docs API batchUpdate.
> Requer Google Docs API habilitada no GCP (ver seção de configuração).

---

### ✅ `POST /doc/image-html` — Opção 3 (HTML com `<img>`)
```bash
curl -X POST http://localhost:3000/doc/image-html \
  -F "nome=Ficha HTML" \
  -F "titulo=Inspecao HTML" \
  -F "data=01/03/2026" \
  -F "responsavel=Joao" \
  -F "descricao=Equipamento OK." \
  -F "foto=@/caminho/imagem.jpg"
```
**Resultado:** Google Doc criado a partir de HTML com imagem embutida via `<img src="URL">`. Não requer Docs API.

---

## Pré-requisitos e Configuração

**Requisitos:**
- Node.js v20+
- Projeto configurado no [Google Cloud Console](https://console.cloud.google.com)
- APIs habilitadas:
  - **Google Drive API** — obrigatória
  - **Google Docs API** — obrigatória apenas para `/doc/image`
    > ⚠️ Ative em: https://console.developers.google.com/apis/api/docs.googleapis.com/overview?project=971805250422
    > Após ativar, aguarde ~1 minuto antes de usar.

**Instalação:**
```bash
npm install
cp .env.example .env
# Preencha o .env com suas credenciais
```

**`.env`:**
```env
GOOGLE_CLIENT_ID=       # Client ID do OAuth2 no GCP
GOOGLE_CLIENT_SECRET=   # Client Secret do OAuth2 no GCP
GOOGLE_REDIRECT_URI=https://oauth.pstmn.io/v1/callback
GOOGLE_REFRESH_TOKEN=   # Gerado automaticamente pelo npm run auth
```

---

## Autenticação

O projeto usa **OAuth2 com refresh token**. O token de acesso é renovado automaticamente a cada execução. O refresh token não expira salvo revogação.

**Escopos autorizados:**
- `https://www.googleapis.com/auth/drive`
- `https://www.googleapis.com/auth/documents`

**Como autenticar (primeira vez ou ao renovar):**

**Passo 1 — Abra essa URL no navegador** (vai pedir permissão para Drive + Docs):

```
https://accounts.google.com/o/oauth2/v2/auth?client_id=971805250422-7thqtbpq476g5qru4n2q7vaoddb7v8ga.apps.googleusercontent.com&redirect_uri=https%3A%2F%2Foauth.pstmn.io%2Fv1%2Fcallback&response_type=code&scope=https%3A%2F%2Fwww.googleapis.com%2Fauth%2Fdrive%20https%3A%2F%2Fwww.googleapis.com%2Fauth%2Fdocuments&access_type=offline&prompt=consent
```

**Passo 2 — Autorize** a conta Google e aguarde o redirect.

**Passo 3 — Copie o `code`** da URL de callback e rode:

```bash
npm run auth -- "4/0AXXXXXX..."
# O GOOGLE_REFRESH_TOKEN é salvo automaticamente no .env
```

> Alternativamente, `npm run auth` (sem argumentos) gera a URL dinamicamente usando as variáveis do `.env`.

---

## Scripts

| Comando | Descrição |
|---|---|
| `npm run dev` | Sobe o servidor com **nodemon** — reinicia automaticamente ao salvar |
| `npm run server` | Sobe o servidor sem hot reload |
| `npm run auth` | Inicia o fluxo OAuth2 para obter/renovar tokens |
| `npm start` | Executa a POC do Drive (demonstração de operações CRUD) |

---

## Estrutura do Projeto

```
report-drive/
├── server.js                        # Entry point — inicia o servidor na porta 3000
├── auth.js                          # Script de autenticação OAuth2
├── index.js                         # POC demonstrando operações Drive (criar pasta, upload, renomear, copiar, download)
├── .env                             # Credenciais reais (não versionado)
├── .env.example                     # Template de configuração para novos devs
├── .gitignore                       # Exclui .env, config.json, node_modules
├── templates/
│   ├── relatorio.txt                # Template: relatório com título, data, responsável, texto, valor
│   ├── notificacao.txt              # Template: notificação com destinatário, texto, status, referência
│   ├── ficha-inspecao.txt           # Template: ficha de inspeção com imagem (usado por /doc/image — Opção 2)
│   └── ficha-inspecao-html.html     # Template HTML: ficha de inspeção com <img> (usado por /doc/image-html — Opção 3)
└── src/
    ├── app.js                       # Configuração do Express (middlewares, rotas)
    ├── middleware/
    │   └── upload.js                # Multer com memoryStorage (arquivos em buffer, sem disco)
    ├── routes/
    │   └── index.js                 # Define os 4 endpoints da API
    ├── controllers/
    │   └── docController.js         # Orquestra validação → services → resposta HTTP
    └── services/
        ├── authService.js           # getToken(): retorna access token via refresh token
        ├── driveService.js          # Drive API: getOrCreateFolder, createGoogleDoc, uploadImage, makePublic, createGoogleDocFromHtml
        ├── docsService.js           # Docs API: findPlaceholderIndex, replacePlaceholderWithImage (batchUpdate)
        └── templateService.js       # Lê arquivos .txt/.html e substitui placeholders {{variavel}}
```

---

## Endpoints

### `POST /render`
Renderiza um template localmente e retorna o texto. **Não cria nada no Drive.**

| Campo | Obrigatório | Descrição |
|---|---|---|
| `type` | Sim | `relatorio`, `notificacao` ou `ficha-inspecao` |
| demais campos | Não | Valores para substituir os placeholders do template |

```bash
curl -X POST http://localhost:3000/render \
  -H "Content-Type: application/json" \
  -d '{"type":"relatorio","titulo":"Vendas","data":"01/03/2026","responsavel":"João","texto":"OK.","valor":"100"}'
```

---

### `POST /doc`
Renderiza o template e cria um **Google Doc** na pasta `report-doc` do Drive.

```bash
curl -X POST http://localhost:3000/doc \
  -H "Content-Type: application/json" \
  -d '{"type":"notificacao","nome":"Aviso Sprint","destinatario":"Ana","texto":"Deploy às 18h.","status":"Urgente","referencia":"OPS-12"}'
```

---

### `POST /doc/image` — Opção 2
Cria Google Doc com imagem inserida via **Docs API batchUpdate** no lugar do `{{foto}}`.

> ⚠️ Requer Google Docs API habilitada no GCP.

```bash
curl -X POST http://localhost:3000/doc/image \
  -F "nome=Ficha Inspeção" -F "titulo=Inspeção" -F "data=01/03/2026" \
  -F "responsavel=João" -F "descricao=OK." -F "foto=@/caminho/imagem.jpg"
```

---

### `POST /doc/image-html` — Opção 3
Cria Google Doc com imagem via **template HTML**. Não usa a Docs API.

```bash
curl -X POST http://localhost:3000/doc/image-html \
  -F "nome=Ficha HTML" -F "titulo=Inspeção" -F "data=01/03/2026" \
  -F "responsavel=João" -F "descricao=OK." -F "foto=@/caminho/imagem.jpg"
```

---

## Templates

Templates ficam em `/templates/` e usam a sintaxe `{{variavel}}`.

- Valores não fornecidos mantêm o placeholder no texto (não quebra)
- Suporte a `.txt` (texto simples) e `.html` (com formatação e imagens)

**Como adicionar um novo template:**
1. Crie `templates/meu-template.txt` (ou `.html`)
2. Adicione `'meu-template'` ao array `TEMPLATES` em [src/services/templateService.js](src/services/templateService.js)
3. O endpoint `/doc` já reconhece automaticamente via `type: "meu-template"`

---

## Comparação Opção 2 vs Opção 3

| | Opção 2 — `/doc/image` | Opção 3 — `/doc/image-html` |
|---|---|---|
| Método | Docs API batchUpdate | Upload de HTML convertido para Google Doc |
| Google Docs API necessária | **Sim** | Não |
| Posicionamento da imagem | Exato — substitui `{{foto}}` no doc | Via `<img>` no HTML |
| Múltiplas imagens | Possível (um batchUpdate por placeholder) | Sim (múltiplas tags `<img>`) |
| Formatação HTML | Não | Sim (H1, H2, negrito, etc.) |
| Complexidade de manutenção | Maior | Menor |
| Indicado para | Controle preciso de layout | Docs com formatação rica |

---

## Próximos Passos

### Curto prazo
- [ ] **Múltiplas imagens por documento** — suporte a vários placeholders `{{foto1}}`, `{{foto2}}` no mesmo template
- [ ] **Validação de entrada** — tamanho máximo de arquivo, tipos MIME aceitos, campos obrigatórios por tipo
- [ ] **Testes automatizados** — substituir `npm test` atual (que executa a POC) por testes reais com Jest ou Node test runner

### Médio prazo
- [ ] **Subpastas no Drive por tipo** — salvar relatórios em `report-doc/relatorios/`, fichas em `report-doc/fichas/`, etc.
- [ ] **Listagem de documentos gerados** — endpoint `GET /docs` que retorna os arquivos da pasta `report-doc`
- [ ] **Download do documento** — endpoint `GET /doc/:id/download` que retorna o arquivo em PDF ou DOCX
- [ ] **Variáveis de ambiente por ambiente** — `.env.development`, `.env.production`

### Longo prazo
- [ ] **Banco de dados** — persistir histórico de documentos gerados (id, tipo, data, usuário, URL)
- [ ] **Autenticação da API** — proteger os endpoints com API key ou JWT
- [ ] **Templates dinâmicos** — gerenciar templates via API (CRUD de templates sem deploy)
- [ ] **Webhooks** — notificar sistemas externos quando um doc for gerado

---

## Configuração Google Cloud Console

1. Criar projeto no GCP
2. Criar credencial **OAuth 2.0 Client ID** (tipo: Web application)
3. Adicionar URI autorizado: `https://oauth.pstmn.io/v1/callback`
4. Em **OAuth consent screen** → adicionar email como **Test user**
5. Habilitar as APIs:
   - [Drive API](https://console.developers.google.com/apis/api/drive.googleapis.com/overview?project=971805250422)
   - [Docs API](https://console.developers.google.com/apis/api/docs.googleapis.com/overview?project=971805250422) ← necessária para `/doc/image`
