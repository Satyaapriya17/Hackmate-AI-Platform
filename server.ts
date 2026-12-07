import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/generate-ideas', async (req, res) => {
    const {
      projectName,
      problemStatement,
      projectDescription,
      hackathonTheme,
      targetAudience,
      preferredTech,
      availableSkills,
      timeAvailable,
      complexityPreference,
    } = req.body ?? {};

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        available: false,
        error:
          'Live AI idea generation is unavailable because GEMINI_API_KEY is not configured on the server. Add concepts manually below to continue.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const prompt = `Generate 3 distinct, hackathon-ready project concepts for project "${String(projectName || 'HACKMATE')}".
Context entered by team:
- Problem Statement: ${String(problemStatement || 'Not specified')}
- Project Description: ${String(projectDescription || 'Not specified')}
- Hackathon Theme: ${String(hackathonTheme || 'Open Innovation')}
- Target Audience: ${String(targetAudience || 'General end users')}
- Preferred Technology: ${String(preferredTech || 'Flexible')}
- Available Team Skills: ${String(availableSkills || 'Full-stack')}
- Time Available: ${String(timeAvailable || '36 Hours')}
- Preferred Complexity: ${String(complexityPreference || 'Moderate')}

Return 3 genuinely different ideas (varying scope/angle) matching this team's constraints.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              concepts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    tagline: { type: Type.STRING },
                    problemStatement: { type: Type.STRING },
                    proposedSolution: { type: Type.STRING },
                    targetUsers: { type: Type.STRING },
                    keyFeatures: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    innovation: { type: Type.STRING },
                    techStack: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    implementationApproach: { type: Type.STRING },
                    feasibility: {
                      type: Type.STRING,
                      enum: ['High', 'Medium', 'Exploratory'],
                    },
                    complexity: {
                      type: Type.STRING,
                      enum: ['Focused', 'Moderate', 'Ambitious'],
                    },
                    potentialImpact: { type: Type.STRING },
                  },
                  required: [
                    'title',
                    'tagline',
                    'problemStatement',
                    'proposedSolution',
                    'targetUsers',
                    'keyFeatures',
                    'innovation',
                    'techStack',
                    'implementationApproach',
                    'feasibility',
                    'complexity',
                    'potentialImpact',
                  ],
                },
              },
            },
            required: ['concepts'],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}') as { concepts?: unknown[] };
      const concepts = Array.isArray(parsed.concepts) ? parsed.concepts : [];
      if (concepts.length === 0) {
        res.status(502).json({
          available: false,
          error: 'Gemini returned an empty concepts list. Try refining your prompt or add a concept manually.',
        });
        return;
      }
      res.status(200).json({ available: true, source: 'gemini', concepts });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Upstream Gemini request failed';
      res.status(502).json({
        available: false,
        error: `Gemini AI service could not complete the request (${message}). Add a concept manually instead.`,
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HACKMATE server listening on http://localhost:${PORT}`);
  });
}

startServer();
