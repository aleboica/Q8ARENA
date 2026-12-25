import { GoogleGenAI, Type } from '@google/genai';

interface VercelRequest {
  method?: string;
  body?: unknown;
}

interface VercelResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    plano_semanal: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          dia: { type: Type.STRING },
          blocos: {
            type: Type.OBJECT,
            properties: {
              aquecimento: { type: Type.ARRAY, items: { type: Type.STRING } },
              tecnica: { type: Type.ARRAY, items: { type: Type.STRING } },
              tatica_jogo: { type: Type.ARRAY, items: { type: Type.STRING } },
              observacoes: { type: Type.STRING },
            },
            required: ['aquecimento', 'tecnica', 'tatica_jogo', 'observacoes'],
          },
        },
        required: ['dia', 'blocos'],
      },
    },
  },
  required: ['plano_semanal'],
};

export async function gerarPlanoTreinoComGemini(dadosAluno: unknown) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY não configurada no servidor.');
  }

  const ai = new GoogleGenAI({ apiKey });
  const prompt = `Você é um treinador especialista em esportes de raquete e praia (Beach Tennis, Tênis, Padel e Pickleball).
Gere um plano alimentar? NÃO! Gere um plano de treino semanal completo (de Segunda-feira a Domingo) com base nos dados do aluno fornecidos abaixo.

Dados do Aluno (Modalidades, Nível, Restrições Físicas e Observações):
${JSON.stringify(dadosAluno, null, 2)}

# Regras Críticas de Execução:
- Responda APENAS e estritamente o objeto JSON solicitado.
- O array "plano_semanal" DEVE conter os 7 dias da semana: "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado" e "Domingo".
- Adapte os exercícios rigorosamente ao nível do aluno (iniciante, intermediário ou avançado) e às restrições físicas informadas.
- Inclua aquecimento, fundamentos técnicos, tática/jogo e observações do dia.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema,
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error('Resposta vazia da IA.');
  }
  return JSON.parse(text);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const result = await gerarPlanoTreinoComGemini(body?.aluno ?? body);
    return res.status(200).json(result);
  } catch (err) {
    console.error('Erro em /api/gerar-plano-treino:', err);
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Erro ao gerar plano de treino.',
    });
  }
}
