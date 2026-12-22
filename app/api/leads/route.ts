import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { isEmail } from "../../component/message/is-email";
import { site } from "../../content";

type Lead = { name: string; email: string; message: string };

const MAX_BODY = 20_000;

/** Reads a lead out of a request body, or returns what is wrong with it. */
function parse(body: unknown): Lead | string {
  const { name, email, message } = (body ?? {}) as Record<string, unknown>;
  if (typeof email !== "string" || !isEmail(email)) return "A valid email is required.";
  if (typeof name !== "string" || !name.trim() || name.length > 100) return "A name of up to 100 characters is required.";
  if (typeof message !== "string" || !message.trim() || message.length > 4000) {
    return "A message of up to 4000 characters is required.";
  }
  return { name: name.trim().replace(/\s+/g, " "), email, message: message.trim() };
}

/** Adds the lead to data/leads.jsonl, one JSON object per line. Needs a host with a disk that lasts. */
async function save(lead: Lead) {
  const folder = path.join(process.cwd(), "data");
  await mkdir(folder, { recursive: true });
  await appendFile(path.join(folder, "leads.jsonl"), `${JSON.stringify({ at: new Date().toISOString(), ...lead })}\n`);
}

/** Emails the lead to site.email through Resend. RESEND_FROM is the sender, on a domain verified there. */
async function notify({ name, email, message }: Lead, key: string) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.RESEND_FROM ?? "Portfolio <onboarding@resend.dev>",
      to: site.email,
      reply_to: email,
      subject: `New lead: ${name}`,
      text: `${message}\n\n${name}\n${email}`,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Resend answered ${response.status}: ${await response.text()}`);
}

export async function POST(request: Request) {
  const text = await request.text();
  if (text.length > MAX_BODY) return Response.json({ error: "That is too long." }, { status: 413 });

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: "The body must be JSON." }, { status: 400 });
  }

  // Only bots fill the chat's hidden field. Let them think it worked.
  if ((body as { website?: unknown } | null)?.website) return Response.json({ ok: true }, { status: 201 });

  const lead = parse(body);
  if (typeof lead === "string") return Response.json({ error: lead }, { status: 400 });

  const key = process.env.RESEND_API_KEY;
  const results = await Promise.allSettled([save(lead), ...(key ? [notify(lead, key)] : [])]);
  for (const result of results) if (result.status === "rejected") console.error("Lead:", result.reason);

  // One copy is enough to reply from. With none, the visitor has to know.
  if (results.every((result) => result.status === "rejected")) {
    return Response.json({ error: "The lead could not be saved." }, { status: 500 });
  }
  return Response.json({ ok: true }, { status: 201 });
}
