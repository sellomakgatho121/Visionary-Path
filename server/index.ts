import express from 'express';
import path from 'path';
import fs from 'fs';
import bodyParser from 'body-parser';
import { GoogleGenerativeAI } from '@google/generative-ai';
import OpenAI from 'openai';

const app = express();
app.use(bodyParser.json());
const PORT = process.env.PORT || 4000;

// Cards
app.get('/api/cards', async (_req, res) => {
  try {
    const filePath = path.join(process.cwd(), 'data', 'cards.json');
    const data = await fs.promises.readFile(filePath, 'utf-8');
    res.json(JSON.parse(data));
  } catch (e: any) {
    res.status(500).json({ error: e?.message || 'Error reading cards' });
  }
});

// Spreads
app.get('/api/spreads', async (_req, res) => {
  try {
    const filePath = path.join(process.cwd(), 'data', 'spreads.json');
    const data = await fs.promises.readFile(filePath, 'utf-8');
    res.json(JSON.parse(data));
  } catch (e: any) {
    res.status(500).json({ error: e?.message || 'Error reading spreads' });
  }
});

// Journal (local mode)
app.get('/api/journal', async (_req, res) => {
  try {
    const filePath = path.join(process.cwd(), 'data', 'journal.json');
    const data = await fs.promises.readFile(filePath, 'utf-8').catch(() => '[]');
    const json = JSON.parse(data);
    res.json(Array.isArray(json) ? json : []);
  } catch (e: any) {
    res.status(200).json([]);
  }
});

app.post('/api/journal', async (req, res) => {
  try {
    const filePath = path.join(process.cwd(), 'data', 'journal.json');
    const raw = await fs.promises.readFile(filePath, 'utf-8').catch(() => '[]');
    let list = [] as any[];
    try { list = JSON.parse(raw); } catch { list = []; }
    const shareId = `share_${Date.now()}_${Math.random().toString(36).slice(2,8)}`;
    const entry = {
      id: Math.floor(Math.random()*1_000_000_000),
      date: new Date().toISOString(),
      spreadName: req.body?.spreadName,
      notes: req.body?.notes || '',
      cards: req.body?.cards || [],
      aiInsight: req.body?.aiInsight || null,
      isPublic: !!req.body?.isPublic,
      shareId,
    };
    await fs.promises.writeFile(filePath, JSON.stringify([entry, ...list], null, 2), 'utf-8');
    res.status(201).json(entry);
  } catch (e: any) {
    res.status(500).json({ error: 'Failed to write journal locally' });
  }
});

// Interpret (OpenAI or Gemini)
app.post('/api/interpret', async (req, res) => {
  const provider = process.env.AI_PROVIDER || 'gemini';
  const { spreadName, cards, question, notes } = req.body || {};
  const systemPrompt = `You are an empathetic, insightful spiritual guide. Given a spread of cards with upright and challenger meanings, synthesize a coherent, actionable interpretation.\n- Structure your response as: Overview, Card-by-card insights, Integration & Next steps.\n- Be grounded and psychologically safe; avoid absolutist language.\n- Keep to 150-250 words.`;
  const content = [
    `Spread: ${spreadName}\nQuestion: ${question || 'N/A'}`,
    `Notes: ${notes || 'None'}`,
    `Cards:\n${(cards||[]).map((c:any,i:number)=>`${i+1}. ${c.title} — ${c.keywords}\nUpright: ${c.upright}\nChallenger: ${c.challenger}`).join('\n\n')}`
  ].join('\n\n');

  try {
    if (provider === 'openai') {
      if (!process.env.OPENAI_API_KEY) return res.status(500).json({ error: 'OPENAI_API_KEY not set' });
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
      const out = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content },
        ],
        temperature: 0.7,
        max_tokens: 300,
      });
      const text = out.choices?.[0]?.message?.content?.trim();
      return res.json({ insight: text });
    } else {
      if (!process.env.GEMINI_API_KEY) return res.status(500).json({ error: 'GEMINI_API_KEY not set' });
      const genAI: any = new (GoogleGenerativeAI as any)(process.env.GEMINI_API_KEY as string);
      const modelId = process.env.GEMINI_MODEL || 'gemini-2.5-pro';
      try {
        const resp: any = await genAI.responses.generate({
          model: modelId,
          input: [systemPrompt, content].join('\n\n'),
          temperature: 0.7,
          maxOutputTokens: 300,
        });
        const text = (resp && (resp.output_text || resp.candidates?.[0]?.content?.parts?.map((p:any)=>p.text).join('')))?.trim();
        return res.json({ insight: text });
      } catch {
        const model = genAI.getGenerativeModel({ model: modelId });
        const result = await model.generateContent([systemPrompt, content].join('\n\n'));
        const response = await result.response;
        const text = response.text();
        return res.json({ insight: text });
      }
    }
  } catch (e: any) {
    return res.status(500).json({ error: e?.message || 'AI error' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`API server running on http://0.0.0.0:${PORT}`);
});
