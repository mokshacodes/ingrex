import type { NextApiRequest, NextApiResponse } from "next";

const FLASK_BASE_URL = process.env.FLASK_BASE_URL ?? "http://127.0.0.1:5000";

function buildTargetUrl(req: NextApiRequest) {
  const pathParts = req.query.path;
  const path = Array.isArray(pathParts) ? pathParts.join("/") : String(pathParts ?? "");
  const url = new URL(`${FLASK_BASE_URL.replace(/\/$/, "")}/${path}`);

  for (const [key, value] of Object.entries(req.query)) {
    if (key === "path") continue;
    if (typeof value === "undefined") continue;
    if (Array.isArray(value)) {
      for (const v of value) url.searchParams.append(key, v);
    } else {
      url.searchParams.set(key, value);
    }
  }

  return url;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const url = buildTargetUrl(req);

    // Forward most headers, but avoid hop-by-hop and encoding issues.
    const headers = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      if (!value) continue;
      const lower = key.toLowerCase();
      if (lower === "host") continue;
      if (lower === "connection") continue;
      if (lower === "content-length") continue;
      headers.set(key, Array.isArray(value) ? value.join(",") : value);
    }

    const method = (req.method ?? "GET").toUpperCase();
    const body =
      method === "GET" || method === "HEAD"
        ? undefined
        : typeof req.body === "string" || req.body instanceof Buffer
          ? req.body
          : JSON.stringify(req.body ?? {});

    const upstream = await fetch(url.toString(), {
      method,
      headers,
      body,
    });

    res.status(upstream.status);
    upstream.headers.forEach((value, key) => {
      if (key.toLowerCase() === "transfer-encoding") return;
      res.setHeader(key, value);
    });

    const buf = Buffer.from(await upstream.arrayBuffer());
    res.send(buf);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(502).json({
      error: "Failed to proxy request to Flask",
      flaskBaseUrl: FLASK_BASE_URL,
      message,
    });
  }
}

