import type { RequestHandler } from "express";
import { gzip } from "node:zlib";

// Below this an answer fits in one network packet anyway.
const smallestWorthCompressing = 1400;

/** Sends JSON about five times smaller, which matters most on a phone's mobile data. */
export const compressJson: RequestHandler = (req, res, next) => {
  const sendJson = res.json.bind(res);

  res.json = (body: unknown) => {
    res.vary("Accept-Encoding");
    const text = JSON.stringify(body);
    if (!req.acceptsEncodings("gzip") || !text || text.length < smallestWorthCompressing) return sendJson(body);

    gzip(text, (error, compressed) => {
      if (res.headersSent || res.destroyed) return;
      if (error) {
        sendJson(body);
        return;
      }
      res.setHeader("Content-Encoding", "gzip");
      res.type("json").send(compressed);
    });
    return res;
  };
  next();
};
