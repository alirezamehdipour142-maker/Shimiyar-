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

    // مسیر ۱: Groq مستقیم
    try {
      const r1 = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': auth,
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36',
          'Accept': 'application/json',
          'Origin': 'https://console.groq.com',
          'Referer': 'https://console.groq.com/',
        },
        body,
      });
      if (r1.status !== 403 && r1.status !== 401) {
        const t = await r1.text();
        return new Response(t, { status: r1.status, headers: { ...cors, 'Content-Type': 'application/json' } });
      }
    } catch (e) {}

    // مسیر ۲: Groq از طریق پروکسی عمومی رایگان (corsproxy)
    try {
      const r2 = await fetch('https://corsproxy.io/?url=' + encodeURIComponent('https://api.groq.com/openai/v1/chat/completions'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': auth,
        },
        body,
      });
      const t = await r2.text();
      return new Response(t, { status: r2.status, headers: { ...cors, 'Content-Type': 'application/json' } });
    } catch (e) {}

    return new Response(JSON.stringify({ error: { message: 'همه مسیرها بسته بودن' } }), {
      status: 500,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  }
}
