
import { getStore } from "@netlify/blobs";

const MEMBERS = {
  "LF-83KX29": "Membre 1",
  "LF-7QPM46": "Membre 2",
  "LF-92ZT51": "Membre 3",
  "LF-4NWD78": "Membre 4",
  "LF-65RJ13": "Membre 5"
};

const ADMIN_ID = "FLAMANT76";

export default async (req) => {
  const headers = {
    "Content-Type": "application/json"
  };

  const response = (statusCode, data) => ({
    statusCode,
    headers,
    body: JSON.stringify(data)
  });

  if (req.httpMethod !== "POST") {
    return response(405, { error: "Méthode non autorisée." });
  }

  let body;

  try {
    body = JSON.parse(req.body || "{}");
  } catch {
    return response(400, { error: "Requête invalide." });
  }

  const id = String(body.id || "").trim().toUpperCase();

  if (body.action === "login") {
    if (id === ADMIN_ID) {
      return response(200, { role: "admin", id });
    }

    if (MEMBERS[id]) {
      return response(200, {
        role: "member",
        id,
        member: MEMBERS[id]
      });
    }

    return response(401, { error: "ID incorrect." });
  }

  if (body.action === "declare") {
    if (!MEMBERS[id]) {
      return response(401, { error: "ID membre invalide." });
    }

    const activity = String(body.activity || "").trim();
    const quantity = String(body.quantity || "").trim();

    if (!activity) {
      return response(400, { error: "Déclaration vide." });
    }

    try {
      const store = getStore("les-flamants-declarations");

      await store.setJSON(
        `${Date.now()}-${crypto.randomUUID()}`,
        {
          member: MEMBERS[id],
          activity: activity.slice(0, 2000),
          quantity: quantity.slice(0, 100),
          createdAt: new Date().toISOString()
        }
      );

      return response(200, { ok: true });
    } catch (error) {
      return response(500, { error: "Erreur de stockage Netlify." });
    }
  }

  if (body.action === "list") {
    if (id !== ADMIN_ID) {
      return response(401, { error: "Accès refusé." });
    }

    try {
      const store = getStore("les-flamants-declarations");
      const declarations = [];

      for await (const item of store.list()) {
        const data = await store.get(item.key, { type: "json" });
        if (data) declarations.push(data);
      }

      declarations.sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );

      return response(200, { declarations });
    } catch (error) {
      return response(500, { error: "Impossible de charger les déclarations." });
    }
  }

  return response(400, { error: "Action inconnue." });
};
