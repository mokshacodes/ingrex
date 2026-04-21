import type { NextApiRequest, NextApiResponse } from "next";
import { getFavoritesCollection } from "@/lib/server/db";

type AddFavBody = {
  userId?: string;
  recipeId?: string;
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const { userId, recipeId } = (req.body ?? {}) as AddFavBody;

  if (!userId || !recipeId) {
    return res.status(400).json({ error: "userId and recipeId are required" });
  }

  try {
    const recipeFavs = await getFavoritesCollection();
    const user = await recipeFavs.findOne({ _id: userId });

    if (user) {
      await recipeFavs.updateOne({ _id: userId }, { $addToSet: { favorites: recipeId } });
    } else {
      await recipeFavs.insertOne({ _id: userId, favorites: [recipeId] });
    }

    return res.status(201).json({ message: "Favorite added", id: recipeId });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return res.status(500).json({ error: message });
  }
}
