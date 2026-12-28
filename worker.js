export default {
  async fetch(request) {
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': '*',
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });

    const body = await request.text();
    const auth = request.headers.get('Authorization') || '';
    const groqUrl = 'https://api.groq.com/openai/v1/chat/completions';

    // تلاش ۱: مستقیم به Groq با هدرهای کامل مرورگری
    try {
      const r1 = await fetch(groqUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': auth,
          'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36',
          'Accept': 'application/json',
          'Accept-Language': 'en-US,en;q=0.9',
          'Origin': 'https://console.groq.com',
          'Referer': 'https://console.groq.com/',
        },
        body,
      });
      const t1 = await r1.text();
      if (r1.status !== 403 && r1.status !== 401) {
        return new Response(t1, { status: r1.status, headers: { ...cors, 'Content-Type': 'application/json' } });
      }
    } catch (e) {}

    // تلاش ۲: از طریق واسطه رایگان AllOrigins (IP غیر از Cloudflare)
    try {
      const r2 = await fetch('https://api.allorigins.win/raw?url=' + encodeURIComponent(groqUrl), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': auth,
        },
        body,
      });
      const t2 = await r2.text();
      return new Response(t2, { status: r2.status, headers: { ...cors, 'Content-Type': 'application/json' } });
    } catch (e) {}

    return new Response(JSON.stringify({ error: { message: 'Groq و AllOrigins هر دو جواب ندادن' } }), {
      status: 500,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  }
}
