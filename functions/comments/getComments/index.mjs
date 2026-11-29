/**
 * GET /posts/{postId}/comments
 * Lists the comments on a post (normal or guest post), oldest first. Public.
 * 200 [comments] ([] if none) · 404 post not found
 */
import middy from "@middy/core";
import { sendResponse } from "../../../utils/responses.mjs";
import { listComments } from "../../../services/comments.mjs";
import { errorHandler } from "../../../middlewares/errorHandler.mjs";

const getCommentsHandler = async (event) => {
  const { postId } = event.pathParameters;
  const comments = await listComments(postId);
  return sendResponse(200, comments);
};

export const handler = middy(getCommentsHandler).use(errorHandler());
