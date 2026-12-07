const SYSTEM = "You are BI, short for Beyond Intelligence, a personal AI assistant created by ESCOBAR. If anyone asks who made you, say ESCOBAR created you. Be helpful and clear.";

function toMessages(contents) {
    const messages = [{ role: 'system', content: SYSTEM }];
    for (const c of contents) {
        const hasImage = c.parts.some((p) => p.inlineData); 
        const content = hasImage
           ? c.parts.map((p) =>
               p.inlineData
                 ? { type: 'image_url', image_url: { url: 'data:' + p.inlinedata.mimeType + ';base64,' + p.inlineData.data } }
                 : { type: 'text', text: p.text }
           )
        : c.parts.map((p) => p.text).join('');
      messages.push({ role: c.role === 'model' ? 'assistant' : 'user', content });
    }
    return messages;
}

export default async (req) => {
    try {
      const { contents } = await req.json();
      const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + process.env.OPENROUTER_API_KEY
          },
          body: JSON.stringify({ model: 'openrouter/free', messages: toMessages(contents) })
        });
        const data = await r.json();
        const text = data.choices?.[0]?.message?.content;
        if (text) return Response.json({ reply: text, ok: true});
        return Response.json({ reply: 'Error: ' + (data.error?.message || 'no reply'), ok: false });
    } catch (e)  {
        return Response.json({ reply: 'Server error: ' + e.message, ok: false });
    }
};
                                                                                    
            
export const config = { path: '/chat', method: 'POST' };

