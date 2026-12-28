import type { Request, RequestHandler } from "express";
import { createArticle, deleteArticle, getArticle, getLiveArticle, listArticles, updateArticle } from "../services/article.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type { ListArticlesQuery } from "../validations/article.validation.js";

const userIdOf = (req: Request) => {
  if (!req.authUser) throw new ApiError(401, "Authentication required");
  return req.authUser.userId;
};

export const listArticlesController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Articles fetched successfully", await listArticles(req.query as unknown as ListArticlesQuery));
  } catch (error) {
    next(error);
  }
};

export const getLiveArticleController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Article fetched successfully", await getLiveArticle(req.params.slug ?? ""));
  } catch (error) {
    next(error);
  }
};

export const getArticleController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Article fetched successfully", { article: await getArticle(req.params.id ?? "") });
  } catch (error) {
    next(error);
  }
};

export const createArticleController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 201, "Article created successfully", { article: await createArticle(req.body, userIdOf(req)) });
  } catch (error) {
    next(error);
  }
};

export const updateArticleController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Article updated successfully", { article: await updateArticle(req.params.id ?? "", req.body, userIdOf(req)) });
  } catch (error) {
    next(error);
  }
};

export const deleteArticleController: RequestHandler = async (req, res, next) => {
  try {
    await deleteArticle(req.params.id ?? "");
    sendSuccess(res, 200, "Article deleted successfully");
  } catch (error) {
    next(error);
  }
};
