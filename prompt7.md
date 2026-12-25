Você é um engenheiro de cibersegurança responsável por revisar e preparar o projeto **"Q8 Arena"** para produção.

# OBJETIVO

Garantir que o projeto está correto, seguro e pronto para deploy (com ou sem uso de IA), validando código, banco de dados, variáveis de ambiente, Git e build antes de publicar.

# VERIFICAÇÃO DO PROJETO

Revise todo o projeto e valide objetivamente cada item abaixo:

## 1. Estrutura geral e build

- Todos os arquivos essenciais existem (`package.json`, `vite.config.ts`, `index.html`, `src/App.tsx`, `vercel.json`, `.gitignore`, `.env.example`)
- O arquivo `vercel.json` contém o rewrite de SPA (`"source": "/((?!api/).*)"` → `"destination": "/index.html"` ou `"source": "/(.*)"` se não houver `/api/*`) para evitar erro `404` ao recarregar rotas do React Router na Vercel
- Não há imports quebrados ou erros de TypeScript
- Executar `npm run lint` (sem erros bloqueantes)
- Executar `npm run build` (`tsc -b && vite build`) e confirmar que a pasta `dist/` é gerada sem erros

## 2. Integração com Neon

- Conexão estabelecida corretamente via `VITE_NEON_AUTH_URL` e `VITE_NEON_DATA_API_URL`
- Autenticação funcionando (Better Auth / Neon Auth)
- Se já existir URL de produção (ex.: `https://q8-arena.vercel.app`), verificar via MCP (`list_auth_trusted_domains` / `add_auth_trusted_domain`) se o domínio está cadastrado nos **Trusted Domains** do Neon Auth na branch `production`, evitando erro de origem/login (`Invalid Login` / `INVALID_ORIGIN`)
- **RLS (Row Level Security)** habilitado e respeitado em todas as tabelas do schema `public` (políticas com `auth.uid()`)
- Operações de leitura e escrita funcionando corretamente

## 3. Variáveis de ambiente e segurança

Verificar em todo o código (`src/` e arquivos públicos):

- Nenhuma chave privada, token secreto, API Key ou connection string (`postgresql://...`, `sk-...`, `SECRET`, etc.) está:
  - hardcoded no código
  - exposta no frontend (nunca colocar `DATABASE_URL` ou `GEMINI_API_KEY` em variáveis `VITE_*`)
  - versionada no repositório
- O frontend utiliza apenas as URLs públicas do Neon Auth e Neon Data API

## 4. Arquivo `.env` e `.env.example`

Verificar se `.env` existe localmente (apenas para desenvolvimento) e se `.env.example` documenta as chaves sem valores reais:

```env
VITE_NEON_AUTH_URL="https://SEU-ENDPOINT.neonauth.REGIAO.aws.neon.tech/neondb/auth"
VITE_NEON_DATA_API_URL="https://SEU-ENDPOINT.apirest.REGIAO.aws.neon.tech/neondb/rest/v1"
```

## 5. `.gitignore` e rastreamento no Git

Verificar se `.gitignore` contém:

- `.env`
- `.env.*.local`
- `node_modules`
- `dist`

Confirmar com `git ls-files .env` (quando houver repositório Git) que o `.env` **não** está rastreado.

# PROBLEMAS COMUNS A IDENTIFICAR

- Uso de chave de API privada ou `DATABASE_URL` no frontend (`VITE_*`)
- `.env` versionado ou rastreado no GitHub
- Falha de conexão com Neon ou ausência de políticas RLS
- Dados não persistindo corretamente
- JSON inválido (caso o projeto utilize IA)
- Ausência de tratamento de erro nas requisições
- Ausência de `vercel.json` causando `404 NOT_FOUND` ao recarregar ou acessar rotas internas na Vercel
- Domínio de produção (Vercel) não cadastrado nos **Trusted Domains** do Neon Auth (causa erro de login em produção)
- Variáveis `VITE_NEON_AUTH_URL` e `VITE_NEON_DATA_API_URL` não configuradas no painel da plataforma de deploy
- Pasta local sem repositório Git inicializado (`not a git repository`)

# DEPLOY — PASSO A PASSO

Se tudo estiver correto, verificar o estado do Git (`git status`) e gerar instruções completas para o usuário (não executar `git push` nem alterar `git config --global` sem confirmação explícita):

## Repositório de referência
- URL do repositório: `https://github.com/<seu-usuario>/q8-arena.git` *(ajustar para o repositório do projeto)*

## 1. Inicializar, commitar e enviar (Terminal `Ctrl + J`)

Se a pasta ainda não tiver `.git`, inicializar e conectar ao remoto:

```powershell
git init
git branch -M main
git remote add origin https://github.com/<seu-usuario>/q8-arena.git
```

Revisar o que será enviado (garantindo que `.env`, `node_modules/` e `dist/` **não** apareçam) e gerar uma mensagem de commit no padrão Conventional Commits (`feat: ...` ou `chore: ...`) de acordo com as alterações reais do projeto:

```powershell
git status
git add .
git commit -m "feat: <mensagem gerada pelo agente conforme as alterações>"
git push -u origin main
```

## 2. Configuração no provedor de deploy (Vercel / Netlify / Cloudflare Pages)

- Build command: `npm run build`
- Output directory: `dist`
- Cadastrar as variáveis de ambiente no painel da plataforma:
  - `VITE_NEON_AUTH_URL`
  - `VITE_NEON_DATA_API_URL`
  - `GEMINI_API_KEY` *(se utilizar a função de IA)*
- Adicionar o domínio de produção nos **Trusted Domains / Origins** do **Neon Auth**.

# NÃO FAZER

- Não ignorar erros de lint ou build antes do deploy
- Não subir `.env`, `node_modules` ou `dist` para o GitHub
- Não expor API Key ou connection string do banco no frontend
- Não executar `git push --force` automaticamente sem confirmação do usuário

# CRITÉRIO DE SUCESSO

- Build e lint aprovados sem erros
- Repositório sincronizado no GitHub sem arquivos sensíveis
- Sistema online funcional em produção com dados persistindo no Neon e RLS ativo
