# Prompt Adaptado 1 — Estrutura Completa, Banco Neon (`ab8 arena`) e Navegação Sem Login (Q8 Arena)

Você vai construir a **Etapa 2 do Q8 Arena**: a estrutura completa e navegável do sistema de gestão para arenas de esportes de raquete e praia (beach tennis, tênis, padel e pickleball), **sem login, sem senha e sem autenticação nesta etapa**.

> **Escopo importante:** Este projeto é **exclusivamente o Q8 Arena**. O Q8 Prof será outro projeto separado, construído depois. Portanto, **NÃO** crie área do professor freelancer nem área separada de aluno. Professor aparece apenas como cadastro, escala, chamada e repasse dentro da arena. Aluno aparece como cadastro, reserva, crédito e pagamento dentro da arena.

---

## 1. Banco de Dados (Neon)

- **Projeto no Neon:** `ab8 arena`
- **Branch de desenvolvimento:** `dev` (já criada)
- **Variáveis de ambiente:** Verificar o arquivo `.env.local`. Se as variáveis de conexão ainda estiverem vazias, **pare e avise o usuário**, sem inventar string de conexão.
- Com as variáveis preenchidas:
  1. Crie/execute a **migration** na branch `dev` com as tabelas essenciais do Q8 Arena:
     - `arenas` (dados da arena, modalidades, regras de cancelamento, taxa de aula particular na quadra, horários de funcionamento)
     - `quadras` (nome, modalidades, cobertura, iluminação, valor/hora, status)
     - `professores` (nome, telefone, whatsapp, email, modalidades, tipo e valor de repasse, ativo)
     - `planos_pacotes` (planos mensais, pacotes de aulas, day use, valores em R$)
     - `alunos` (nome, contato, nível por modalidade, plano/origem, créditos, presença, status de pagamento)
     - `turmas` (modalidade, nível, professor, quadra, horário, vagas totais e vagas separadas por origem: `mensalista`, `totalpass` [TP], `wellhub` [GP], `avulso`, além de lista de espera)
     - `agendamentos_quadra` (grade do dia/semana: turma, locação, day use, aula particular usando a quadra, torneio, manutenção, bloqueio por chuva)
     - `reservas_turma` (reservas, check-in, faltas, origem)
     - `financeiro` (entradas, saídas, contas a receber, inadimplência, repasses, fechamento do mês)
     - `torneios` (nome, modalidade, categorias, duplas, chave, placar, status)
     - `integracoes` (conectores isolados/simulados para **TP / TotalPass** e **GP / Wellhub**, status "Aguardando homologação", turmas liberadas, vagas por origem e saúde da sincronização)
  2. Rode o **seed** na branch `dev` com dados realistas de uma arena de beach tennis e esportes de raquete (valores em `R$`, horários no formato brasileiro).
  3. **Prove a conexão** executando uma consulta real na branch `dev` antes de montar as telas com dados.

---

## 2. Rotas e Abas (Menu Lateral no Desktop + Menu Adaptado no Celular)

Todas as abas devem estar abertas e navegáveis, cada uma com sua própria página, título, dados reais do seed do Neon e estado vazio bonito quando não houver registros. **Nada de página em branco ou botão morto.**

| Aba | Rota | Conteúdo Principal |
| :--- | :--- | :--- |
| **Início** | `/` | Resumo do dia, aulas de hoje, ocupação das quadras, alunos ativos, receita do mês, check-ins pendentes e avisos. |
| **Agenda** | `/agenda` | Grade do dia e da semana por quadra, diferenciando por cor: turmas, locações, day use, particulares usando a quadra, torneio, manutenção e bloqueio por chuva. |
| **Quadras** | `/quadras` | Lista de quadras com modalidade, cobertura, iluminação e status. |
| **Turmas** | `/turmas` | Turmas por modalidade e nível, professor, quadra, horário, vagas totais e separadas por origem (`Mensalista`, `TP`, `GP`, `Avulso`), com lista de espera. |
| **Alunos** | `/alunos` | Lista de alunos da arena com nível por modalidade, plano, créditos, presença e status de pagamento. |
| **Professores** | `/professores` | Professores ligados à arena, turmas de cada um, chamada e repasse do mês (visão da arena). |
| **Planos e Pacotes** | `/planos` | Planos mensais, pacotes de aulas, day use e valores em `R$`. |
| **Financeiro** | `/financeiro` | Entradas, saídas, contas a receber, inadimplência, repasses e fechamento do mês. |
| **Torneios** | `/torneios` | Torneios da arena, inscrições, categorias, duplas, chave e placar (estrutura inicial). |
| **Integrações** | `/integracoes` | Cartões do **TP (TotalPass)** e **GP (Wellhub)** com status *Aguardando homologação*, turmas liberadas, vagas por origem e saúde da sincronização (conectores isolados e simulados). |
| **Configurações** | `/configuracoes` | Dados da arena, modalidades, níveis, regras de cancelamento, taxa de aula particular usando a quadra e horários de funcionamento. |

---

## 3. Identidade Visual e Responsividade

- **Paleta Q8 Arena:** Fundo escuro elegante, detalhes dourados e texto claro (visual sofisticado, sem cara de sistema genérico de academia).
- **Componentes reutilizáveis:** Menu lateral, cabeçalho, cartões, tabelas, etiquetas de status, botões e estados vazios no mesmo padrão visual.
- **Responsividade:** Confortável no computador da recepção e utilizável no celular, com botões grandes e texto legível.
- **Idioma e formatos:** Interface 100% em português, valores em `R$` e horários no formato brasileiro (`HH:mm`).

---

## 4. Regras Obrigatórias

- **Sem login, sem senha, sem autenticação** e sem esconder nenhuma aba.
- **Não** publicar na Vercel e **não** registrar domínio nesta etapa (tudo local).
- **Não** colocar segredos no código nem no GitHub; chaves apenas no `.env.local`.
