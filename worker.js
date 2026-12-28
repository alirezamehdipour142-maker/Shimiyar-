export default {
  async fetch(request) {
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': '*',
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });

    try {
      const body = await request.json();
      const apiKey = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
      const messages = body.messages || [];
      const systemMsg = messages.find(m => m.role === 'system');
      const chatHistory = messages.filter(m => m.role !== 'system');

      const contents = chatHistory.map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: typeof m.content === 'string' ? m.content : (Array.isArray(m.content) ? m.content.map(p => p.text || '').join(' ') : '') }]
      }));

      const geminiBody = {
        contents,
        ...(systemMsg ? { systemInstruction: { parts: [{ text: systemMsg.content }] } } : {}),
        generationConfig: { temperature: body.temperature ?? 0.6, maxOutputTokens: 8192 }
      };

      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(geminiBody)
        }
      );
      const data = await r.json();
      const text = data.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || JSON.stringify(data);

      const openaiFormat = {
        choices: [{ message: { role: 'assistant', content: text }, finish_reason: 'stop' }]
      };
      return new Response(JSON.stringify(openaiFormat), {
        status: 200,
        headers: { ...cors, 'Content-Type': 'application/json' }
      });
    } catch (e) {
      return new Response(JSON.stringify({ error: { message: e.message } }), {
        status: 500,
        headers: { ...cors, 'Content-Type': 'application/json' }
      });
    }
  }
}
