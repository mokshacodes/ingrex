// pages/api/fetch-data.ts
import type { NextApiRequest, NextApiResponse } from 'next'

async function readJsonOrThrow(response: Response) {
    if (response.ok) {
        const text = await response.text();
        if (!text) {
            throw new Error(`Upstream returned empty body (${response.status})`);
        }
        try {
            return JSON.parse(text);
        } catch (e) {
            throw new Error(`Expected JSON but got: ${text.slice(0, 200)}`);
        }
    }
    const errText = await response.text().catch(() => '');
    throw new Error(`Request failed (${response.status}). ${errText.slice(0, 300)}`);
}

export async function getRecipesHandler(ingredients: string) {
    const res = await fetch(`/api/flask/recipes?ingredients=${encodeURIComponent(ingredients)}`);
    return readJsonOrThrow(res);
}

export async function getTranslationHandler(htmlText: string, targetLang: string){
    const res = await fetch(`/api/flask/translateText?text=${encodeURIComponent(htmlText)}&targetLanguage=${encodeURIComponent(targetLang)}`);
    return readJsonOrThrow(res);
}

export async function getFavorites(userId: string | undefined){
    const res = await fetch(`/api/flask/getFavs?userId=${encodeURIComponent(userId ?? '')}`);
    return readJsonOrThrow(res);
}

export async function addFavorite(userId: string | undefined, recipeId: string){
    return fetch('/api/flask/addFav', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId, recipeId }),
      });
}

export async function removeFavorite(userId: string | undefined, recipeId: string){
    return fetch('/api/flask/removeFav', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId, recipeId }),
      });
}

export async function getRecipeById(recipeId: string | undefined){
    const res = await fetch(`/api/flask/getRecipeById?recipeId=${encodeURIComponent(recipeId ?? '')}`);
    return readJsonOrThrow(res);
}