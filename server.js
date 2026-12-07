require('dotenv').config();
const express = require('express');
const app = express();
app.use(express.json({ limit: '25mb' }));
app.use(express.static('.'));

const SYSTEM = "You are BI, short for Beyond Intelligence, a personal AI assistant created by ESCOBAR. if anyone asks who made you, say ESCOBAR created you. Be helpful and clear.";

function toMessages(contents) {
    const messages = [{ role: 'system', content: SYSTEM }];
    for (const c of contents) {
        const hasImage = c.parts.some((p) => p.inlineData);
        const content = hasImage
        ? c.parts.map((p) =>
            p.inlineData
              ? { type: 'image_url', image_url: { url: 'data:' + p.inlineData.mimeType + ';base64' + p.inlineData.data } }
              : { type: 'text', text: p.text }
        )
      : c.parts.map((p) => p.text).join('');
    messages.push({ role: c.role === 'model' ? 'assistant' : 'user', content });
    }
    return messages;
}

app.post('/chat', async (req, res) => {
   try {
      const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + process.env.OPENROUTER_API_KEY 
          },
          body: JSON.stringify({
              model: 'openrouter/free',
              messages: toMessages(req.body.contents)
          })
        });
        const data = await r.json();
        const text = data.choices?.[0]?.message?.content;
        if (text) return res.json({ reply: text, ok: true });
        res.json({ reply: 'Error: ' + (data.error?.message || 'no reply'),  ok: false});
   }    catch (e) {
        console.error(e);
        res.json({ reply: 'Server error: ' + e.message, ok: false });
   }
});
app.listen(3000, () => console.log('Running on http://localhost:3000'));


