import type { Config } from "@netlify/functions"

// Lists the owner's ElevenLabs voices (his own "7" voices, Bill Adams, saved library voices…). Env: ELEVENLABS_API_KEY.
export default async () => {
  const key = Netlify.env.get("ELEVENLABS_API_KEY")
  if (!key) return Response.json({ error: "ELEVENLABS_API_KEY lama dhigin Netlify (Environment variables)." }, { status: 500 })
  const r = await fetch("https://api.elevenlabs.io/v2/voices?page_size=100", { headers: { "xi-api-key": key } })
  if (!r.ok) return Response.json({ error: "ElevenLabs: " + (await r.text()).slice(0, 200) }, { status: 502 })
  const j: any = await r.json()
  const voices = (j.voices || []).map((v: any) => ({ id: v.voice_id, name: v.name, cat: v.category || "", gender: v.labels?.gender || "" }))
  return Response.json({ voices }, { headers: { "cache-control": "no-store" } })
}

export const config: Config = { path: "/api/voices", method: "GET" }
