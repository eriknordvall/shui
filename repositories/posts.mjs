/**
 * DynamoDB calls for the shui-posts table.
 * The only file that reads or writes posts.
 */
import {
  DeleteCommand,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { db, TABLES } from "../utils/db.mjs";

/**
 * Gets every post, newest first (Query on the postsByDate index).
 * @returns an array of post items ([] if there are none)
 */
export const getAllPosts = async () => {
  const command = new QueryCommand({
    TableName: TABLES.posts,
    IndexName: "postsByDate",
    KeyConditionExpression: "entity = :entity",
    ExpressionAttributeValues: { ":entity": "POST" },
    ScanIndexForward: false,
  });

  const result = await db.send(command);
  return result.Items;
};

/**
 * Gets one user's posts, newest first (Query on the postsByUsername index).
 * @param username the username to filter on
 * @returns an array of post items ([] if there are none)
 */
export const getPostsByUsername = async (username) => {
  const command = new QueryCommand({
    TableName: TABLES.posts,
    IndexName: "postsByUsername",
    KeyConditionExpression: "username = :username",
    ExpressionAttributeValues: { ":username": username },
    ScanIndexForward: false,
  });

  const result = await db.send(command);
  return result.Items;
};

/**
 * Gets one post by id.
 * @param id the post id
 * @returns the post item or undefined
 */
export const getPostById = async (id) => {
  const command = new GetCommand({
    TableName: TABLES.posts,
    Key: { id },
  });

  const result = await db.send(command);
  return result.Item;
};

/**
 * Saves a new post.
 * @param post the full post item, including entity "POST"
 */
export const createPost = async (post) => {
  const command = new PutCommand({
    TableName: TABLES.posts,
    Item: post,
  });

  await db.send(command);
};

/**
 * Updates title, content and updatedAt on a post. id, username and createdAt are never touched.
 * @param id the post id
 * @param title the new title
 * @param content the new content
 * @param updatedAt ISO timestamp for the change
 * @returns the updated post item
 */
export const updatePost = async (id, title, content, updatedAt) => {
  const command = new UpdateCommand({
    TableName: TABLES.posts,
    Key: { id },
    ConditionExpression: "attribute_exists(id)",
    UpdateExpression:
      "SET #title = :title, #content = :content, updatedAt = :updatedAt",
    ExpressionAttributeNames: {
      "#title": "title",
      "#content": "content",
    },
    ExpressionAttributeValues: {
      ":title": title,
      ":content": content,
      ":updatedAt": updatedAt,
    },
    ReturnValues: "ALL_NEW",
  });

  const result = await db.send(command);
  return result.Attributes;
};

/**
 * Deletes one post by id.
 * @param id the post id
 */
export const deletePost = async (id) => {
  const command = new DeleteCommand({
    TableName: TABLES.posts,
    Key: { id },
  });

  await db.send(command);
};
