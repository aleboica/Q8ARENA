import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  if (env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY) {
    process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
  }

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'api-gerar-plano-treino-dev',
        configureServer(server) {
          server.middlewares.use('/api/gerar-plano-treino', async (req, res, next) => {
            if (req.method !== 'POST') {
              return next();
            }
            try {
              let raw = '';
              for await (const chunk of req) {
                raw += chunk;
              }
              const body = raw ? JSON.parse(raw) : {};
              const mod = await server.ssrLoadModule('/api/gerar-plano-treino.ts');
              const result = await mod.gerarPlanoTreinoComGemini(body?.aluno ?? body);
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(result));
            } catch (err) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  error: err instanceof Error ? err.message : 'Erro interno no dev server.',
                })
              );
            }
          });
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
  };
});
