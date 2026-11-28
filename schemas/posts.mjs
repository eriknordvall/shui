/**
 * Zod schemas for the posts endpoints.
 */
import { z } from "zod";

/**
 * Query parameters for GET /posts.
 * - username: optional, but not empty if it is sent (?username= → 400)
 */
export const postsQuerySchema = z.object({
  username: z.string().trim().min(1, "Username cannot be empty").optional(),
});

/**
 * Body for POST /posts (and PUT /posts/{postId} later).
 * - title: 1–100 characters, trimmed
 * - content: 1–1000 characters, trimmed
 * Unknown fields like username are removed, so the username can only come from the token.
 */
export const postSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Your post title cannot be empty")
    .max(100, "Your post title may contain a maximum of 100 characters"),
  content: z
    .string()
    .trim()
    .min(1, "Your post content cannot be empty")
    .max(1000, "Your post content may contain a maximum of 1000 characters"),
});
