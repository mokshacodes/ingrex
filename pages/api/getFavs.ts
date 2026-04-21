import type { NextApiRequest, NextApiResponse } from "next";
import { getFavoritesCollection } from "@/lib/server/db";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const userIdQuery = req.query.userId;
  const userId = Array.isArray(userIdQuery) ? userIdQuery[0] : userIdQuery;

  if (!userId) {
    return res.status(400).json({ error: "userId is required" });
  }

  try {
    const recipeFavs = await getFavoritesCollection();
    const favorites = await recipeFavs.find({ _id: userId }).toArray();
    return res.status(200).json(favorites);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return res.status(500).json({ error: message });
  }
}
