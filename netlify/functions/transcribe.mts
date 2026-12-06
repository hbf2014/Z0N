import type { Config } from "@netlify/functions"

// Owner-only speech-to-text: forwards the uploaded voice to ElevenLabs Scribe and returns word timings.
// Env vars (Netlify > Site configuration > Environment variables, scope: Functions):
//   ELEVENLABS_API_KEY  – the owner's ElevenLabs key
//   OWNER_PASS          – the password typed in SIGNAL Studio
export default async (req: Request) => {
  if (req.method !== "POST") return Response.json({ error: "POST only" }, { status: 405 })
  // The site itself is private (Netlify team login). OWNER_PASS is an optional second lock.
  const pass = Netlify.env.get("OWNER_PASS")
  if (pass && req.headers.get("x-owner-pass") !== pass) return Response.json({ error: "Password-ka waa khalad." }, { status: 401 })
  const key = Netlify.env.get("ELEVENLABS_API_KEY")
  if (!key) return Response.json({ error: "ELEVENLABS_API_KEY lama dhigin Netlify." }, { status: 500 })

  const audio = await req.arrayBuffer()
  if (!audio.byteLength) return Response.json({ error: "Cod lama helin." }, { status: 400 })
  const type = req.headers.get("content-type") || "audio/mpeg"
  const fd = new FormData()
  fd.append("model_id", "scribe_v1")
  fd.append("timestamps_granularity", "word")
  fd.append("tag_audio_events", "false")
  fd.append("file", new Blob([audio], { type }), "voice." + (type.includes("wav") ? "wav" : type.includes("mp4") || type.includes("m4a") ? "m4a" : "mp3"))

  const r = await fetch("https://api.elevenlabs.io/v1/speech-to-text", { method: "POST", headers: { "xi-api-key": key }, body: fd })
  const body = await r.text()
  if (!r.ok) return Response.json({ error: "ElevenLabs: " + body.slice(0, 300) }, { status: r.status })
  return new Response(body, { headers: { "content-type": "application/json" } })
}

export const config: Config = { path: "/api/transcribe", method: "POST" }
