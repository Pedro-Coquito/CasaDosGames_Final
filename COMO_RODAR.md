# Como rodar o Casa dos Games

Guia passo a passo para Windows. A documentação técnica (arquitetura, API, papel de cada banco, segurança e testes) está no [README.md](README.md).

## Resumo rápido

1. Instale os programas da seção 1 (só na primeira vez).
2. Dê dois cliques em **`1-instalar.bat`** e ajuste a senha do MySQL no `.env` que vai abrir.
3. Dê dois cliques em **`2-preparar-bancos.bat`**.
4. Dê dois cliques em **`3-iniciar.bat`**. O navegador abre sozinho.
5. Entre com `admin@email.com` / `123456`.

Da segunda vez em diante, basta o passo 4 (com MySQL e MongoDB ligados). Para conferir que está tudo certo: **`5-rodar-testes.bat`** e **`4-gerar-evidencias.bat`**.

## Mapa da pasta

```text
CasaDosGames-main/
├── COMO_RODAR.md            este guia
├── README.md                documentação técnica
├── 1-instalar.bat           instala dependências, cria o .env e gera o segredo dos tokens
├── 2-preparar-bancos.bat    cria tabelas, coleção, índices e dados de teste
├── 3-iniciar.bat            abre a API e o site em duas janelas
├── 4-gerar-evidencias.bat   gera o relatório de evidências para a entrega
├── 5-rodar-testes.bat       roda os testes automatizados
├── .env.example             modelo das configurações (copiado para .env)
├── docker-compose.yml       opcional: MySQL e MongoDB via Docker
├── docs/
│   ├── EVIDENCIAS.md        lista de prints e medição da aba Network
│   ├── evidencias/          onde ficam os relatórios e os prints
│   └── ci/ci.yml            CI do GitHub Actions (ativação na seção 5)
├── backend/
│   ├── src/                 API Fastify (rotas, controllers, services, repositories, bancos)
│   └── tests/               testes unitários, de rotas e de integração
├── src/                     frontend React
└── scripts/                 criação do .env, evidências e medição antiga
```

## 1. O que precisa estar instalado

| Programa | Versão | Para quê | Onde baixar | Como conferir |
| --- | --- | --- | --- | --- |
| Node.js | 22.12 ou mais novo (use a LTS do site) | Rodar a API, o React e os testes | https://nodejs.org | `node -v` |
| MySQL Server | 8.0 ou 8.4 | Usuários e jogos | https://dev.mysql.com/downloads/mysql/ | serviço do MySQL ligado em `services.msc` |
| MongoDB Community Server | 7 ou mais novo | Histórico de atividades | https://www.mongodb.com/try/download/community | serviço `MongoDB` ligado em `services.msc` |
| MongoDB Compass (opcional) | qualquer | Ver os documentos e tirar os prints | junto no instalador do MongoDB ou https://www.mongodb.com/try/download/compass | conectar em `mongodb://localhost:27017` |
| MySQL Workbench (opcional) | qualquer | Ver as tabelas e tirar os prints | https://dev.mysql.com/downloads/workbench/ | conectar em `localhost:3306` |

**Dicas na instalação:**

- **MySQL:** anote a senha do usuário `root` que você definir. Ela vai no `.env`. Deixe marcado para rodar como serviço do Windows.
- **MongoDB:** escolha o tipo "Complete" e deixe marcado **"Install MongoD as a Service"**. Não precisa criar usuário nem senha.
- **Node.js:** instale com as opções padrão e feche e abra o terminal depois.

**Alternativa sem instalar os bancos:** com o Docker Desktop instalado, rode `docker compose up -d` nesta pasta. Isso sobe MySQL e MongoDB prontos. Nesse caso, no `.env`, use `DB_PASSWORD=root`.

## 2. Configurar (`1-instalar.bat`)

O script:

1. confere se o Node.js está instalado e na versão certa;
2. roda `npm install`;
3. roda `npm run setup:env`, que cria o `.env` (se ainda não existir) e gera um `JWT_SECRET` aleatório, o segredo que assina os tokens de login;
4. abre o `.env` no Bloco de Notas.

No `.env`, normalmente só muda uma linha:

```env
DB_PASSWORD=a_senha_do_root_do_seu_mysql
```

O resto já vem certo para MySQL e MongoDB instalados no próprio computador. Salve e feche.

