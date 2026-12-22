import { checkUser, ready, isAdmin } from "./_store.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST." });
  if (!ready()) return res.status(503).json({ error: "The scoreboard database isn’t connected yet." });
  const { name, pin, adminPin } = req.body || {};
  const u = await checkUser(name, pin);
  if (u.error) return res.status(401).json(u);
  res.json({ name: u.name, key: u.key, created: !!u.created, admin: adminPin ? isAdmin(adminPin) : false });
}
