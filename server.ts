import express from 'express';
import http from 'http';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json());

  const isProduction = process.env.NODE_ENV === 'production';

  // Initialize Gemini if key is present
  const apiKey = process.env.GEMINI_API_KEY;
  let ai: GoogleGenAI | null = null;
  if (apiKey) {
    ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }

  // API endpoint for AI Guest Reviews & Morning Events
  app.post('/api/ai/review', async (req, res) => {
    try {
      const { guestCount, rating, day } = req.body;
      
      if (!ai) {
        // Fallback reviews if API key is not configured
        return res.json({
          reviews: [
            "Lite högt gräs, men supertrevlig värd och härlig sjöutsikt!",
            "Kaffet i kiosken räddade morgonen. Kommer absolut tillbaka!",
            "Mysig stämning runt eldstaden igår kväll. Fem stjärnor i hjärtat!"
          ],
          morningEvent: {
            title: "Lugn morgon vid sjön",
            description: "Soluppgången speglar sig i vattnet. Gästerna dricker morgonkaffe i tältöppningarna.",
            effect: "Allt frid och fröjd."
          }
        });
      }

      const prompt = `Du är en svensk camping-AI för spelet 'Crazy Camper: Campingchefen' (Dag ${day}). 
Generera 2-3 korta, charmiga, roliga svenska gästomdömen (blandat med lite humor om svenskt sommarliv, mygg, bryggkaffe, servicehus och sjöutsikt) för en camping med ${guestCount} aktiva gäster och campingbetyg ${rating}⭐.
Generera dessutom en rolig morgonhändelse (t.ex. älgbesök, mygginvasion, solskensdag eller plötsligt svenskt sommarregn) med titel, beskrivning och spelpåverkan.
Svara EXAKT som ett JSON-objekt med fältet 'reviews' (array av strängar) och 'morningEvent' (objekt med 'title', 'description', 'effect').`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        }
      });

      const jsonText = response.text || '{}';
      const parsed = JSON.parse(jsonText);
      res.json(parsed);
    } catch (err: any) {
      console.error('AI error:', err);
      res.status(500).json({
        reviews: [
          "Mycket trevlig stämning trots lite gräs på tomten!",
          "Fint läge vid sjön!"
        ],
        morningEvent: {
          title: "Fågelkvitter i tallarna",
          description: "En skön sommarmorgon vaknar campingen till liv med fågelsång.",
          effect: "Normal dag på campingen."
        }
      });
    }
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  const port = process.env.PORT || 3000;
  httpServer.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
  });
}

startServer();
