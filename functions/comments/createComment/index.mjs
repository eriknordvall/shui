/**
 * POST /posts/{postId}/comments
 * Adds a comment from the logged-in user to a post (normal or guest post). Body: { content }.
 * 201 { message, comment } · 400 invalid body · 401 missing or invalid token · 404 post not found
 */
import middy from "@middy/core";
import httpJsonBodyParser from "@middy/http-json-body-parser";
import { sendResponse } from "../../../utils/responses.mjs";
import { auth } from "../../../middlewares/auth.mjs";
import { validateBody } from "../../../middlewares/validate.mjs";
import { commentSchema } from "../../../schemas/comments.mjs";
import { addComment } from "../../../services/comments.mjs";
import { errorHandler } from "../../../middlewares/errorHandler.mjs";

const createCommentHandler = async (event) => {
  const { username } = event.user;
  const { postId } = event.pathParameters;
  const { content } = event.body;
  const comment = await addComment(postId, username, content);
  return sendResponse(201, {
    message: "Comment created successfully",
    comment,
  });
};

export const handler = middy(createCommentHandler)
  .use(auth())
  .use(httpJsonBodyParser())
  .use(validateBody(commentSchema))
  .use(errorHandler());
