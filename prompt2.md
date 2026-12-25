# Prompt 2 — Autenticação (Q8 Arena)

Vamos criar a autenticação do sistema **Q8 Arena**. O sistema deve permitir que o responsável pela arena (dono, gerente ou recepção) crie uma conta e faça login. Use o Neon Auth que já está configurado no projeto `"q8-arena"`.

## Tela de Login

- Campo de email
- Campo de senha
- Botão "Entrar"
- Link "Não tem conta? Cadastre-se"

## Tela de Cadastro

- Campo de nome da arena / nome completo
- Campo de email
- Campo de senha
- Campo de confirmar senha
- Botão "Criar conta"
- Link "Já tem conta? Faça login"

## Regras importantes

- Configurar as URLs públicas do Neon Auth e Neon Data API via variáveis de ambiente no `.env` (`VITE_NEON_AUTH_URL` e `VITE_NEON_DATA_API_URL`), documentando em `.env.example` e mantendo `.env` no `.gitignore` (nunca hardcodar URLs ou chaves no código)
- Após o cadastro, salvar o nome, email e o `owner_id` (UUID do Neon Auth) na tabela `arenas` do Neon; também garantir esse registro via `upsert` no login/restauração de sessão para evitar erros de chave estrangeira
- Após o login bem-sucedido, redirecionar para o dashboard
- Se o login falhar, exibir mensagem de erro clara e amigável
- A senha deve ter no mínimo 9 caracteres
- Manter a sessão ativa para que o usuário não precise fazer login toda vez que abrir o sistema
- Disponibilizar botão/ação de sair (logout) para encerrar a sessão
- Se já estiver logado e tentar acessar a tela de login, redirecionar direto para o dashboard
- Criar o arquivo `vercel.json` na raiz do projeto com rewrite de SPA (`"source": "/(.*)"` → `"destination": "/index.html"`) para evitar erro 404 ao atualizar ou acessar rotas internas diretamente na Vercel
- Tratar erros de origem não autorizada (`INVALID_ORIGIN` / status `403`) com mensagem clara orientando a cadastrar o domínio de produção nos **Trusted Domains** do Neon Auth

## Stack

- React + Vite
- TypeScript
- Tailwind CSS
- Shadcn/UI
- Neon Auth

## Design

- Visual limpo, moderno e profissional
- Cores predominantes que remetam a esportes de raquete e praia (ex.: verde quadra/esmeralda, areia e grafite/branco)
- Logotipo com o texto **"Q8 Arena"** no topo de ambas as telas
