## Casa dos Games

Catálogo de jogos em React + TypeScript com API Fastify, autenticação por token e **persistência poliglota**:

- **MySQL**: usuários e catálogo de jogos (dados estruturados, com restrições e CRUD).
- **MongoDB**: histórico de atividades (cadastros, edições, exclusões e logins).

Favoritos continuam no `localStorage` do navegador (só os ids).

Alunos: Matheus Soares, Pedro Cavalcanti Coquito, Yan Mendonça.

> **Para rodar o projeto, siga o [COMO_RODAR.md](COMO_RODAR.md).** Ele lista o que instalar e usa os scripts `1-instalar.bat` a `5-rodar-testes.bat`. Este README é a documentação técnica.

## Como Executar a Aplicação

Siga o passo a passo abaixo para clonar e rodar o projeto localmente em seu ambiente de desenvolvimento.

# 1. Clonar o repositório

Abra o seu terminal e execute o comando abaixo para clonar o projeto:

```
git clone https://github.com/matheus-soares-simao/CasaDosGames.git
```

# 2. Acessar a pasta do projeto

Navegue até o diretório recém-criado:

```
cd CasaDosGames_Final
```

# 3. Instalar as dependências

Instale todas as dependências necessárias listadas no projeto:
```
# Usando npm
npm install

# Ou se preferir usar yarn
yarn install
```



## O que mudou nesta entrega (N2)

| Antes | Agora |
| --- | --- |
| Só MySQL | MySQL + MongoDB, cada um com papel próprio |
| Login comparava e-mail e senha com um objeto fixo no frontend | Login consulta a tabela `users` no MySQL, confere o hash scrypt e devolve um token JWT |
| API aberta: qualquer um podia apagar um jogo com `curl` | Rotas de jogos e histórico exigem `Authorization: Bearer <token>`; login limitado a 10 tentativas por minuto |
| Título de jogo podia repetir | Índice único no MySQL e resposta `409 Conflict` |
| Home e Favoritos baixavam o catálogo inteiro (`GET /games`) | Home pede só o total (`COUNT`); Favoritos pede só os ids favoritados (`GET /games/by-ids`). A rota da lista completa foi removida |
| Capa SVG gerada pela API e gravada no banco, viajando em toda listagem | Banco guarda só a URL; sem imagem, o React desenha a capa. A página de 10 jogos caiu de 8,6 KB para 2,3 KB |
| Sem testes | 85 testes automatizados (sem banco) + 13 de integração (bancos reais) + CI no GitHub Actions |
| Sem registro do que acontecia | Cada cadastro, edição, exclusão e login vira um documento no MongoDB |
| Sem `.env.example` | `.env.example`, geração do segredo, `docker-compose.yml`, scripts `.bat` e script de evidências |

## Arquitetura

O backend usa **arquitetura em camadas**. O projeto tem uma entidade central (jogo) e dois recursos de apoio (login e histórico). Camadas deixam explícito o caminho de cada requisição, e a mesma divisão foi repetida nos três recursos. MVC com pasta de views não se aplica, porque a tela é o React.

| Camada | Pasta | Responsabilidade |
| --- | --- | --- |
| Rota | `routes/` | URL, método HTTP, qual schema valida a entrada e se a rota é pública ou protegida. Não acessa banco. |
| Schema | `schemas/` | JSON Schema de corpo, parâmetros e querystring. Entrada inválida para aqui com `400`. |
| Controller | `controllers/` | Lê a requisição já validada, pega o autor do token, chama o service e define o status HTTP (`201`, `204`). |
| Service | `services/` | Regras de negócio: normalizar texto, impedir título repetido (`409`), calcular página, conferir senha e registrar o histórico. |
| Repository | `repositories/` | Único lugar que fala com banco. SQL parametrizado no MySQL e filtros montados em objeto no MongoDB. |
| Database | `database/` | Conexões (pool do `mysql2` e `MongoClient`), criação de tabelas, coleção, índices, migrações e seed. |
| Plugins | `plugins/` | Recursos transversais do Fastify: autenticação JWT e tratamento central de erros. |

