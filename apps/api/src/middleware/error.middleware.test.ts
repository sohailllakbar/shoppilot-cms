import type { Request, Response } from "express";
import mongoose from "mongoose";
import { expect, it, vi } from "vitest";
import { ApiError } from "../utils/api-error.js";
import { errorMiddleware, outageMessage } from "./error.middleware.js";

const answerTo = (error: unknown) => {
  const res = { setHeader: vi.fn(), status: vi.fn().mockReturnThis(), json: vi.fn().mockReturnThis() };
  errorMiddleware(error, {} as Request, res as unknown as Response, vi.fn());
  return { status: res.status.mock.calls[0]?.[0] as number, message: (res.json.mock.calls[0]?.[0] as { message: string }).message };
};

it.each([
  ["no server found", new mongoose.Error.MongooseServerSelectionError("getaddrinfo ENOTFOUND")],
  ["the line is cut", new mongoose.mongo.MongoNetworkError("tlsv1 alert internal error")],
  ["a question waited too long", new mongoose.Error("Operation `users.findOne()` buffering timed out after 10000ms")]
])("says to try again later when the database is away: %s", (_name, error) => {
  expect(answerTo(error)).toEqual({ status: 503, message: outageMessage });
});

it("still tells other errors apart, and keeps their details inside", () => {
  expect(answerTo(new Error("secret detail"))).toEqual({ status: 500, message: "Internal Server Error" });
  expect(answerTo(new ApiError(404, "Order not found"))).toEqual({ status: 404, message: "Order not found" });
});
