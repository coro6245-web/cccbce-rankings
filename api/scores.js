import { checkUser, ready, hget, hset, hgetall, slug, cleanName, isAdmin } from "./_store.js";

const STOPS = ["st", "kin", "elf", "cc", "red", "bm", "bal"];
const CATS = ["vibes", "drinks", "people"];
const parse = (v) => (typeof v === "string" ? JSON.parse(v) : v);

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!ready()) return res.status(503).json({ error: "The scoreboard database isn’t connected yet." });

  if (req.method === "GET") {
    const all = await hgetall("cccbce:scores");
    const out = Object.entries(all).map(([key, v]) => { const d = parse(v) || {}; return { key, name: d.name, guest: !!d.guest, stops: d.stops || {} }; });
    return res.json({ scores: out });
  }

  if (req.method === "POST") {
    const { name, pin, stop, cat, value, forName, adminPin } = req.body || {};
    if (!STOPS.includes(stop) || !CATS.includes(cat) || ![1, 2, 3, 4, 5].includes(value)) return res.status(400).json({ error: "Bad rating." });
    const u = await checkUser(name, pin);
    if (u.error) return res.status(401).json(u);

    let key = u.key, who = u.name, guest = false;
    if (forName && cleanName(forName)) {
      if (!isAdmin(adminPin)) return res.status(403).json({ error: "Only the host can rate for someone else." });
      who = cleanName(forName); key = slug(who); guest = true;
      if (!key) return res.status(400).json({ error: "Enter their name." });
    }
    const cur = parse(await hget("cccbce:scores", key)) || { name: who, stops: {} };
    cur.name = cur.name || who;
    if (guest && !cur.name) cur.guest = true;
    cur.stops = cur.stops || {};
    cur.stops[stop] = { ...(cur.stops[stop] || {}), [cat]: value };
    cur.at = Date.now();
    await hset("cccbce:scores", key, JSON.stringify(cur));
    return res.json({ ok: true, key, name: cur.name });
  }
  res.status(405).json({ error: "Use GET or POST." });
}
