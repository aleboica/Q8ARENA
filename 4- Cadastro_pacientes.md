# Prompt 4 — Cadastro e listagem de Alunos (Q8 Arena)

Agora vamos criar a tela de alunos do **Q8 Arena**. Ela é composta por duas partes: a listagem de alunos e o formulário de cadastro.

## Tela de listagem de alunos

- Exibir todos os alunos cadastrados pela arena logada
- Cada aluno exibe: nome, modalidade(s), nível(is), origem/plano (Mensalista, TotalPass, Wellhub ou Avulso) e status
- Campo de busca por nome no topo da listagem + filtro por modalidade e origem
- Botão **"Novo Aluno"** que redireciona para o formulário de cadastro
- Cada aluno da lista deve ser clicável e redirecionar para o perfil do aluno
- Se não houver alunos cadastrados, exibir a mensagem `"Nenhum aluno cadastrado ainda"`

## Formulário de cadastro — página nova

O formulário deve ser organizado em 3 abas: **Pessoal**, **Esportivo & Plano** e **Saúde & Observações**.

### Aba 1 — Pessoal
- Nome completo (texto, obrigatório)
- Data de nascimento (seletor de data — sistema calcula a idade automaticamente)
- Sexo (seleção única: Feminino, Masculino, Outro)
- Telefone (número formatado)
- WhatsApp (número formatado)
- Email (texto, formato email)

### Aba 2 — Esportivo & Plano
- Modalidades praticadas (múltipla escolha: Beach Tennis, Tênis, Padel, Pickleball)
- Nível por modalidade (seleção por modalidade marcada: Iniciante, Intermediário, Avançado)
- Origem principal (seleção única: Mensalista, TotalPass, Wellhub, Avulso)
- Nome do plano / pacote (texto ou seleção)
- Créditos iniciais disponíveis (número, opcional)

### Aba 3 — Saúde & Observações
- Restrições físicas ou lesões (texto livre)
- Contato de emergência (nome e telefone)
- Observações gerais (texto livre)

## Regras importantes

- O único campo obrigatório é o nome completo
- Ao salvar, vincular o aluno à arena logada via `arena_id`
- Após salvar, redirecionar para o perfil do aluno recém-cadastrado
- Exibir mensagem de sucesso ao salvar

## Design

- Seguir o mesmo padrão visual do sistema
- Menu lateral fixo mantido na tela de listagem e no formulário
