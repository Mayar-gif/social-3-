import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';
import { AppError } from '../../common/utils/globalErrorHandling.js';
import { successResponse } from '../../common/utils/response.js';
import { toPostResponse } from '../../common/utils/post.mapper.js';
import { s3Service } from '../../common/services/s3.service.js';
import { PostRepository } from '../../DB/repositories/post.repository.js';
import { CommentRepository } from '../../DB/repositories/comment.repository.js';
import notificationService from '../notifications/notification.service.js';
import { NotificationTargetModelEnum, NotificationTypeEnum } from '../../common/enums/notification.enums.js';
import { findOwnedPost, findViewablePost, postFolder } from './post.access.js';
import { paginationQuerySchema, type CreatePostDTO, type UpdatePostDTO } from './post.validation.js';

class PostService {
  private readonly _postRepo = new PostRepository();
  private readonly _commentRepo = new CommentRepository();

  constructor() {}

  createPost = async (req: Request, res: Response, _next: NextFunction) => {
    const { content } = req.body as CreatePostDTO;
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];

    if (!content && !files.length) {
      await s3Service.discard(files);
      throw new AppError('Post must have content or at least one attachment', 400);
    }

    const me = req.user!;
    const assetFolderId = randomUUID();
    const folder = `users/${me._id}/posts/${assetFolderId}`;

    try {
      const attachments = await s3Service.uploadMany(files, folder);
      const post = await this._postRepo.create({ content, attachments, assetFolderId, createdBy: me._id });
      return successResponse({ res, status: 201, message: 'Post created', data: await toPostResponse(post, me) });
    } catch (error) {
      if (files.length) await s3Service.deleteFolder(folder).catch(() => undefined);
      throw error;
    }
  };

  getMyPosts = async (req: Request, res: Response, _next: NextFunction) => {
    const { page, limit } = paginationQuerySchema.parse(req.query);
    const me = req.user!;
    const filter = { createdBy: me._id };

    const [posts, total] = await Promise.all([
      this._postRepo.find({ filter, options: { sort: { createdAt: -1 }, skip: (page - 1) * limit, limit } }),
      this._postRepo.countDocuments(filter),
    ]);

    const data = await Promise.all(posts.map((post) => toPostResponse(post, me)));
    return successResponse({ res, data: { page, limit, total, posts: data } });
  };

  getPost = async (req: Request, res: Response, _next: NextFunction) => {
    const { post, author } = await findViewablePost(req.params.id as string, req.user!);
    return successResponse({ res, data: await toPostResponse(post, author) });
  };

  updatePost = async (req: Request, res: Response, _next: NextFunction) => {
    const { content } = req.body as UpdatePostDTO;
    const me = req.user!;

    const post = await findOwnedPost(req.params.id as string, me);
    post.content = content;
    await post.save();

    return successResponse({ res, message: 'Post updated', data: await toPostResponse(post, me) });
  };

  deletePost = async (req: Request, res: Response, _next: NextFunction) => {
    const post = await findOwnedPost(req.params.id as string, req.user!);
    const postId = String(post._id);

    await Promise.all([
      this._postRepo.deleteById(postId),
      this._commentRepo.deleteByPost(postId),
      post.attachments.length ? s3Service.deleteFolder(postFolder(post)) : Promise.resolve(),
    ]);

    return successResponse({ res, message: 'Post deleted' });
  };

  toggleLike = async (req: Request, res: Response, _next: NextFunction) => {
    const me = req.user!;
    const { post } = await findViewablePost(req.params.id as string, me);

    const liked = post.likes.some((id) => id.equals(me._id));
    await this._postRepo.updateOne({
      filter: { _id: post._id },
      update: liked ? { $pull: { likes: me._id } } : { $addToSet: { likes: me._id } },
    });

    const notification = {
      recipient: post.createdBy,
      sender: me._id,
      type: NotificationTypeEnum.likePost,
      target: post._id,
    };
    if (liked) await notificationService.removeNotification(notification);
    else await notificationService.notify({ ...notification, targetModel: NotificationTargetModelEnum.post });

    const likesCount = liked ? post.likes.length - 1 : post.likes.length + 1;
    return successResponse({ res, message: liked ? 'Post unliked' : 'Post liked', data: { liked: !liked, likesCount } });
  };
}

export default new PostService();
