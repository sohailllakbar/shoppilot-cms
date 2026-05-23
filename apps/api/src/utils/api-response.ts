import type { Response } from "express";

export const sendSuccess = <TData>(
  res: Response,
  statusCode: number,
  message: string,
  data?: TData
) => {
  res.status(statusCode).json({
    success: true,
    message,
    ...(data === undefined ? {} : { data })
  });
};

export const sendError = (res: Response, statusCode: number, message: string) => {
  res.status(statusCode).json({
    success: false,
    message
  });
};