`app.ts` monta a aplicação (plugins, rotas, CORS) **sem abrir porta e sem tocar nos bancos**. `server.ts` prepara os bancos e chama `listen`. Essa separação é o que permite testar todas as rotas com `app.inject()`, sem servidor rodando.

Nenhum arquivo mistura HTTP, regra de negócio e consulta. Exemplo: `games.controller.ts` não sabe que existe SQL, e `games.repository.ts` não sabe que existe status HTTP.

### Por que cada dado está em cada banco

**MySQL (relacional): `users` e `games`**

- Os dois têm formato fixo e conhecido (mesmas colunas em todas as linhas).
- Precisam de restrições que o banco garante sozinho: `UNIQUE` em `users.email` e em `games.title`.
- O catálogo precisa de filtro, ordenação, `COUNT` e paginação com `LIMIT/OFFSET`, que o SQL resolve direto.
- O seed usa transação: ou entram todos os jogos iniciais ou nenhum.

**MongoDB (documentos): coleção `activity_logs`**

- Cada tipo de evento tem um formato diferente. Uma edição guarda só os campos que mudaram (`{ title: { from, to } }`), uma exclusão guarda uma cópia do jogo removido, um login não guarda nada além do e-mail. Em SQL isso viraria uma tabela cheia de colunas vazias ou um campo JSON sem estrutura.
- O histórico precisa sobreviver à exclusão do jogo. Com chave estrangeira no MySQL, excluir o jogo apagaria ou bloquearia o histórico. No MongoDB o documento guarda só o id e o título, sem vínculo.
- É gravação contínua (só inserção) e leitura sempre "mais recentes primeiro", filtrada por jogo ou por ação. Os índices da coleção foram criados exatamente para essas consultas.

### Exemplo de documento no MongoDB

```json
{
  "_id": { "$oid": "6b10710510f3cd449d008a57" },
  "action": "game.updated",
  "entity": { "type": "game", "id": 13, "title": "Galáxia Perdida: Remaster" },
  "actor": "admin@email.com",
  "details": {
    "source": "api",
    "changes": {
      "title": { "from": "Galáxia Perdida", "to": "Galáxia Perdida: Remaster" },
      "platform": { "from": "PC", "to": "Web Browser" }
    }
  },
  "createdAt": { "$date": "2026-12-02T19:30:27.000Z" }
}
```

A coleção tem um validador `$jsonSchema` (campos `action`, `entity`, `details` e `createdAt` obrigatórios, `action` limitado às ações conhecidas) e três índices: `{ createdAt: -1 }`, `{ entity.type: 1, entity.id: 1, createdAt: -1 }` e `{ action: 1, createdAt: -1 }`. O `actor` vem do token verificado, não de algo que o navegador possa escolher.

### Quando cada banco é usado

| Ação na tela | MySQL | MongoDB |
| --- | --- | --- |
| Login | `SELECT` em `users` pelo e-mail | grava `auth.login` ou `auth.login_failed` |
| Catálogo (busca, filtro, página) | `SELECT ... LIMIT ? OFFSET ?` e `COUNT(*)` | |
| Home | `COUNT(*)` do catálogo e `SELECT ... WHERE id IN (?)` dos favoritos | últimos 3 eventos |
| Favoritos | `SELECT ... WHERE id IN (?)` | |
| Cadastrar jogo | `INSERT` em `games` | grava `game.created` |
| Editar jogo | `UPDATE` em `games` | grava `game.updated` só com os campos alterados |
| Excluir jogo | `DELETE` em `games` | grava `game.deleted` com a cópia do jogo |
| Tela Histórico e detalhe do jogo | | `find` com filtro, `sort`, `skip`, `limit` e `countDocuments` |