| Variável | Valor padrão | Quando mudar |
| --- | --- | --- |
| `DB_HOST`, `DB_PORT` | `localhost`, `3306` | MySQL em outra máquina ou porta |
| `DB_USER`, `DB_PASSWORD` | `root`, vazio | Sempre que o root tiver senha |
| `DB_NAME` | `casa_dos_games` | Raramente |
| `MONGO_URL` | `mongodb://localhost:27017` | Se usar MongoDB Atlas, cole a connection string aqui |
| `MONGO_DB` | `casa_dos_games` | Raramente |
| `HOST`, `PORT` | `localhost`, `3333` | Se a porta 3333 estiver ocupada |
| `JWT_SECRET` | gerado automaticamente | Não mexa. Se apagar, rode `npm run setup:env` de novo |
| `JWT_EXPIRES_IN` | `8h` | Tempo até o login vencer |
| `VITE_API_URL` | `http://localhost:3333` | Se mudar `PORT`, mude aqui também |

## 3. Preparar os bancos (`2-preparar-bancos.bat`)

Com MySQL e MongoDB ligados, o script roda `npm run db:setup`, que:

- cria o database `casa_dos_games` e as tabelas `users` e `games` no MySQL;
- cria a coleção `activity_logs` no MongoDB, com validação e índices;
- insere 12 jogos, 2 usuários de teste e os 12 eventos iniciais do histórico (só se as tabelas estiverem vazias);
- se o banco veio da entrega anterior, adiciona os índices novos e limpa as capas antigas, sem apagar jogos.

Saída esperada num banco novo:

```text
MySQL pronto: tabelas users e games.
MongoDB pronto: coleção activity_logs com validador e índices.
Seed: 12 jogos no MySQL e 12 eventos no MongoDB.
Seed: 2 usuários de teste no MySQL.
```

Rodar de novo não duplica nada.

## 4. Iniciar (`3-iniciar.bat`)

O script abre duas janelas e o navegador:

| Janela | Comando | Endereço |
| --- | --- | --- |
| API Casa dos Games | `npm run server` | http://localhost:3333 |
| Frontend Casa dos Games | `npm run dev` | http://localhost:5173 |

**Não feche essas duas janelas** enquanto estiver usando o sistema. Para parar, feche as janelas ou aperte `Ctrl + C` dentro delas.

Contas de teste:

| E-mail | Senha |
| --- | --- |
| `admin@email.com` | `123456` |
| `usuario@email.com` | `senha123` |

Para conferir se a API enxerga os dois bancos, abra http://localhost:3333/health. O esperado é:

```json
{ "status": "ok", "mysql": "ok", "mongodb": "ok" }
```

O login dura 8 horas. Depois disso, a tela volta sozinha para o login com o aviso "Sua sessão expirou".

### Sem os scripts (pelo terminal)

```bash
npm install
npm run setup:env
npm run db:setup
npm run server        (terminal 1, deixe aberto)
npm run dev           (terminal 2, deixe aberto)
```

## 5. Rodar os testes (`5-rodar-testes.bat`)

São dois grupos:

| Grupo | Comando | O que confere | Precisa dos bancos? |
| --- | --- | --- | --- |
| Testes sem banco | `npm test` | 85 testes: regras de negócio, todas as rotas da API (códigos 200/201/204/400/401/404/409/429/500/503), login com token, CORS | Não |
| Integração | `npm run test:integration` | 13 testes direto no MySQL e no MongoDB: CRUD, índice único, paginação, busca, proteção contra SQL injection, validador e índices do MongoDB | Sim, ligados |

Os testes de integração usam bancos separados (`casa_dos_games_test`), então não mexem nos jogos que você cadastrou.

Para ver a cobertura de código: `npm run test:coverage` (relatório em `coverage/index.html`). Para conferir tudo de uma vez (lint, tipos, formatação, testes e build): `npm run check`.

### Ativar o CI no GitHub (opcional, recomendado)

O arquivo `docs/ci/ci.yml` roda tudo isso automaticamente no GitHub, inclusive com MySQL e MongoDB reais em containers. Para ativar:

1. Na raiz do projeto, crie a pasta `.github` e, dentro dela, a pasta `workflows`.
2. Mova `docs/ci/ci.yml` para `.github/workflows/ci.yml`.
3. Envie para o GitHub. O resultado aparece na aba **Actions** do repositório.

