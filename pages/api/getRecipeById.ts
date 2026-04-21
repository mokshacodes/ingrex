import type { NextApiRequest, NextApiResponse } from "next";

const SPOONACULAR_BASE_URL = "https://api.spoonacular.com";

function getRecipeKey() {
  const key = process.env.RECIPE_KEY;
  if (!key) {
    throw new Error("RECIPE_KEY is not set");
  }
  return key;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const recipeIdQuery = req.query.recipeId;
  const recipeId = Array.isArray(recipeIdQuery) ? recipeIdQuery[0] : recipeIdQuery;

  if (!recipeId) {
    return res.status(400).json({ error: "recipeId is required" });
  }

  try {
    const params = new URLSearchParams({
      apiKey: getRecipeKey(),
      includeNutrition: "false",
    });

    const recipeRes = await fetch(
      `${SPOONACULAR_BASE_URL}/recipes/${recipeId}/information?${params.toString()}`,
    );

    if (!recipeRes.ok) {
      const errText = await recipeRes.text().catch(() => "");
      throw new Error(`Spoonacular recipe information failed (${recipeRes.status}): ${errText}`);
    }

    const recipe = await recipeRes.json();
    return res.status(200).json(recipe);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return res.status(500).json({ error: message });
  }
}
