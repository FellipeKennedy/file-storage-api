# File Storage API

API de armazenamento de arquivos por usuário, feita com Node.js, Express e PostgreSQL. O projeto começou como exercício de backend e hoje cobre cadastro, login com sessão, upload de arquivos e remoção da conta com limpeza dos arquivos associados.

Não é um clone de S3 nem um Google Drive. A proposta é manter o escopo pequeno e entender o caminho completo de uma requisição: autenticação, validação, escrita no disco, registro no banco e encerramento de sessão.

## Stack

- Node.js com ES Modules
- Express 5
- PostgreSQL (driver `pg`)
- JWT para sessão
- `bcryptjs` para hash de senha
- `cookie-parser` para o cookie de autenticação
- `dotenv` para configuração

## Como o projeto está organizado

```
app.js                  inicialização, conexão, limpeza da blacklist e shutdown
database-connection/    pool do PostgreSQL
migrations/             SQL versionado do schema
routes/                 rotas HTTP
handlers/               validação e montagem dos dados
middlewares/            verificação de login e de token
cloud/                  arquivos enviados (ignorado pelo git)
database/               cluster local do PostgreSQL (ignorado pelo git)
```

A ideia foi separar por responsabilidade sem criar camadas demais. As rotas cuidam do HTTP, os handlers preparam e validam os dados, e o acesso ao banco fica direto com `db.query`, usando consultas parametrizadas.

## Requisitos

- Node.js 20 ou superior
- PostgreSQL 14 ou superior
- `npm`

## Configuração

Instale as dependências:

```bash
npm install
```

Crie o `.env` a partir do exemplo:

```bash
cp .env.example .env
```

Variáveis usadas:

| Variável | Descrição |
| --- | --- |
| `PORT` | Porta da API |
| `DB_HOST` | Host do PostgreSQL |
| `DB_PORT` | Porta do PostgreSQL |
| `DB_USER` | Usuário do banco |
| `DB_PASSWORD` | Senha do banco |
| `DB_NAME` | Nome do banco |
| `JWT_STRING` | Segredo usado para assinar os tokens |

Crie o banco antes de subir a aplicação. Exemplo:

```bash
createdb file_storage_api
```

## Migrations

O schema fica em `migrations/` e é aplicado manualmente com `psql`. Não existe runner de migration no projeto, então a ordem dos arquivos importa:

```bash
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" \
  -f migrations/001_blacklist_tokens.sql

psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" \
  -f migrations/002_users_files.sql
```

- `001_blacklist_tokens.sql` cria a tabela usada para revogar tokens.
- `002_users_files.sql` cria `users` e `files` com as constraints e os índices atuais.

Os scripts usam `CREATE TABLE IF NOT EXISTS` e `CREATE INDEX IF NOT EXISTS`, então podem ser executados mais de uma vez sem erro. Em compensação, eles não alteram tabelas que já existem. Se o schema mudar depois, o certo é criar uma nova migration em vez de editar a anterior.

## Rodando

Para desenvolvimento:

```bash
npm run dev:start
```

Esse script usa `nodemon app.js`. A aplicação só começa a escutar depois de validar a conexão com o banco. Se o PostgreSQL não estiver acessível, o processo encerra com erro.

Se você estiver usando o cluster local que fica em `./database`, os scripts auxiliares são:

```bash
npm run db:start
npm run db:status
npm run db:stop
```

Não existe `npm start`. O ponto de entrada é `app.js`, e os scripts do `package.json` já apontam para ele.

## Endpoints

### `POST /users`

Cria um usuário. O username é derivado da parte antes do `@` do email.

```json
{
  "email": "ana@example.com",
  "password": "senha-forte"
}
```

Respostas principais: `201` quando cria, `400` para dados inválidos e `409` quando o email já existe.

### `POST /auth/users`

Faz login e define o cookie `token`.

```json
{
  "email": "ana@example.com",
  "password": "senha-forte"
}
```

O cookie é `httpOnly` e o token expira em 15 minutos. A rota responde `200` em caso de sucesso e `401` para credenciais inválidas.

### `POST /users/logout`

Lê o token do cookie, grava o `jti` na blacklist e apaga o cookie. Se o token já estiver inválido ou expirado, o cookie também é removido, mas a resposta é `401`.

### `DELETE /users`

Rota autenticada. Remove os registros de `files` do usuário, remove o usuário e apaga a pasta `cloud/<username>` de forma recursiva. Retorna `204` quando termina.

### `POST /files`

Rota autenticada. O conteúdo do arquivo vai no corpo da requisição, em formato binário, e o nome é informado no header:

```bash
curl -X POST http://localhost:3000/files \
  -b "token=<jwt>" \
  -H "X-File-Name: contrato.pdf" \
  -H "Content-Type: application/pdf" \
  --data-binary @contrato.pdf
```

O arquivo é salvo em `cloud/<username>/<file_name>` e os metadados vão para a tabela `files`. O nome é sanitizado para evitar path traversal. A rota responde `201` quando o arquivo é gravado e registrado no banco.

### `GET /files`

Rota autenticada. Lista apenas os arquivos do usuário do token, com paginação e ordenação.

```bash
curl "http://localhost:3000/files?limit=10&offset=0&sort=file_name&order=asc" \
  -b "token=<jwt>"
```

Parâmetros de query:

