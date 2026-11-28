/**
 * DynamoDB calls for the shui-comments table.
 * The only file that reads or writes comments.
 */
import { PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { db, TABLES } from "../utils/db.mjs";

/**
 * Gets every comment on a post (Query on the postId partition key).
 * The order is by id, so the service sorts them by createdAt.
 * @param postId the post id
 * @returns an array of comment items ([] if there are none)
 */
export const getCommentsByPost = async (postId) => {
  const command = new QueryCommand({
    TableName: TABLES.comments,
    KeyConditionExpression: "postId = :postId",
    ExpressionAttributeValues: { ":postId": postId },
  });

  const result = await db.send(command);
  return result.Items;
};

/**
 * Saves a new comment.
 * @param comment the full comment item
 */
export const createComment = async (comment) => {
  const command = new PutCommand({
    TableName: TABLES.comments,
    Item: comment,
  });

  await db.send(command);
};
