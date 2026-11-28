/**
 * Business logic for comments.
 * Every comment leaves this file through toComment, in the API's field order.
 */
import { randomUUID } from "node:crypto";
import { getPost } from "./posts.mjs";
import { createComment, getCommentsByPost } from "../repositories/comments.mjs";

/**
 * Builds a comment in the API's field order.
 * @param item a comment item from DynamoDB
 * @returns the comment as the API returns it
 */
const toComment = (item) => ({
  id: item.id,
  postId: item.postId,
  username: item.username,
  content: item.content,
  createdAt: item.createdAt,
});

/**
 * Lists the comments on a post, oldest first.
 * @param postId the post id
 * @returns an array of comments ([] if the post has none)
 * @throws 404 if the post does not exist
 */
export const listComments = async (postId) => {
  await getPost(postId);
  const items = await getCommentsByPost(postId);
  return items
    .map(toComment)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
};

/**
 * Adds a comment to a post (normal post or guest post).
 * @param postId the post id
 * @param username from the verified JWT
 * @param content the validated content
 * @returns the new comment
 * @throws 404 if the post does not exist
 */
export const addComment = async (postId, username, content) => {
  await getPost(postId);
  const comment = {
    id: randomUUID(),
    postId,
    username,
    content,
    createdAt: new Date().toISOString(),
  };

  await createComment(comment);
  return toComment(comment);
};
