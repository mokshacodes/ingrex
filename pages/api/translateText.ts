import type { NextApiRequest, NextApiResponse } from "next";

function getTranslateApiKey() {
  const key = process.env.GOOGLE_TRANSLATE_API_KEY;
  if (!key) {
    throw new Error("GOOGLE_TRANSLATE_API_KEY is not set");
  }
  return key;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const textQuery = req.query.text;
  const targetLanguageQuery = req.query.targetLanguage;
  const text = Array.isArray(textQuery) ? textQuery[0] : textQuery;
  const targetLanguage = Array.isArray(targetLanguageQuery)
    ? targetLanguageQuery[0]
    : targetLanguageQuery;

  if (!text || !targetLanguage) {
    return res.status(400).json({ error: "text and targetLanguage are required" });
  }

  try {
    const apiKey = getTranslateApiKey();
    const translateRes = await fetch(
      `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          q: text,
          target: targetLanguage,
          format: "text",
        }),
      },
    );

    if (!translateRes.ok) {
      const errText = await translateRes.text().catch(() => "");
      throw new Error(`Google translate failed (${translateRes.status}): ${errText}`);
    }

    const data = await translateRes.json();
    const translatedText = data?.data?.translations?.[0]?.translatedText;

    if (typeof translatedText !== "string") {
      throw new Error("Unexpected Google Translate response format");
    }

    return res.status(200).json({ translatedText });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return res.status(500).json({ error: message });
  }
}
