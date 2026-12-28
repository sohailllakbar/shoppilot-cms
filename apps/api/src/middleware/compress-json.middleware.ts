import type { Request, RequestHandler, Response } from "express";
import { gzip } from "node:zlib";

// Below this an answer fits in one network packet anyway.
const smallestWorthCompressing = 1400;

/** JSON as it goes out. `small` is made once, also when hundreds of shoppers ask for it. */
export type ReadyJson = { text: string; small?: Promise<Buffer | null> };

const makeSmall = (text: string) => new Promise<Buffer | null>((resolve) => gzip(text, (error, compressed) => resolve(error ? null : compressed)));

export const sendReadyJson = async (req: Request, res: Response, ready: ReadyJson) => {
  res.vary("Accept-Encoding");
  const isWorthIt = ready.text.length >= smallestWorthCompressing && req.acceptsEncodings("gzip");
  const small = isWorthIt ? await (ready.small ??= makeSmall(ready.text)) : null;
  if (res.headersSent || res.destroyed) return;
  if (small) res.setHeader("Content-Encoding", "gzip");
  res.type("json").send(small ?? ready.text);
};

/** Sends JSON about five times smaller, which matters most on a phone's mobile data. */
export const compressJson: RequestHandler = (req, res, next) => {
  const sendJson = res.json.bind(res);

  res.json = (body: unknown) => {
    res.vary("Accept-Encoding");
    const text = JSON.stringify(body);
    if (!req.acceptsEncodings("gzip") || !text || text.length < smallestWorthCompressing) return sendJson(body);

    sendReadyJson(req, res, { text }).catch(next);
    return res;
  };
  next();
};