O histórico é gravado depois que a operação no MySQL foi confirmada. Se o MongoDB cair nesse meio tempo, o jogo continua salvo, a API responde normalmente e o erro aparece no log da API. É uma escolha consciente: os dois bancos não compartilham transação, e travar o cadastro porque o log falhou seria pior para o usuário. A tela de histórico responde `503` com mensagem clara enquanto o MongoDB estiver fora.

## Árvore de pastas

```text
backend/
├── server.ts                          # prepara os bancos e abre a porta
├── src/
│   ├── app.ts                         # monta a aplicação: plugins, CORS, rotas públicas e protegidas
│   ├── config/auth.ts                 # JWT_SECRET e validade do token
│   ├── database/
│   │   ├── env.ts                     # variáveis de ambiente dos dois bancos
│   │   ├── connection.ts              # pool do MySQL
│   │   ├── mongo.ts                   # MongoClient e nome da coleção
│   │   ├── schema.sql                 # tabelas users e games (script SQL)
│   │   ├── mysql-setup.ts             # cria database, tabelas e índices; migra bancos da versão anterior
│   │   ├── mongo-setup.ts             # cria a coleção activity_logs, validador e índices
│   │   ├── seed.ts                    # 12 jogos e 2 usuários, só com tabela vazia
│   │   ├── bootstrap.ts               # ordem: MySQL, MongoDB, seed
│   │   ├── setup.ts                   # comando npm run db:setup
│   │   └── mysql-errors.ts            # reconhece violação de índice único
│   ├── routes/                        # games, auth, activities, health
│   ├── schemas/                       # JSON Schema de cada rota
│   ├── controllers/                   # games, auth, activities
│   ├── services/                      # games, auth, activities, health
│   ├── repositories/                  # games e users (MySQL), activities (MongoDB)
│   ├── plugins/
│   │   ├── auth.ts                    # JWT e hook authenticate (401)
│   │   └── error-handler.ts           # 400, 404, 409, 429, 500 sem detalhes internos
│   ├── errors/app-error.ts            # erro com status HTTP lançado pelos services
│   ├── types/                         # Game, User, Activity
│   └── utils/password.ts              # hash scrypt
└── tests/
    ├── unit/                          # regras de negócio (repositórios simulados)
    ├── http/                          # rotas via app.inject: status, mensagens, token, CORS
    ├── integration/                   # repositórios contra MySQL e MongoDB reais
    └── helpers/

src/
├── pages/                             # Login, Home, ListaJogo, FormJogo, DetalhesJogo, Favoritos, Historico
├── components/
│   ├── ActivityList/                  # lista de eventos (Histórico, detalhe, Home)
│   ├── GameCover/                     # imagem do jogo ou capa desenhada com título e gênero
│   ├── GameCard/                      # card da listagem
│   ├── Pagination/                    # anterior, próxima e página atual (catálogo e histórico)
│   ├── Feedback/                      # carregando, erro com "tentar de novo" e lista vazia
│   └── NavBar/
├── hooks/                             # usePaginatedGames, useActivities, useFavoriteGames
├── services/api.ts                    # todas as chamadas HTTP; envia o token e trata 401
├── constants/                         # gêneros, cores, plataformas, rótulos das ações
├── types/                             # Game, User, Activity
└── utils/                             # sessão, token, favoritos, medição antiga de filtro

scripts/
├── setup-env.ts                       # cria o .env e gera um JWT_SECRET aleatório
├── evidence.ts                        # npm run evidencias: relatório real dos fluxos
└── measure-list.ts                    # npm run measure (medição da N1)

docs/ci/ci.yml                         # CI do GitHub Actions; para ativar, mover para .github/workflows/
```

## Fluxo de uma requisição

Busca no catálogo pelo texto `neon`, página 1:

1. A pessoa digita no campo da tela `ListaJogo` (a busca espera 300 ms sem digitação antes de chamar a API).
2. `usePaginatedGames` chama `fetchPaginatedGames` em `src/services/api.ts`, que acrescenta `Authorization: Bearer <token>`.
3. O navegador envia `GET /games/paginated?page=1&limit=10&search=neon&sort=title-asc`.
4. O hook `authenticate` confere assinatura e validade do token. Sem token ou com token vencido: `401`.
5. O schema valida a querystring. `page=0` ou `limit=80` param aqui com `400`.
6. `games.controller.ts` entrega a query ao service.
7. `games.service.ts` calcula `offset = (page - 1) * limit` e pede, em paralelo, a página e o total.
8. `games.repository.ts` executa no MySQL o `SELECT` com `LIKE ?`, `ORDER BY`, `LIMIT ? OFFSET ?` e o `COUNT(*)` com o mesmo filtro. O texto vai como parâmetro (`%neon%`), nunca concatenado.
9. A API responde `{ data, total, page, limit, totalPages }`.
10. O React mostra os cards, o total, "Página X de Y" e os botões Anterior/Próxima.

Edição de um jogo:

1. `FormJogo` envia `PUT /games/13` com o corpo e o token.
2. O schema valida o corpo. O service confere se o jogo existe (`404`) e se o novo título já pertence a outro jogo (`409`).
3. O repository faz o `UPDATE` parametrizado no MySQL.
4. O service compara o jogo antes e depois e grava no MongoDB um `game.updated` só com os campos alterados e o e-mail que veio do token.
5. O React volta para o detalhe, que recarrega o jogo e o "Histórico deste jogo".

## Pré-requisitos

O passo a passo detalhado, com links de download e solução de problemas, está no [COMO_RODAR.md](COMO_RODAR.md).

- Node.js 22.12 ou superior (a versão LTS atual do site serve). O Vite e o Vitest deste projeto não rodam em versões anteriores.
- MySQL 8 em `localhost:3306`, com o serviço do MySQL ligado.
- MongoDB 7 ou superior em `localhost:27017`, com o serviço `MongoDB` ligado. Também funciona com MongoDB Atlas, trocando `MONGO_URL`.

**Alternativa com Docker:** `docker compose up -d` sobe MySQL e MongoDB prontos. Nesse caso use `DB_PASSWORD=root` no `.env`.

## Configurar

```bash
npm install
npm run setup:env
```

`setup:env` cria o `.env` a partir do `.env.example` e gera um `JWT_SECRET` aleatório. Depois, ajuste `DB_PASSWORD` com a senha do root do MySQL.

| Variável | Padrão | Uso |
| --- | --- | --- |
| `DB_HOST`, `DB_PORT` | `localhost`, `3306` | Endereço do MySQL |
| `DB_USER`, `DB_PASSWORD` | `root`, vazio | Credenciais do MySQL |
| `DB_NAME` | `casa_dos_games` | Database criado pelo setup |
| `MONGO_URL` | `mongodb://localhost:27017` | Endereço do MongoDB (local ou Atlas) |
| `MONGO_DB` | `casa_dos_games` | Banco do MongoDB |
| `HOST`, `PORT` | `localhost`, `3333` | Onde a API escuta. `localhost` aceita só conexões deste computador |
| `JWT_SECRET` | gerado pelo `setup:env` | Assina os tokens. A API não sobe sem ele ou com menos de 32 caracteres |
| `JWT_EXPIRES_IN` | `8h` | Validade do token |
| `VITE_API_URL` | `http://localhost:3333` | Endereço da API usado pelo React |

O `.env` está no `.gitignore`. Não commite senha nem segredo.

## Criar as estruturas e os dados de teste

```bash
npm run db:setup
```

1. Cria o database `casa_dos_games` e as tabelas `users` e `games` (script em `backend/src/database/schema.sql`). Em bancos da versão anterior, adiciona os índices novos, troca as capas SVG gravadas por vazio e converte `thumbnail` para `VARCHAR(2048)`, sem apagar dados.
2. Cria no MongoDB a coleção `activity_logs` com validador e índices.
3. Se a tabela `games` estiver vazia, insere 12 jogos e registra 12 eventos `game.created` de origem "seed" no MongoDB.
4. Se a tabela `users` estiver vazia, cria duas contas de teste com senha em hash: `admin@email.com` / `123456` e `usuario@email.com` / `senha123`.