## 6. Gerar as evidências da entrega (`4-gerar-evidencias.bat`)

Com a API ligada (passo 4), o script roda `npm run evidencias`. Ele faz 21 chamadas na API (saúde dos bancos, acesso sem token, login, CRUD completo, erros 400/401/404/409, paginação, filtros, favoritos e leitura do histórico) e salva um relatório em `docs/evidencias/api-<data>.md`. Todas as linhas precisam sair `OK`.

Não rode mais de 4 vezes seguidas no mesmo minuto: o login aceita 10 tentativas por minuto e cada execução usa duas.

Depois siga a lista de prints e a medição da aba Network em [docs/EVIDENCIAS.md](docs/EVIDENCIAS.md).

## 7. Problemas comuns

| O que aparece | Causa | Como resolver |
| --- | --- | --- |
| `'node' não é reconhecido` ou `'npm' não é reconhecido` | Node.js não instalado ou terminal aberto antes da instalação | Instale o Node.js e abra o terminal (ou o .bat) de novo |
| `npm.ps1 não pode ser carregado porque a execução de scripts foi desabilitada` | Política de scripts do PowerShell | Use os arquivos `.bat`, rode os comandos no Prompt de Comando (cmd) ou execute uma vez no PowerShell: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| `Defina JWT_SECRET no arquivo .env` | `.env` sem o segredo dos tokens | Rode `npm run setup:env` (ou o `1-instalar.bat`) |
| `Não foi possível conectar ao MySQL` | Serviço do MySQL desligado | `Win + R`, digite `services.msc`, procure o serviço que começa com `MySQL` e clique em Iniciar |
| `O MySQL recusou o usuário ou a senha` | Senha errada no `.env` | Corrija `DB_PASSWORD` no `.env` |
| `Não foi possível conectar ao MongoDB` | Serviço do MongoDB desligado ou não instalado | Em `services.msc`, inicie o serviço `MongoDB`. Se não existir, instale o MongoDB marcando "Install MongoD as a Service" |
| `EADDRINUSE` na janela da API | A API já está aberta em outra janela | Feche a outra janela ou mude `PORT` e `VITE_API_URL` no `.env` |
| "Muitas tentativas seguidas" no login | Mais de 10 logins em um minuto | Espere um minuto |
| "Sua sessão expirou" | O token de 8 horas venceu ou o `JWT_SECRET` mudou | Entre de novo |
| Aviso "A tabela games tem títulos repetidos" | Banco antigo com jogos de mesmo nome | Renomeie ou exclua os repetidos e rode `2-preparar-bancos.bat` de novo |
| Tela mostra "Não foi possível conectar à API" | A janela da API foi fechada ou deu erro | Veja a mensagem na janela da API e rode `3-iniciar.bat` de novo |
| Histórico mostra "indisponível" | MongoDB parou depois que a API subiu | Ligue o serviço `MongoDB` e clique em "Tentar de novo" |
| O site abriu em outra porta (5174, 5175...) | A porta 5173 estava ocupada | Pode usar normalmente; o endereço certo aparece na janela do Frontend |

### Começar do zero

1. No MySQL Workbench: `DROP DATABASE casa_dos_games;`
2. No MongoDB Compass: apague o banco `casa_dos_games` (ou no `mongosh`: `use casa_dos_games` e `db.dropDatabase()`).
3. Rode `2-preparar-bancos.bat`.

## 8. Checklist antes de entregar

- [ ] `3-iniciar.bat` abre o sistema e `/health` mostra `mysql: ok` e `mongodb: ok`
- [ ] Login, cadastro, edição e exclusão funcionando pela tela
- [ ] Tela Histórico mostrando os eventos, inclusive de um jogo excluído
- [ ] `5-rodar-testes.bat` termina com "Todos os testes passaram"
- [ ] `4-gerar-evidencias.bat` com todas as linhas `OK`
- [ ] Prints da lista de [docs/EVIDENCIAS.md](docs/EVIDENCIAS.md) salvos em `docs/evidencias/`
- [ ] Tabela da medição da aba Network preenchida com os números do seu print
- [ ] O `.env` **não** foi enviado (tem a senha do seu MySQL e o segredo dos tokens); o `.env.example` sim
- [ ] As pastas `node_modules`, `dist` e `coverage` **não** foram enviadas (são recriadas pelos comandos)
