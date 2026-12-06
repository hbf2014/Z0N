import type { Config } from "@netlify/functions"

// Text -> the owner's ElevenLabs voice "7" (MP3). Env: ELEVENLABS_API_KEY (scope: Functions).
const DEFAULT_VOICE = "RRSNelq46lVrKVqMgLql"
export default async (req: Request) => {
  if (req.method !== "POST") return Response.json({ error: "POST only" }, { status: 405 })
  const key = Netlify.env.get("ELEVENLABS_API_KEY")
  if (!key) return Response.json({ error: "ELEVENLABS_API_KEY lama dhigin Netlify (Environment variables)." }, { status: 500 })
  const b = await req.json().catch(() => null)
  const text = String(b?.text || "").trim().slice(0, 5000)
  if (!text) return Response.json({ error: "Qoraal ma jiro." }, { status: 400 })
  const voice = /^[A-Za-z0-9]{10,40}$/.test(b?.voice_id || "") ? b.voice_id : DEFAULT_VOICE
  const models = [String(b?.model_id || "eleven_v3"), "eleven_multilingual_v2"]
  let last = ""
  for (const model_id of models) {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "xi-api-key": key, "content-type": "application/json", accept: "audio/mpeg" },
      body: JSON.stringify({ text, model_id }),
    })
    if (r.ok) return new Response(r.body, { headers: { "content-type": "audio/mpeg", "cache-control": "no-store" } })
    last = (await r.text()).slice(0, 300)
    if (r.status === 401 || r.status === 402) break
  }
  return Response.json({ error: "ElevenLabs: " + last }, { status: 502 })
}

export const config: Config = { path: "/api/tts", method: "POST" }
