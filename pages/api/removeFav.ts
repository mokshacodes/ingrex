import type { NextApiRequest, NextApiResponse } from "next";
import { getFavoritesCollection } from "@/lib/server/db";

type RemoveFavBody = {
  userId?: string;
  recipeId?: string;
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "DELETE") {
    res.setHeader("Allow", "DELETE");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const { userId, recipeId } = (req.body ?? {}) as RemoveFavBody;

  if (!userId || !recipeId) {
    return res.status(400).json({ error: "userId and recipeId are required" });
  }

  try {
    const recipeFavs = await getFavoritesCollection();
    await recipeFavs.updateOne({ _id: userId }, { $pull: { favorites: recipeId } });
    return res.status(201).json({ message: "Favorite removed", id: recipeId });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return res.status(500).json({ error: message });
  }
}
