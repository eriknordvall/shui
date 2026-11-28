/**
 * Zod schemas for the comments endpoints.
 */
import { z } from "zod";

/**
 * Body for POST /posts/{postId}/comments.
 * - content: 1–500 characters, trimmed
 */
export const commentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Your comment content cannot be empty")
    .max(500, "Your comment content may contain a maximum of 500 characters"),
});