| Parâmetro | Valores | Padrão |
| --- | --- | --- |
| `limit` | inteiro de `1` a `20` | `10` |
| `offset` | inteiro `>= 0` | `0` |
| `sort` | `size`, `type`, `file_name` | `size` |
| `order` | `asc`, `desc` (sem diferenciar maiúsculas) | `desc` |

`type` ordena por `mime_type`. Valores inválidos caem no padrão, e `limit` acima de `20` é ajustado para `20`. A ordenação usa `NULLS LAST` e desempata por `id`, então a paginação é estável. A resposta é:

```json
{
  "files": [
    {
      "id": "866a52a9-3bd7-431c-9bab-4b353efe86b1",
      "user_id": "35b5bfc2-de64-4c41-8dda-ad8f23f4f244",
      "file_name": "contrato.pdf",
      "mime_type": "application/pdf",
      "size": "13407",
      "path": "/cloud/ana/contrato.pdf"
    }
  ]
}
```

### `GET /files/:id`

Rota autenticada. Faz o download do arquivo em streaming, direto do disco. Só o dono pode acessar.

```bash
curl http://localhost:3000/files/866a52a9-3bd7-431c-9bab-4b353efe86b1 \
  -b "token=<jwt>" \
  -o contrato.pdf
```

A resposta vem com `Content-Type` baseado em `files.mime_type` e `Content-Disposition: inline; filename="<file_name>"`. Retorna `200` com o conteúdo, `401` se o arquivo pertence a outro usuário, `404` se o id não existir ou se a linha existir mas o arquivo tiver sumido do disco, e `400` se o id não for um UUID válido.

### `DELETE /files/:id`

Rota autenticada. Remove o arquivo do disco e depois apaga o registro em `files`. Só o dono pode apagar: o `user_id` da linha precisa ser igual ao `id` do usuário do token.

```bash
curl -X DELETE http://localhost:3000/files/866a52a9-3bd7-431c-9bab-4b353efe86b1 \
  -b "token=<jwt>"
```

O caminho vem de `files.path` e é resolvido a partir da raiz do projeto. A rota responde `204` quando termina, `400` se o id não for um UUID válido, `401` se o arquivo pertence a outro usuário e `404` se o id não existir. Se o arquivo já tiver sumido do disco, o `unlink` falha e a resposta é `500`, mas o registro permanece no banco.

## Autenticação

O login gera um JWT com `id`, `email` e `jti`, com validade de 15 minutos. O `jti` é o identificador único daquele token.

No logout, o token é verificado e o par `(jti, expires_at)` é inserido em `blacklist_tokens`. A partir daí, `TokenVerify` consulta essa tabela em toda requisição protegida e recusa tokens já revogados. O `expires_at` vem do próprio `exp`, então a linha pode ser apagada quando o token expirar de qualquer forma.

A limpeza da blacklist roda uma vez na inicialização e depois a cada 30 minutos. O `SIGINT` e o `SIGTERM` param o timer, fecham o servidor e encerram o pool do banco.

## Modelo de dados

`users`:

- `id` UUID, chave primária, gerado na aplicação
- `username` texto, obrigatório e único
- `email` varchar(255), único, pode ser nulo
- `password` texto com hash bcrypt, pode ser nulo

`files`:

- `id` UUID, chave primária, gerado na aplicação
- `user_id` UUID, obrigatório, referência a `users(id)`
- `file_name` texto, obrigatório
- `mime_type` texto, opcional
- `size` bigint, opcional
- `path` texto, obrigatório

`blacklist_tokens`:

- `jti` UUID, chave primária
- `expires_at` timestamptz, obrigatório
- `created_at` timestamptz, padrão `now()`

A foreign key de `files.user_id` não tem `ON DELETE CASCADE`. Por isso a rota de exclusão apaga primeiro os arquivos e só depois o usuário.

## Limitações conhecidas

- Não há limite de tamanho de upload nem validação de tipo de arquivo.
- O cookie usa `sameSite: true` e não define `secure`, o que é aceitável em HTTP local mas precisa de ajuste atrás de HTTPS.
- Não existe refresh token. Quando o token expira, é preciso fazer login de novo.
- O username vem do email. Dois emails com o mesmo trecho antes do `@` colidem na constraint única e retornam erro.
- O caminho salvo em `files.path` é `/cloud/...`, enquanto o arquivo em disco fica em `./cloud/...`. O campo é resolvido a partir da raiz do projeto na exclusão e no download.
- A exclusão remove o arquivo do disco antes de apagar a linha do banco e não usa transação. Se o `DELETE` falhar depois do `unlink`, o registro fica apontando para um arquivo que não existe mais.
- `files.size` é gravado a partir do `Content-Length` do upload e não é recalculado depois. Se o arquivo em disco mudar, o valor listado pode ficar desatualizado.
- Não há testes automatizados nem rate limiting.
- A blacklist cresce enquanto os tokens estão válidos. A limpeza periódica resolve isso, mas depende de a aplicação continuar rodando.

## Próximos passos

Seria natural limitar o tamanho do upload, validar o tipo do arquivo e criar uma migration para o índice em `files.user_id`, que hoje não existe e é usado na listagem e na exclusão de contas. Também vale trocar a aplicação manual das migrations por um runner simples quando o número de arquivos começar a crescer.
