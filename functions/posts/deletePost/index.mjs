/**
 * DELETE /posts/{postId}
 * Deletes the logged-in user's own post.
 * 204 no body · 401 missing or invalid token · 403 not the owner · 404 post not found
 */
import middy from "@middy/core";
import { sendResponse } from "../../../utils/responses.mjs";
import { auth } from "../../../middlewares/auth.mjs";
import { removePost } from "../../../services/posts.mjs";
import { errorHandler } from "../../../middlewares/errorHandler.mjs";

const deletePostHandler = async (event) => {
  const { postId } = event.pathParameters;
  const { username } = event.user;
  await removePost(postId, username);
  return sendResponse(204);
};

export const handler = middy(deletePostHandler).use(auth()).use(errorHandler());
