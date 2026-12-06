import type { Config } from "@netlify/functions"

// Paste a TikTok link -> returns the clip (video with its voice) or just its sound, streamed back to the site.
// Uses the public tikwm.com resolver (no key, free). Owner-only like the other functions (site is private; OWNER_PASS optional).
export default async (req: Request) => {
  const pass = Netlify.env.get("OWNER_PASS")
  if (pass && req.headers.get("x-owner-pass") !== pass) return Response.json({ error: "Password-ka waa khalad." }, { status: 401 })
  const u = new URL(req.url)
  const link = (u.searchParams.get("url") || "").trim()
  const kind = u.searchParams.get("kind") === "audio" ? "audio" : "video"
  if (!/^https?:\/\/([a-z0-9-]+\.)*(tiktok\.com|douyin\.com)\//i.test(link))
    return Response.json({ error: "Link-ga TikTok ku dheji (tiktok.com ama vm.tiktok.com)." }, { status: 400 })

  let info: any
  try {
    const r = await fetch("https://www.tikwm.com/api/?hd=1&url=" + encodeURIComponent(link), { headers: { "user-agent": "Mozilla/5.0" } })
    info = await r.json()
  } catch (e) { return Response.json({ error: "Link-ga lama furi karo hadda. Mar kale isku day." }, { status: 502 }) }
  if (!info || info.code !== 0 || !info.data) return Response.json({ error: "Video-ga lama helin (private ama la tirtiray?). " + (info?.msg || "") }, { status: 404 })

  const abs = (s?: string) => !s ? "" : s.startsWith("http") ? s : "https://www.tikwm.com" + s
  const d = info.data
  const src = kind === "audio" ? abs(d.music || d.music_info?.play) : abs(d.play || d.hdplay || d.wmplay)
  if (!src) return Response.json({ error: kind === "audio" ? "Codka lama helin." : "Video-ga lama helin." }, { status: 404 })

  const m = await fetch(src, { headers: { "user-agent": "Mozilla/5.0", referer: "https://www.tikwm.com/" } })
  if (!m.ok || !m.body) return Response.json({ error: "Soo dejintu way fashilantay (" + m.status + ")." }, { status: 502 })
  return new Response(m.body, {
    headers: {
      "content-type": kind === "audio" ? "audio/mpeg" : "video/mp4",
      "x-title": encodeURIComponent((d.title || "tiktok").slice(0, 120)),
      "x-duration": String(d.duration || ""),
      "cache-control": "no-store",
    },
  })
}

export const config: Config = { path: "/api/grab" }
