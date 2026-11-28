/**
 * POST /posts
 * Creates a post. With a valid token it belongs to the user, without a token it becomes a guest post.
 * Body: { title, content }.
 * 201 { message, post } · 400 invalid body · 401 invalid or expired token
 */
import middy from "@middy/core";
import httpJsonBodyParser from "@middy/http-json-body-parser";
import { sendResponse } from "../../../utils/responses.mjs";
import { auth } from "../../../middlewares/auth.mjs";
import { validateBody } from "../../../middlewares/validate.mjs";
import { postSchema } from "../../../schemas/posts.mjs";
import { addPost } from "../../../services/posts.mjs";
import { errorHandler } from "../../../middlewares/errorHandler.mjs";

const createPostHandler = async (event) => {
  const username = event.user?.username;
  const { title, content } = event.body;
  const post = await addPost(username, title, content);
  return sendResponse(201, {
    message: "Post created successfully",
    post,
  });
};

export const handler = middy(createPostHandler)
  .use(auth({ optional: true }))
  .use(httpJsonBodyParser())
  .use(validateBody(postSchema))
  .use(errorHandler());
