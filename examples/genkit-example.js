/**
 * Google GenKit Integration Example
 * Server-side AI processing with Google's official SDK
 */

// GenKit approach - Server side only
import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/googleai';

// Initialize GenKit with Google AI
const ai = genkit({
  plugins: [googleAI()],
  model: 'googleai/gemini-1.5-flash',
});

// Define AI flow
const extractCVFlow = ai.defineFlow(
  {
    name: 'extractCV',
    inputSchema: z.string(),
    outputSchema: z.object({
      candidates: z.object({}),
      candidate_profiles: z.object({})
    })
  },
  async (cvText) => {
    const prompt = `Extract structured CV data from: ${cvText}`;
    
    const response = await ai.generate({
      model: 'googleai/gemini-1.5-flash',
      prompt: prompt,
      config: {
        temperature: 0.1,
        maxOutputTokens: 2048
      }
    });
    
    return JSON.parse(response.text());
  }
);

// Express server using GenKit
import express from 'express';
const app = express();

app.post('/api/extract-cv', async (req, res) => {
  try {
    const { text } = req.body;
    const result = await extractCVFlow(text);
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default app;