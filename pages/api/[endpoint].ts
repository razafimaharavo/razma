// Next dev only. The exported site uses the same handler via app.js.
import type { NextApiRequest, NextApiResponse } from "next";
import { createApi } from "../../server/http";
export const config = { api: { bodyParser: false } };
const api = createApi(".runtime/dev");
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  res.setHeader("Cache-Control", "no-store");
  const endpoint = req.query.endpoint;
  if (endpoint !== "chat" && endpoint !== "contact")
    return res.status(404).end();
  try {
    await api(req, res, endpoint === "chat" ? "/api/chat" : "/api/contact");
  } catch {
    res.status(503).json({});
  }
}
