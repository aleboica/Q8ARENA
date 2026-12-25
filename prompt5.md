# Prompt 5 — Perfil do Aluno, Reservas e Financeiro (Q8 Arena)

Agora vamos criar a página de perfil do aluno no **Q8 Arena**. Essa tela é acessada ao clicar em um aluno na listagem ou nos cards do dashboard.

## Layout geral

A página deve ser organizada em 3 seções: **Dados do Aluno**, **Reservas & Presença** e **Financeiro & Planejamento**.

## Seção 1 — Dados do Aluno

- Exibir todos os dados cadastrados do aluno organizados nas mesmas 3 abas do cadastro: **Pessoal**, **Esportivo & Plano** e **Saúde & Observações**
- Os campos devem ser editáveis diretamente na página
- Botão **"Salvar alterações"** para confirmar as edições
- Exibir mensagem de sucesso ao salvar

---

## Seção 2 — Reservas & Presença

- Resumo rápido de frequência (total de presenças, faltas e créditos disponíveis)
- Lista de todas as reservas e check-ins em ordem cronológica decrescente (mais recente primeiro) com: data, turma/quadra, modalidade, origem (`Mensalista`, `TotalPass`, `Wellhub`, `Avulso`) e status (`Confirmada`, `Presente`, `Falta`, `Cancelada`)
- Se não houver reservas ainda, exibir a mensagem `"Nenhuma reserva registrada ainda"`
- Botão **"Nova Reserva / Check-in"** que abre um modal com o seguinte formulário:
  - Tipo (Turma ou Locação de Quadra)
  - Turma / Quadra (seleção)
  - Data (seletor de data, preenchida automaticamente com hoje, editável)
  - Origem (`Mensalista`, `TotalPass`, `Wellhub`, `Avulso`)
  - Status (`Confirmada`, `Presente`, `Falta`)
  - Botão **"Salvar reserva"**
- Ao salvar, fechar o modal e atualizar a lista e os contadores automaticamente

## Seção 3 — Financeiro & Planejamento

- Histórico de pagamentos e cobranças do aluno (mensalidades, pacotes, locações, day use, torneios) com status (`Pago`, `Pendente`, `Atrasado`) e forma de pagamento (`Pix`, `Cartão`, `Dinheiro`)
- Botão **"Gerar Plano de Treino com IA"** bem visível (será implementado no próximo prompt — por enquanto deixar o botão visível como placeholder)
- Se não houver pagamentos registrados, exibir a mensagem `"Nenhum lançamento financeiro registrado ainda"`

## Regras importantes

- Todos os dados devem ser carregados do Neon em tempo real
- Todas as alterações devem ser salvas no Neon respeitando o `arena_id`
- Garantir que não haja choque de horário na mesma quadra ao registrar reservas

## Design

- Seguir o mesmo padrão visual do sistema
- Menu lateral fixo mantido
