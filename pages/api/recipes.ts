import type { NextApiRequest, NextApiResponse } from "next";

const SPOONACULAR_BASE_URL = "https://api.spoonacular.com";
const NUM_RESULTS = "5";
const RANKING = "2";
const IGNORE_PANTRY = "false";

type Ingredient = {
  id: number;
  original: string;
};

type SpoonacularRecipe = {
  id: number;
  title: string;
  image: string;
  missedIngredientCount: number;
  missedIngredients: Ingredient[];
  usedIngredients: Ingredient[];
};

function getRecipeKey() {
  const key = process.env.RECIPE_KEY;
  if (!key) {
    throw new Error("RECIPE_KEY is not set");
  }
  return key;
}

function parseInitialRes(responseList: SpoonacularRecipe[]) {
  return responseList.map((recipe) => ({
    id: recipe.id,
    recipeName: recipe.title,
    image: recipe.image,
    numMissingIngrediets: recipe.missedIngredientCount,
    missingIngredients: recipe.missedIngredients.map((ingredient) => ({
      id: ingredient.id,
      name: ingredient.original,
    })),
    presentIngredients: recipe.usedIngredients.map((ingredient) => ({
      id: ingredient.id,
      name: ingredient.original,
    })),
  }));
}

async function getRecipeInfo(recipeId: number | string) {
  const apiKey = getRecipeKey();
  const params = new URLSearchParams({
    apiKey,
    includeNutrition: "false",
  });

  const res = await fetch(
    `${SPOONACULAR_BASE_URL}/recipes/${recipeId}/information?${params.toString()}`,
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Spoonacular recipe information failed (${res.status}): ${errText}`);
  }

  return res.json();
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const ingredients = req.query.ingredients;
  const ingredientsParam = Array.isArray(ingredients) ? ingredients.join(",") : ingredients;

  if (!ingredientsParam) {
    return res.status(400).json({ error: "ERROR, PLEASE PASS IN INGREDIENTS" });
  }

  try {
    const apiKey = getRecipeKey();
    const params = new URLSearchParams({
      apiKey,
      ingredients: ingredientsParam,
      number: NUM_RESULTS,
      limitLicense: "true",
      ranking: RANKING,
      ignorePantry: IGNORE_PANTRY,
    });

    const initialRes = await fetch(
      `${SPOONACULAR_BASE_URL}/recipes/findByIngredients?${params.toString()}`,
    );

    if (!initialRes.ok) {
      const errText = await initialRes.text().catch(() => "");
      throw new Error(`Spoonacular recipe search failed (${initialRes.status}): ${errText}`);
    }

    const initialRecipes = (await initialRes.json()) as SpoonacularRecipe[];
    const parsedRecipes = parseInitialRes(initialRecipes);
    const recipeInfoList = await Promise.all(parsedRecipes.map((recipe) => getRecipeInfo(recipe.id)));

    const finalResponse = parsedRecipes.map((initialInfo, index) => ({
      initialInfo,
      moreInfo: recipeInfoList[index],
    }));

    return res.status(200).json(finalResponse);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return res.status(500).json({ error: message });
  }
}
