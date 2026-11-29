/**
 * Business logic for posts.
 * Every post leaves this file through toPost, so the internal entity field never reaches the client.
 */
import { randomUUID } from "node:crypto";
import { createError } from "@middy/util";
import {
  createPost,
  deletePost,
  getAllPosts,
  getPostById,
  getPostsByUsername,
  updatePost,
} from "../repositories/posts.mjs";
import { deleteCommentsByPost } from "../repositories/comments.mjs";
import { generateGuestName } from "../utils/guestName.mjs";

/**
 * Builds a post in the API's field order and drops internal fields (entity).
 * @param item a post item from DynamoDB
 * @returns the post as the API returns it
 */
const toPost = (item) => ({
  id: item.id,
  username: item.username,
  isGuest: item.isGuest,
  title: item.title,
  content: item.content,
  createdAt: item.createdAt,
  updatedAt: item.updatedAt,
});

/**
 * Throws 403 unless the user owns the post.
 * The only place that decides who may change a post.
 * Guest posts can never be changed, even by a registered user with the same name.
 * @param item a post item from DynamoDB
 * @param username from the verified JWT
 * @throws 403 if the user is not the owner, or if it is a guest post
 */
const assertOwner = (item, username) => {
  if (item.username !== username || item.isGuest) {
    throw createError(403, "You can only change your own posts");
  }
};

/**
 * Lists posts, newest first.
 * @param username optional filter (?username=)
 * @returns an array of posts ([] if none match)
 */
export const listPosts = async (username) => {
  const items = username
    ? await getPostsByUsername(username)
    : await getAllPosts();
  return items.map(toPost);
};

/**
 * Gets one post.
 * @param id the post id
 * @returns the post
 * @throws 404 if the post does not exist
 */
export const getPost = async (id) => {
  const item = await getPostById(id);
  if (!item) {
    throw createError(404, "Post not found");
  }
  return toPost(item);
};

/**
 * Creates a post. Without a username it becomes a guest post with a random name.
 * @param username from the verified JWT, or undefined for a guest
 * @param title the validated title
 * @param content the validated content
 * @returns the new post
 */
export const addPost = async (username, title, content) => {
  const now = new Date().toISOString();
  const isGuest = !username;
  const item = {
    id: randomUUID(),
    username: username || generateGuestName(),
    isGuest,
    title,
    content,
    createdAt: now,
    updatedAt: now,
    entity: "POST",
  };
  await createPost(item);
  return toPost(item);
};

/**
 * Updates the title and content of a post.
 * Order: 404 if the post does not exist → 403 if the user is not the owner → update.
 * @param id the post id
 * @param username from the verified JWT
 * @param title the validated title
 * @param content the validated content
 * @returns the updated post
 */
export const editPost = async (id, username, title, content) => {
  const item = await getPostById(id);
  if (!item) {
    throw createError(404, "Post not found");
  }
  assertOwner(item, username);
  const updated = await updatePost(
    id,
    title,
    content,
    new Date().toISOString(),
  );
  return toPost(updated);
};

/**
 * Deletes a post and all its comments.
 * Order: 404 if the post does not exist → 403 if the user is not the owner
 * → delete the comments → delete the post.
 * Comments go first, so a failure never leaves comments without a post.
 * @param id the post id
 * @param username from the verified JWT
 */
export const removePost = async (id, username) => {
  const item = await getPostById(id);
  if (!item) {
    throw createError(404, "Post not found");
  }
  assertOwner(item, username);
  await deleteCommentsByPost(id);
  await deletePost(id);
};
