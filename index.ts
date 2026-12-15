// Deploy: supabase functions deploy ai-assistant && supabase secrets set ANTHROPIC_API_KEY=... (optional AI_MODEL)
const P: Record<string, string> = {
  explain: 'Explain this topic clearly for a university student with an example.', summarize: 'Summarize these lecture notes into key points.',
  mcq: 'Create 5 multiple-choice questions with answers and short explanations.', flashcards: 'Create 8 flashcards as Q/A pairs.',
  plan: 'Create a realistic day-by-day study plan.', ask: 'Answer the student question helpfully.' }
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const { mode, prompt, context } = await req.json()
  const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': Deno.env.get('ANTHROPIC_API_KEY')!, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: Deno.env.get('AI_MODEL') || 'claude-sonnet-4-5', max_tokens: 1500, system: `You are Uni On's study assistant. ${P[mode] || P.ask} Student context: ${context || ''}`, messages: [{ role: 'user', content: String(prompt).slice(0, 12000) }] }) })
  const j = await r.json()
  return new Response(JSON.stringify({ text: j.content?.[0]?.text ?? j.error?.message ?? 'No response' }), { headers: { ...cors, 'content-type': 'application/json' } })
})