A API também roda esse preparo ao subir. Rodar de novo não duplica nada.

## Executar

```bash
npm run server     # terminal 1: API em http://localhost:3333
npm run dev        # terminal 2: React em http://localhost:5173
```

`GET /health` responde `{ "status": "ok", "mysql": "ok", "mongodb": "ok" }`. Se um banco estiver fora ou faltar `JWT_SECRET`, a API não sobe e mostra o que conferir.

## Rotas da interface

- `/login`: entrada pública, valida na API e guarda o token
- `/`: painel com totais, favoritos e atividade recente
- `/jogos`: catálogo com busca, filtro por gênero, ordenação e paginação no MySQL
- `/jogos/novo` e `/jogos/:id/editar`: formulário de cadastro e edição
- `/jogos/:id`: detalhe, favoritar, editar, excluir e histórico do jogo
- `/historico`: histórico com filtro por ação, busca e paginação no MongoDB (`/historico?gameId=13` filtra um jogo)
- `/favoritos`: jogos favoritados neste navegador

Se o token vencer, a próxima chamada recebe `401`, a sessão é limpa e a tela volta para o login com o aviso "Sua sessão expirou".

## API

Rotas públicas: `/health` e `/auth/login`. Todas as outras exigem `Authorization: Bearer <token>` e respondem `401` sem ele.

| Método | Rota | Banco | Sucesso | Erros |
| --- | --- | --- | --- | --- |
| GET | `/health` | os dois | 200 | 503 se um banco estiver fora |
| POST | `/auth/login` | MySQL + MongoDB | 200, `{ token, user }` | 400 corpo inválido, 401 credenciais, 429 excesso de tentativas |
| GET | `/games/paginated` | MySQL | 200, página + metadados | 400 query inválida |
| GET | `/games/by-ids?ids=1,5,9` | MySQL | 200, só esses jogos | 400 lista inválida |
| GET | `/games/:id` | MySQL | 200 | 400 id inválido, 404 inexistente |
| POST | `/games` | MySQL + MongoDB | 201 | 400 corpo inválido, 409 título repetido |
| PUT | `/games/:id` | MySQL + MongoDB | 200 | 400, 404, 409 título de outro jogo |
| DELETE | `/games/:id` | MySQL + MongoDB | 204 | 400 id inválido, 404 inexistente |
| GET | `/activities` | MongoDB | 200, página + metadados | 400 query inválida, 503 MongoDB fora |

Todas as respostas de erro têm o formato `{ "message": "..." }`. Rota inexistente responde `404` com `{ "message": "Rota não encontrada." }`.

### Corpo de `POST /games` e `PUT /games/:id`

Obrigatórios: `title` (2 a 120 caracteres), `short_description` (10 a 500), `genre` e `platform`. `thumbnail` (até 2048) e `game_url` (até 500), quando enviados, precisam ser URL `http` ou `https`. Campos extras são recusados com `400`.

### Querystring de `/games/paginated`

- `page`: inteiro a partir de 1, padrão 1.
- `limit`: inteiro de 1 a 50, padrão 10.
- `search`: texto opcional, até 100 caracteres. Filtra o título.
- `genre`: opcional. Vazio significa todos.
- `sort`: `id` (padrão), `title-asc`, `title-desc` ou `genre`. O valor vem de uma lista fechada; nada digitado entra no `ORDER BY`.

### Querystring de `/activities`

