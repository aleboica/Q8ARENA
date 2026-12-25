# Prompt 1 — Base do projeto + Neon completo (Q8 Arena)

Você vai criar o banco de dados para o **Q8 Arena**, o sistema de gestão para arenas de esportes de raquete e praia (beach tennis, tênis, padel e pickleball). O Q8 Arena é o primeiro projeto da família Q8 (construído antes do Q8 Prof, que será um projeto separado conectado posteriormente).

Você tem acesso ao Neon via MCP e o projeto já foi criado com o nome de `"q8-arena"`. Então pode e deve criar toda a estrutura diretamente via MCP, sem necessidade de copiar SQL manualmente.

Crie as seguintes tabelas com todos os campos abaixo:

## Tabela `arenas`

- `id` (uuid, primary key, gerado automaticamente)
- `owner_id` (uuid, not null — UUID do usuário dono no Neon Auth)
- `nome` (text, not null)
- `email` (text, not null, unique)
- `telefone` (text)
- `whatsapp` (text)
- `cnpj` (text)
- `endereco` (text)
- `created_at` (timestamp, gerado automaticamente)

## Tabela `quadras`

- `id` (uuid, primary key, gerado automaticamente)
- `arena_id` (uuid, foreign key → `arenas.id`)
- `nome` (text, not null — ex: "Quadra 1", "Quadra Coberta A")
- `modalidades` (text array — ex: `["beach_tennis", "tenis", "padel", "pickleball"]`)
- `coberta` (boolean, default false)
- `valor_hora` (numeric)
- `ativa` (boolean, default true)
- `created_at` (timestamp, gerado automaticamente)

## Tabela `professores`

- `id` (uuid, primary key, gerado automaticamente)
- `arena_id` (uuid, foreign key → `arenas.id`)
- `q8_prof_id` (uuid, nullable — reservado para conexão futura com o Q8 Prof)
- `nome` (text, not null)
- `telefone` (text)
- `whatsapp` (text)
- `email` (text)
- `modalidades` (text array)
- `tipo_repasse` (text — ex: `"percentual"`, `"valor_fixo_aula"`, `"valor_por_aluno"`)
- `valor_repasse` (numeric)
- `ativo` (boolean, default true)
- `created_at` (timestamp, gerado automaticamente)

## Tabela `alunos`

- `id` (uuid, primary key, gerado automaticamente)
- `arena_id` (uuid, foreign key → `arenas.id`)
- `nome` (text, not null)
- `data_nascimento` (date)
- `sexo` (text)
- `telefone` (text)
- `whatsapp` (text)
- `email` (text)
- `modalidades` (text array)
- `niveis` (jsonb — ex: `{"beach_tennis": "iniciante", "padel": "intermediario"}`)
- `origem_principal` (text — `"mensalista"`, `"totalpass"`, `"wellhub"`, `"avulso"`)
- `plano_nome` (text)
- `creditos_disponiveis` (integer, default 0)
- `restricoes_fisicas` (text)
- `contato_emergencia` (text)
- `observacoes` (text)
- `ativo` (boolean, default true)
- `created_at` (timestamp, gerado automaticamente)

## Tabela `turmas`

- `id` (uuid, primary key, gerado automaticamente)
- `arena_id` (uuid, foreign key → `arenas.id`)
- `quadra_id` (uuid, foreign key → `quadras.id`)
- `professor_id` (uuid, foreign key → `professores.id`)
- `nome` (text, not null — ex: "Beach Tennis Intermediário - Ter/Qui 19h")
- `modalidade` (text, not null)
- `nivel` (text, not null — `"iniciante"`, `"intermediario"`, `"avancado"`)
- `dia_semana` (integer, not null — 0 a 6)
- `horario_inicio` (text, not null)
- `horario_fim` (text, not null)
- `vagas_total` (integer, not null)
- `vagas_mensalista` (integer, default 0)
- `vagas_totalpass` (integer, default 0)
- `vagas_wellhub` (integer, default 0)
- `vagas_avulso` (integer, default 0)
- `ativa` (boolean, default true)
- `created_at` (timestamp, gerado automaticamente)

## Tabela `agendamentos_quadra`

- `id` (uuid, primary key, gerado automaticamente)
- `arena_id` (uuid, foreign key → `arenas.id`)
- `quadra_id` (uuid, foreign key → `quadras.id`)
- `tipo` (text, not null — `"turma"`, `"locacao"`, `"aula_particular"`, `"day_use"`, `"torneio"`, `"manutencao"`, `"bloqueio_chuva"`)
- `turma_id` (uuid, nullable, foreign key → `turmas.id`)
- `professor_id` (uuid, nullable, foreign key → `professores.id`)
- `aluno_id` (uuid, nullable, foreign key → `alunos.id`)
- `data` (date, not null)
- `horario_inicio` (text, not null)
- `horario_fim` (text, not null)
- `status` (text, not null — `"confirmado"`, `"cancelado"`, `"bloqueado"`)
- `observacoes` (text)
- `created_at` (timestamp, gerado automaticamente)

## Tabela `reservas_turma`

- `id` (uuid, primary key, gerado automaticamente)
- `arena_id` (uuid, foreign key → `arenas.id`)
- `turma_id` (uuid, foreign key → `turmas.id`)
- `aluno_id` (uuid, foreign key → `alunos.id`)
- `data` (date, not null)
- `origem` (text, not null — `"mensalista"`, `"totalpass"`, `"wellhub"`, `"avulso"`)
- `status` (text, not null — `"confirmada"`, `"cancelada"`, `"presente"`, `"falta"`)
- `checkin_at` (timestamp)
- `created_at` (timestamp, gerado automaticamente)

## Tabela `pagamentos`

- `id` (uuid, primary key, gerado automaticamente)
- `arena_id` (uuid, foreign key → `arenas.id`)
- `aluno_id` (uuid, nullable, foreign key → `alunos.id`)
- `tipo` (text, not null — `"mensalidade"`, `"pacote"`, `"locacao"`, `"day_use"`, `"torneio"`, `"aula_particular"`)
- `descricao` (text, not null)
- `valor` (numeric, not null)
- `status` (text, not null — `"pendente"`, `"pago"`, `"atrasado"`, `"cancelado"`)
- `forma_pagamento` (text — `"pix"`, `"cartao"`, `"dinheiro"`)
- `data_vencimento` (date)
- `data_pagamento` (date)
- `created_at` (timestamp, gerado automaticamente)

## Tabela `torneios`

- `id` (uuid, primary key, gerado automaticamente)
- `arena_id` (uuid, foreign key → `arenas.id`)
- `nome` (text, not null)
- `modalidade` (text, not null)
- `data_inicio` (date, not null)
- `data_fim` (date)
- `status` (text, not null — `"inscricoes_abertas"`, `"em_andamento"`, `"finalizado"`)
- `categorias` (jsonb)
- `created_at` (timestamp, gerado automaticamente)

Após criar todas as tabelas e relacionamentos, ative o **Row Level Security (RLS)** em todas as tabelas para garantir que cada arena acesse apenas os seus próprios dados (`auth.uid()`). Configure as policies necessárias para isso. Neon Auth está habilitado no banco.

Por fim, confirme que tudo foi criado corretamente listando as tabelas e seus campos.
