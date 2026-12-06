import type { Config } from "@netlify/functions"

// Prompt -> original music from ElevenLabs Music (MP3). Env: ELEVENLABS_API_KEY.
export default async (req: Request) => {
  if (req.method !== "POST") return Response.json({ error: "POST only" }, { status: 405 })
  const key = Netlify.env.get("ELEVENLABS_API_KEY")
  if (!key) return Response.json({ error: "ELEVENLABS_API_KEY lama dhigin Netlify (Environment variables)." }, { status: 500 })
  const b = await req.json().catch(() => null)
  const prompt = String(b?.prompt || "").trim().slice(0, 1000)
  if (!prompt) return Response.json({ error: "Sharax muusigga." }, { status: 400 })
  const seconds = Math.min(120, Math.max(10, Number(b?.seconds) || 30))
  const r = await fetch("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128", {
    method: "POST",
    headers: { "xi-api-key": key, "content-type": "application/json", accept: "audio/mpeg" },
    body: JSON.stringify({ prompt, music_length_ms: seconds * 1000, model_id: "music_v1" }),
  })
  if (!r.ok) return Response.json({ error: "ElevenLabs Music: " + (await r.text()).slice(0, 300) }, { status: 502 })
  return new Response(r.body, { headers: { "content-type": "audio/mpeg", "cache-control": "no-store" } })
}

export const config: Config = { path: "/api/music", method: "POST" }