- `page` e `limit`: mesmas regras da listagem de jogos.
- `action`: opcional, uma de `game.created`, `game.updated`, `game.deleted`, `auth.login`, `auth.login_failed`.
- `gameId`: opcional, inteiro a partir de 1. Mostra os eventos de um jogo, inclusive de jogo já excluído.
- `search`: opcional, até 100 caracteres. Filtra pelo título do jogo ou pelo e-mail do login. O texto é escapado antes de virar expressão regular.

Contrato das duas listagens: `{ "data": [], "total": 12, "page": 1, "limit": 10, "totalPages": 2 }`.

### Exemplos com curl (Git Bash ou Linux)

```bash
TOKEN=$(curl -s -X POST http://localhost:3333/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@email.com","password":"123456"}' | node -pe "JSON.parse(require('fs').readFileSync(0)).token")

curl -H "Authorization: Bearer $TOKEN" "http://localhost:3333/games/paginated?page=1&limit=10&search=neon"
curl -H "Authorization: Bearer $TOKEN" "http://localhost:3333/activities?action=game.updated&limit=5"
curl "http://localhost:3333/games/paginated"   # 401: sem token
```

## Validação, segurança e erros

- **Autenticação.** Login confere o hash scrypt no MySQL e devolve um JWT assinado com `JWT_SECRET`, válido por 8 horas. Todas as rotas de dados exigem o token; assinatura inválida ou token vencido dão `401` com a mesma mensagem.
- **Força bruta.** `/auth/login` aceita 10 tentativas por minuto por IP; depois responde `429`.
- **Entrada validada antes do service.** JSON Schema do Fastify em corpo, parâmetros de rota e querystring (tipos, tamanhos, formato de e-mail, URL, enumerações, lista de ids). Campos não previstos são recusados.
- **Regras repetidas no service.** Texto só com espaços passa no tamanho do schema, mas é recusado depois do `trim`.
- **SQL sempre parametrizado.** Todo valor do usuário vai por `?` no `mysql2`, inclusive a lista do `IN (?)`. O único trecho montado no código é o nome do database, que vem do `.env` e só aceita letras, números e `_`. Os testes de integração tentam `' OR 1=1; DROP TABLE games; --` e conferem que nada acontece.
- **MongoDB sem operadores vindos do usuário.** O filtro é montado como objeto e a busca é escapada antes de virar regex; `$where` é tratado como texto.
- **Senhas.** Hash scrypt com sal aleatório. A API nunca devolve `password_hash`, e a mensagem de login é a mesma para e-mail inexistente e senha errada.
- **Erros sem detalhe interno.** `500` responde só "Erro interno ao processar a requisição."; stack e mensagem do driver ficam no log da API. Há teste que garante isso.
- **CORS.** Só origens `localhost`/`127.0.0.1` são aceitas.
- **Códigos HTTP.** `400` entrada inválida, `401` sem login, `404` recurso ou rota inexistente, `409` título já usado, `429` excesso de tentativas, `503` MongoDB indisponível.
- **Interface.** Todas as telas mostram carregando, erro com "Tentar de novo" e lista vazia. O formulário mostra a mensagem da API (por exemplo, o `409`).

**Limites conhecidos:**

- O token fica no `localStorage`. É o padrão mais simples para uma SPA, mas um script malicioso injetado na página conseguiria lê-lo. Em produção, o caminho seria cookie `HttpOnly` com proteção CSRF.
- Não há perfis de permissão: qualquer usuário logado pode editar e excluir.
- Histórico e catálogo não compartilham transação (explicado acima).

## Paginação, filtros e eficiência

