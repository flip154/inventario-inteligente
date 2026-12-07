module.exports = function handler(_request, response) {
  const url = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || '';
  response.setHeader('Cache-Control', 'no-store');
  if (!/^https:\/\//i.test(url) || !key) {
    response.status(500).json({ error: 'Configure SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY nas variáveis de ambiente da Vercel.' });
    return;
  }
  response.status(200).json({ url, anonKey: key });
};
