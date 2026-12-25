# Prompt 3 — Dashboard principal (Q8 Arena)

Agora vamos criar o dashboard principal do **Q8 Arena**. Essa é a primeira tela que o dono, gerente ou recepção vê após fazer login, permitindo enxergar a operação do dia inteiro numa tela só.

## Layout

- Menu lateral fixo com as opções:
  - Dashboard
  - Grade de Quadras
  - Turmas
  - Alunos
  - Professores
  - Financeiro
  - Torneios
- Área principal com os cards de informação e resumo operacional do dia

## Cards de informação

O dashboard deve exibir 4 cards principais:

### Card 1 — Ocupação de Quadras Hoje
- Exibe o total de horários ocupados vs. horários livres no dia atual (considerando turmas, locações, aulas particulares, day use, torneios, manutenção e bloqueios por chuva)

### Card 2 — Reservas e Check-ins da Semana
- Exibe o número de reservas registradas na semana atual, com breakdown por origem (Mensalistas, TotalPass, Wellhub e Avulsos)

### Card 3 — Receita e Inadimplência
- Exibe o total recebido no mês e o total de contas a receber / em atraso

### Card 4 — Alertas e Pendências do Dia
- Exibe uma lista com pendências importantes (ex.: alunos com pagamento em atraso, turmas próximas do horário sem check-in completo ou bloqueios por chuva)
- Cada item da lista deve ser clicável e redirecionar para o perfil do aluno ou para a grade de quadras

## Regras importantes

- Todos os dados devem ser carregados do Neon em tempo real
- Exibir apenas dados da arena logada (`arena_id`)
- Se não houver pendências no Card 4, exibir a mensagem `"Nenhuma pendência no momento"`

## Design

- Seguir o mesmo padrão visual da tela de autenticação
- Cards com visual limpo, moderno e profissional
- Menu lateral fixo com logo **"Q8 Arena"** no topo
