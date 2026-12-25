Você é um desenvolvedor full-stack sênior especializado em React, Neon, Vercel Serverless Functions e integração de LLMs. Sua tarefa é implementar a funcionalidade de **geração automatizada de planos de treino / aula semanal via IA** dentro do sistema **"Q8 Arena"**.

# STACK

- React (Vite) + TypeScript + Tailwind CSS
- Neon (PostgreSQL via `@neon/neon-js`)
- Vercel Serverless Function (`api/gerar-plano-treino.ts`)
- Google Gen AI SDK (`@google/genai`) -> Modelo: `gemini-2.5-flash` (ou superior da família Flash)

# OBJETIVO

Permitir que a arena/professor clique em um botão no perfil do aluno (ou na tela da turma) para acionar uma inteligência artificial que lê os dados esportivos (modalidades como beach tennis, tênis, padel ou pickleball, nível, objetivos e restrições físicas) e gera um **plano de treino semanal estruturado em JSON**. O resultado deve ser exibido em uma interface interativa por abas e totalmente editável antes de ser salvo no Neon.

# SERVERLESS FUNCTION: `/api/gerar-plano-treino`

Crie a função server-side em `api/gerar-plano-treino.ts` garantindo segurança absoluta, compatibilidade com a Vercel e tratamento de erros.

### Responsabilidades Técnicas:

1. **Segurança:** A `GEMINI_API_KEY` deve ser consumida estritamente via variável de ambiente no backend (`process.env.GEMINI_API_KEY`). Nunca utilize prefixo `VITE_` nem exponha chaves no frontend.
   - Adicione `GEMINI_API_KEY=""` no `.env.example` (sem valor real) e lembre o usuário de configurá-la no `.env` local e nas variáveis de ambiente da Vercel.
2. **Roteamento na Vercel e Desenvolvimento Local:**
   - Atualize o `vercel.json` para que o rewrite da SPA **não** intercepte rotas `/api/*`:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "rewrites": [
    {
      "source": "/((?!api/).*)",
      "destination": "/index.html"
    }
  ]
}
```

   - **Atenção ao ambiente local (`npm run dev`):** O Vite puro não executa funções da pasta `api/`. Configure um middleware de desenvolvimento no `vite.config.ts` (ou oriente o uso de `vercel dev`) para que `POST /api/gerar-plano-treino` funcione também localmente durante o `npm run dev`.
3. **Uso do SDK:** Utilize o SDK oficial `@google/genai` (`GoogleGenAI`) com o modelo `gemini-2.5-flash`.
4. **Structured Outputs (Crucial):** Configure a chamada com `responseMimeType: "application/json"` e `responseSchema` para garantir que o Gemini retorne um JSON válido sem blocos markdown ou texto extra.
5. **Prompt Interno da IA:** O prompt enviado ao Gemini deve seguir a estrutura abaixo:

````
Você é um treinador especialista em esportes de raquete e praia (Beach Tennis, Tênis, Padel e Pickleball).
Gere um plano de treino semanal completo (focado nos dias de treino, de Segunda-feira a Domingo) com base nos dados do aluno fornecidos abaixo.

Dados do Aluno (Modalidades, Nível, Restrições Físicas e Observações):
{dados_do_aluno}

# Regras Críticas de Execução:
- Você deve responder APENAS e estritamente o objeto JSON solicitado.
- Não inclua blocos de código markdown (como ```json ... ```), explicações, introduções ou textos complementares.
- O array "plano_semanal" DEVE conter os dias da semana: "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado" e "Domingo".
- Adapte os exercícios rigorosamente ao nível do aluno (iniciante, intermediário ou avançado) e às restrições físicas informadas.
- Inclua aquecimento, fundamentos técnicos, tática/jogo e condicionamento/recuperação.

O formato do JSON retornado deve seguir exatamente esta estrutura:
{
  "plano_semanal": [
    {
      "dia": "Segunda-feira",
      "blocos": {
        "aquecimento": ["Exercício 1", "Exercício 2"],
        "tecnica": ["Drill 1", "Drill 2", "Drill 3"],
        "tatica_jogo": ["Situação 1", "Situação 2"],
        "observacoes": "Dica de foco do dia"
      }
    }
  ]
}
````

# FLUXO DO FRONTEND & INTEGRAÇÃO

Integre com os componentes do perfil do aluno (`src/pages/AlunoDetalhesPage.tsx` e `src/components/aluno/PlanosTreinoSection.tsx`):

1. **Props e Contexto:** Atualize `PlanosTreinoSection` para receber os dados do `aluno` e um callback `onPlanoSaved` para recarregar a lista após salvar.
2. **Ação:** Botão em destaque **"Gerar Plano de Treino com IA"**. Ao clicar:
   - Dispara um loading visual com mensagens dinâmicas (ex.: `"Analisando nível e modalidade..."`, `"IA montando plano de treino..."`).
   - Desabilita o botão durante a requisição para evitar cliques duplos.
3. **Retorno da API:** O JSON recebido alimenta o estado do editor React.
4. **Interface de Edição:** Exibir o plano gerado em formato de abas (Tabs) para os 7 dias da semana (`Segunda-feira` a `Domingo`), permitindo edição inline dos exercícios antes de salvar.
5. **Persistência:** Ao salvar, persistir no Neon e chamar `onPlanoSaved()` para atualizar o histórico.

# TRATAMENTO DE ERROS E RESILIÊNCIA

- Utilize o padrão visual de `Alert` (`@/components/ui/alert`) do projeto para feedback amigável de erro/sucesso.
- Se a API falhar ou estourar o tempo limite, exiba uma mensagem clara oferecendo **Tentar novamente** ou **Criar Plano Manual**.
- Adicione validação com `try/catch` ao fazer `JSON.parse()` e ao validar a estrutura retornada pela IA.

# NÃO FAZER

- Não faça chamadas diretas para a API do Gemini a partir do código do lado do cliente (frontend).
- Não exponha `GEMINI_API_KEY` com prefixo `VITE_`.
- Não deixe o rewrite `/(.*)` do `vercel.json` sobrescrevendo `/api/*`.
- Não hardcodeie labels de interface em inglês se a exibição final para o usuário é em português.

---

# ENTREGÁVEIS DESEJADOS

1. Serverless Function `api/gerar-plano-treino.ts` configurada para o Gemini (`@google/genai`) + suporte local no `vite.config.ts` e ajuste no `vercel.json` + `.env.example`.
2. `PlanosTreinoSection.tsx` e `AlunoDetalhesPage.tsx` atualizados com geração por IA, fallback manual, abas por dia da semana, edição inline e persistência no Neon.
3. Validação final com `npm run lint` e `npm run build` sem erros.
