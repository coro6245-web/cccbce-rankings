// Storage: Upstash Redis on Vercel, or an in-memory map for local testing (MOCK=1).
import { Redis } from "@upstash/redis";
import crypto from "node:crypto";

const mem = new Map();
let redis = null;
if (!process.env.MOCK) {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (url && token) redis = new Redis({ url, token });
}

export const ready = () => !!redis || !!process.env.MOCK;

export async function hget(key, field) {
  if (redis) return redis.hget(key, field);
  return mem.get(key)?.get(field) ?? null;
}
export async function hset(key, field, value) {
  if (redis) return redis.hset(key, { [field]: value });
  if (!mem.has(key)) mem.set(key, new Map());
  mem.get(key).set(field, value);
}
export async function hgetall(key) {
  if (redis) return (await redis.hgetall(key)) || {};
  return Object.fromEntries(mem.get(key) || []);
}

export const slug = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
export const cleanName = (s) => String(s || "").replace(/\s+/g, " ").trim().slice(0, 24);
export const hashPin = (pin, salt) => crypto.createHash("sha256").update(salt + ":" + pin).digest("hex");

// Returns the user record if name + PIN match. A new name is registered with that PIN.
export async function checkUser(name, pin) {
  const n = cleanName(name), k = slug(n);
  if (!k || !/^\d{4}$/.test(String(pin || ""))) return { error: "Enter your name and a 4-digit PIN." };
  const raw = await hget("cccbce:users", k);
  const u = typeof raw === "string" ? JSON.parse(raw) : raw;
  if (!u) {
    const salt = crypto.randomBytes(8).toString("hex");
    const rec = { name: n, salt, hash: hashPin(pin, salt) };
    await hset("cccbce:users", k, JSON.stringify(rec));
    return { key: k, name: n, created: true };
  }
  if (u.hash !== hashPin(pin, u.salt)) return { error: "That PIN doesn’t match this name. Pick a different name if it isn’t you." };
  return { key: k, name: u.name };
}

export const isAdmin = (p) => !!process.env.ADMIN_PIN && String(p || "") === String(process.env.ADMIN_PIN);
