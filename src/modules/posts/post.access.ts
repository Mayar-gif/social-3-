import type { HydratedDocument } from 'mongoose';
import { AppError } from '../../common/utils/globalErrorHandling.js';
import { PostRepository } from '../../DB/repositories/post.repository.js';
import { UserRepository } from '../../DB/repositories/user.repository.js';
import type { IPost } from '../../DB/models/post.model.js';
import type { IUser } from '../../DB/models/user.model.js';

const postRepo = new PostRepository();
const userRepo = new UserRepository();

export const postFolder = (post: HydratedDocument<IPost>) => `users/${post.createdBy}/posts/${post.assetFolderId}`;

export const findViewablePost = async (postId: string, viewer: HydratedDocument<IUser>) => {
  const post = await postRepo.findById({ id: postId });
  if (!post) throw new AppError('Post not found', 404);

  const author = await userRepo.findById({ id: String(post.createdBy) });
  if (!author) throw new AppError('Post not found', 404);

  const isOwner = author._id.equals(viewer._id);
  const isFollower = author.followers.some((follower) => follower.equals(viewer._id));
  if (author.isPrivate && !isOwner && !isFollower) throw new AppError('This account is private', 403);

  return { post, author };
};

export const findOwnedPost = async (postId: string, user: HydratedDocument<IUser>) => {
  const post = await postRepo.findById({ id: postId });
  if (!post) throw new AppError('Post not found', 404);
  if (!post.createdBy.equals(user._id)) throw new AppError('Only the post owner can do this', 403);
  return post;
};
