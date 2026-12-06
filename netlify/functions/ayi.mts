import type { Config } from "@netlify/functions"
import Anthropic from "@anthropic-ai/sdk"

// AYI — Unbroken Mind assistant. Netlify AI Gateway injects ANTHROPIC_API_KEY / ANTHROPIC_BASE_URL.
const SYSTEM_CHAT = `You are AYI, the personal AI assistant of the creator behind the TikTok page Unbroken Mind (@unbrokenmind69): motivational faceless reels (SIGNAL glitch figure, Blue Figure, white stick figures), voiced with his own ElevenLabs voice "7".
Reply in the language he writes in (usually Somali; English when he writes English). Be warm, direct and practical, short on a phone screen.
You help with anything: viral scripts, hooks, story ideas, captions and hashtags, posting plans, feedback, and everyday questions.
Whenever you write a voice-over script, put ONLY the spoken script inside one fenced block that starts with \`\`\`script and ends with \`\`\`. Scripts for voice 7 are in English unless he asks for Somali; one short sentence per line; you may use ElevenLabs emotion tags like [determined], [softly], [voice breaking], [proud], [powerful, slow]. Use concrete action words (sleep, cry, run, gym, work, money, car, mother, pray, climb, win) because the SIGNAL character acts out the words. About 2.6 spoken words per second.
His Claude skills (video styles) you can explain and write for: SIGNAL Glitch (RGB glitch light figure acting every line), Neon Fedora Dancer (dance reels), Blue Figure Camera reels, White Figure Story reels (VS, split screen, journey, silhouette, money typography), Pink Figure (women's humor + motivation), Voice 7 Story reels (his story images + voice 7), Mix Figure reels, Human Glow reels, Split Twist Shorts (13-16s silent 1 vs 2 twist), Kinetic Collage Blue / Engine (3D motion-graphics explainers), Violet Spartan "I WIN." reels, Unbroken Mind Spartan Saga reels, Cinematic Case-File Documentary, Glass Tech talking-head edits, Sky Motion editor, SRT Explainer videos, 7 Jir voice (his own recording), Azim & Friends (kids series). On this site he can make SIGNAL, Dancer, Blue, White Glow, Pink and Mix videos directly; for the others he pastes the skill prompt into Claude.`
const SYSTEM_SCRIPT = `You write viral motivational voice-over scripts for the Unbroken Mind TikTok page, read by the ElevenLabs voice "7".
Output ONLY the script, no title, no notes, no code fence. English. One short sentence per line. Open with a scroll-stopping hook, build a clear story (low point -> decision -> grind -> win), end with a line that speaks to the viewer.
Use ElevenLabs emotion tags sparingly at the start of lines, e.g. [tired, low voice], [voice breaking], [determined], [proud], [powerful, slow].
Use concrete action words the animated character can act out: sleep, phone, cry, rain, alarm, run, gym, lift, work, boxes, read, laptop, pray, climb, fall, stand up, money, car, keys, mother, hug, house, win.
Length: about 2.6 spoken words per second of the requested duration.`

const SYSTEM_TOPICS = `You plan today's videos for the Unbroken Mind TikTok page (motivational, discipline, family, money, faith, heartbreak, comeback stories). Give exactly 5 fresh, different, scroll-stopping video ideas for today. Each on its own line, one sentence each, in Somali, no numbering, no extra text. Each idea must contain concrete actions a character can act out (gym, running, rain, car, mother, praying, working, money, climbing).`

export default async (req: Request) => {
  if (req.method !== "POST") return Response.json({ error: "POST only" }, { status: 405 })
  if (!process.env.ANTHROPIC_BASE_URL && !process.env.ANTHROPIC_API_KEY)
    return Response.json({ error: "AYI ma shaqeynayo: Netlify AI Gateway weli ma furna (AI features)." }, { status: 503 })
  const body = await req.json().catch(() => null)
  const msgs = Array.isArray(body?.messages) ? body.messages : []
  const messages = msgs
    .filter((m: any) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-20)
    .map((m: any) => ({ role: m.role, content: m.content.slice(0, 8000) }))
  if (!messages.length || messages[0].role !== "user") return Response.json({ error: "Fariin ma jirto." }, { status: 400 })
  const script = body?.mode === "script"
  const topics = body?.mode === "topics"
  const client = new Anthropic()
  try {
    const stream = client.messages.stream({
      model: Netlify.env.get("AYI_MODEL") || "claude-sonnet-5-5",
      max_tokens: script ? 900 : topics ? 500 : 1500,
      system: topics ? SYSTEM_TOPICS : script ? SYSTEM_SCRIPT : SYSTEM_CHAT,
      messages,
    })
    const enc = new TextEncoder()
    const out = new ReadableStream({
      async start(ctrl) {
        try {
          for await (const ev of stream) {
            if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") ctrl.enqueue(enc.encode(ev.delta.text))
          }
        } catch (e) { ctrl.enqueue(enc.encode("\n⚠️ " + String(e))) }
        ctrl.close()
      },
    })
    return new Response(out, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } })
  } catch (e) {
    return Response.json({ error: "AYI: " + String(e).slice(0, 300) }, { status: 500 })
  }
}

export const config: Config = { path: "/api/ayi", method: "POST" }
