/**
 * PUT /posts/{postId}
 * Updates the title and content of the logged-in user's own post. Body: { title, content }.
 * 200 { message, post } · 400 invalid body · 401 missing or invalid token · 403 not the owner · 404 post not found
 */
import middy from "@middy/core";
import httpJsonBodyParser from "@middy/http-json-body-parser";
import { sendResponse } from "../../../utils/responses.mjs";
import { auth } from "../../../middlewares/auth.mjs";
import { validateBody } from "../../../middlewares/validate.mjs";
import { postSchema } from "../../../schemas/posts.mjs";
import { editPost } from "../../../services/posts.mjs";
import { errorHandler } from "../../../middlewares/errorHandler.mjs";

const updatePostHandler = async (event) => {
  const { postId } = event.pathParameters;
  const { username } = event.user;
  const { title, content } = event.body;
  const post = await editPost(postId, username, title, content);
  return sendResponse(200, {
    message: "Post updated successfully",
    post,
  });
};

export const handler = middy(updatePostHandler)
  .use(auth())
  .use(httpJsonBodyParser())
  .use(validateBody(postSchema))
  .use(errorHandler());
