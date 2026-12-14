import { getStore } from "@netlify/blobs";

const MEMBERS = {
  "LF-83KX29": "Membre 1",
  "LF-7QPM46": "Membre 2",
  "LF-92ZT51": "Membre 3",
  "LF-4NWD78": "Membre 4",
  "LF-65RJ13": "Membre 5"
};
const ADMIN_ID = "FLAMANT76";
const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*"
};
const reply = (statusCode, body) => ({ statusCode, headers, body: JSON.stringify(body) });

export default async (req) => {
  if (req.httpMethod === "OPTIONS") return { statusCode: 204, headers };
  if (req.httpMethod !== "POST") return reply(405, { error: "Méthode non autorisée." });

  let body;
  try { body = JSON.parse(req.body || "{}"); }
  catch { return reply(400, { error: "Requête invalide." }); }

  const id = String(body.id || "").trim().toUpperCase();
  if (body.action === "login") {
    if (id === ADMIN_ID) return reply(200, { role: "admin", id });
    if (MEMBERS[id]) return reply(200, { role: "member", id, member: MEMBERS[id] });
    return reply(401, { error: "ID incorrect." });
  }

  if (body.action === "declare") {
    if (!MEMBERS[id]) return reply(401, { error: "Identifiant membre invalide." });
    const activity = String(body.activity || "").trim().slice(0, 2000);
    const quantity = String(body.quantity || "").trim().slice(0, 100);
    if (!activity) return reply(400, { error: "La déclaration est vide." });
    try {
      const store = getStore("les-flamants-declarations");
      const key = `${Date.now()}-${crypto.randomUUID()}`;
      await store.setJSON(key, {
        member: MEMBERS[id], memberId: id, activity, quantity,
        createdAt: new Date().toISOString()
      });
      return reply(200, { ok: true });
    } catch (e) {
      return reply(500, { error: "Stockage indisponible. Vérifie le déploiement Netlify et la configuration Blobs." });
    }
  }

  if (body.action === "list") {
    if (id !== ADMIN_ID) return reply(401, { error: "Accès administrateur refusé." });
    try {
      const store = getStore("les-flamants-declarations");
      const entries = [];
      for await (const item of store.list()) {
        const value = await store.get(item.key, { type: "json" });
        if (value) entries.push(value);
      }
      entries.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
      return reply(200, { declarations: entries });
    } catch (e) {
      return reply(500, { error: "Impossible de charger les déclarations depuis le stockage Netlify." });
    }
  }

  return reply(400, { error: "Action inconnue." });
};