- **No banco, não no React.** Catálogo (`LIMIT/OFFSET`) e histórico (`skip/limit`) pedem só a página atual. A Home pede só o total e os favoritos; nenhuma tela baixa o catálogo inteiro.
- **Total com o mesmo filtro.** `COUNT(*)` e `countDocuments` usam o mesmo filtro da página, e as duas consultas rodam em paralelo.
- **Resposta enxuta.** A capa desenhada no React tirou cerca de 600 bytes de cada jogo da resposta: a página de 10 jogos foi de 8,6 KB para 2,3 KB.
- **Índices.** `idx_games_genre` atende o filtro por gênero (o `EXPLAIN` mostra `type: ref` nesse índice). `uq_games_title` garante título único. No MongoDB, os índices compostos começam pelos campos filtrados e terminam em `createdAt`, que é a ordenação usada.
- **Busca por texto.** `LIKE '%neon%'` não usa índice, porque o `%` inicial impede. Para o tamanho do catálogo é irrelevante; com dezenas de milhares de jogos, o caminho seria um índice `FULLTEXT`.
- **Menos requisições.** A busca espera 300 ms depois da última tecla, e trocar filtro volta para a página 1.

## Testes e qualidade

| Comando | O que roda | Precisa de banco? |
| --- | --- | --- |
| `npm test` | 85 testes: regras de negócio, todas as rotas (status, mensagens, token, CORS, 500 sem vazamento), hash de senha, token no frontend | Não |
| `npm run test:coverage` | O mesmo, com relatório de cobertura em `coverage/` | Não |
| `npm run test:integration` | 13 testes dos repositórios contra MySQL e MongoDB reais, em bancos `casa_dos_games_test` separados | Sim |
| `npm run evidencias` | 21 chamadas na API rodando, gerando relatório em `docs/evidencias/` | Sim (API ligada) |
| `npm run check` | lint + tipos + formatação + testes + build | Não |

Os testes HTTP montam a aplicação real (`buildApp`) e trocam só os repositórios por simulações, então validam rotas, schemas, autenticação e tratamento de erro exatamente como rodam em produção. A cobertura do `npm test` não inclui `repositories/` e `database/` de propósito: essas camadas só fazem sentido contra banco real e são cobertas pelos testes de integração.

O **CI** está pronto em `docs/ci/ci.yml`. Para ativar no GitHub, crie a pasta `.github/workflows/` na raiz e mova o arquivo para lá (`.github/workflows/ci.yml`). A partir daí ele roda a cada push: um job com lint, tipos, formatação, testes e build; outro que sobe MySQL 8.4 e MongoDB 7 em containers, roda os testes de integração, o `db:setup`, a API e o script de evidências, e anexa o relatório ao resultado.

Formatação: Prettier (`npm run format`). Lint: ESLint com regras de TypeScript e React Hooks.

## Evidências

O roteiro para a entrega está em [`docs/EVIDENCIAS.md`](docs/EVIDENCIAS.md): relatório automático da API, prints da interface e dos bancos e a medição na aba Network.

## Comandos

| Comando | Atalho no Windows | O que faz |
| --- | --- | --- |
| `npm install` + `npm run setup:env` | `1-instalar.bat` | Instala dependências, cria o `.env` e gera o `JWT_SECRET` |
| `npm run db:setup` | `2-preparar-bancos.bat` | Cria/atualiza estruturas nos dois bancos e insere dados de teste |
| `npm run server` + `npm run dev` | `3-iniciar.bat` | Sobe a API (`:3333`) e o React (`:5173`) e abre o navegador |
| `npm run evidencias` | `4-gerar-evidencias.bat` | Gera o relatório de evidências contra a API ligada |
| `npm test` + `npm run test:integration` | `5-rodar-testes.bat` | Testes sem banco e testes com os bancos reais |
| `npm run check` | | lint, tipos, formatação, testes e build |
| `npm run format` | | Formata o código com Prettier |
| `npm run build` | | Build de produção do frontend |
| `npm run measure` | | Medição de filtro em memória da entrega anterior |

## O que foi preservado da entrega anterior

- CRUD completo de jogos, agora com `409`, autor e histórico.
- Filtro por gênero, ordenação e paginação no SQL.
- Favoritos no navegador (agora só os ids; os dados vêm da API).
- O botão "Medir filtro" e `npm run measure`, que comparam o custo de filtrar uma amostra em memória. A busca do catálogo não depende disso: ela vai ao MySQL.
