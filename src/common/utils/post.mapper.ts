import type { HydratedDocument } from 'mongoose';
import type { IPost } from '../../DB/models/post.model.js';
import type { IComment } from '../../DB/models/comment.model.js';
import { s3Service } from '../services/s3.service.js';

export type AuthorLike = { _id: unknown; firstName: string; lastName: string; profilePicture?: string };

export const toAuthor = (u: AuthorLike | null) =>
  u ? { id: u._id, firstName: u.firstName, lastName: u.lastName, profilePicture: u.profilePicture } : null;

export const toPostResponse = async (post: HydratedDocument<IPost>, author: AuthorLike) => ({
  id: post._id,
  content: post.content,
  attachments: await Promise.all(post.attachments.map((key) => s3Service.presignedUrl(key))),
  createdBy: toAuthor(author),
  createdAt: post.createdAt,
  updatedAt: post.updatedAt,
});

export const toCommentResponse = (comment: HydratedDocument<IComment>, author: AuthorLike | null) => ({
  id: comment._id,
  content: comment.content,
  post: comment.post,
  createdBy: toAuthor(author),
  createdAt: comment.createdAt,
  updatedAt: comment.updatedAt,
});
