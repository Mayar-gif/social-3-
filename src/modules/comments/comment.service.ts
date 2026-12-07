import type { NextFunction, Request, Response } from 'express';
import { Types } from 'mongoose';
import { AppError } from '../../common/utils/globalErrorHandling.js';
import { successResponse } from '../../common/utils/response.js';
import { toCommentResponse, type AuthorLike } from '../../common/utils/post.mapper.js';
import { CommentRepository } from '../../DB/repositories/comment.repository.js';
import { PostRepository } from '../../DB/repositories/post.repository.js';
import { findViewablePost } from '../posts/post.access.js';
import { paginationQuerySchema } from '../posts/post.validation.js';
import notificationService from '../notifications/notification.service.js';
import { NotificationTargetModelEnum, NotificationTypeEnum } from '../../common/enums/notification.enums.js';
import type { CreateCommentDTO, UpdateCommentDTO } from './comment.validation.js';

const POPULATE_AUTHOR = { path: 'createdBy', select: 'firstName lastName profilePicture' };

class CommentService {
  private readonly _commentRepo = new CommentRepository();
  private readonly _postRepo = new PostRepository();

  constructor() {}

  private findPostComment = async (postId: string, id: string) => {
    const comment = await this._commentRepo.findOne({ filter: { _id: id, post: postId } });
    if (!comment) throw new AppError('Comment not found', 404);
    return comment;
  };

  createComment = async (req: Request, res: Response, _next: NextFunction) => {
    const { content } = req.body as CreateCommentDTO;
    const me = req.user!;
    const postId = req.params.postId as string;

    await findViewablePost(postId, me);

    const comment = await this._commentRepo.create({
      content,
      post: new Types.ObjectId(postId),
      createdBy: me._id,
    });

    return successResponse({ res, status: 201, message: 'Comment created', data: toCommentResponse(comment, me) });
  };

  getPostComments = async (req: Request, res: Response, _next: NextFunction) => {
    const { page, limit } = paginationQuerySchema.parse(req.query);
    const postId = req.params.postId as string;

    await findViewablePost(postId, req.user!);

    const filter = { post: new Types.ObjectId(postId) };
    const [comments, total] = await Promise.all([
      this._commentRepo.find({
        filter,
        options: { sort: { createdAt: -1 }, skip: (page - 1) * limit, limit, populate: POPULATE_AUTHOR },
      }),
      this._commentRepo.countDocuments(filter),
    ]);

    const data = comments.map((comment) => toCommentResponse(comment, comment.createdBy as unknown as AuthorLike));
    return successResponse({ res, data: { page, limit, total, comments: data } });
  };

  getComment = async (req: Request, res: Response, _next: NextFunction) => {
    const postId = req.params.postId as string;
    await findViewablePost(postId, req.user!);

    const comment = await this._commentRepo.findOne({
      filter: { _id: req.params.id, post: postId },
      options: { populate: POPULATE_AUTHOR },
    });
    if (!comment) throw new AppError('Comment not found', 404);

    return successResponse({ res, data: toCommentResponse(comment, comment.createdBy as unknown as AuthorLike) });
  };

  updateComment = async (req: Request, res: Response, _next: NextFunction) => {
    const { content } = req.body as UpdateCommentDTO;
    const me = req.user!;

    const comment = await this.findPostComment(req.params.postId as string, req.params.id as string);
    if (!comment.createdBy.equals(me._id)) throw new AppError('Only the comment owner can update it', 403);

    comment.content = content;
    await comment.save();

    return successResponse({ res, message: 'Comment updated', data: toCommentResponse(comment, me) });
  };

  deleteComment = async (req: Request, res: Response, _next: NextFunction) => {
    const me = req.user!;
    const postId = req.params.postId as string;

    const comment = await this.findPostComment(postId, req.params.id as string);
    const post = await this._postRepo.findById({ id: postId });

    const isCommentOwner = comment.createdBy.equals(me._id);
    const isPostOwner = !!post && post.createdBy.equals(me._id);
    if (!isCommentOwner && !isPostOwner) {
      throw new AppError('Only the comment owner or the post owner can delete it', 403);
    }

    await this._commentRepo.deleteById(String(comment._id));
    return successResponse({ res, message: 'Comment deleted' });
  };

  toggleLike = async (req: Request, res: Response, _next: NextFunction) => {
    const me = req.user!;
    const postId = req.params.postId as string;
    await findViewablePost(postId, me);

    const comment = await this.findPostComment(postId, req.params.id as string);
    const liked = comment.likes.some((id) => id.equals(me._id));
    await this._commentRepo.updateOne({
      filter: { _id: comment._id },
      update: liked ? { $pull: { likes: me._id } } : { $addToSet: { likes: me._id } },
    });

    const notification = {
      recipient: comment.createdBy,
      sender: me._id,
      type: NotificationTypeEnum.likeComment,
      target: comment._id,
    };
    if (liked) await notificationService.removeNotification(notification);
    else await notificationService.notify({ ...notification, targetModel: NotificationTargetModelEnum.comment });

    const likesCount = liked ? comment.likes.length - 1 : comment.likes.length + 1;
    return successResponse({ res, message: liked ? 'Comment unliked' : 'Comment liked', data: { liked: !liked, likesCount } });
  };

  createReply = async (req: Request, res: Response, _next: NextFunction) => {
    const { content } = req.body as CreateCommentDTO;
    const me = req.user!;
    const postId = req.params.postId as string;

    await findViewablePost(postId, me);
    const parent = await this.findPostComment(postId, req.params.id as string);

    const reply = await this._commentRepo.create({
      content,
      post: new Types.ObjectId(postId),
      createdBy: me._id,
      parentComment: parent._id,
    });

    await notificationService.notify({
      recipient: parent.createdBy,
      sender: me._id,
      type: NotificationTypeEnum.replyComment,
      target: reply._id,
      targetModel: NotificationTargetModelEnum.comment,
    });

    return successResponse({ res, status: 201, message: 'Reply created', data: toCommentResponse(reply, me) });
  };

  getReplies = async (req: Request, res: Response, _next: NextFunction) => {
    const { page, limit } = paginationQuerySchema.parse(req.query);
    const postId = req.params.postId as string;

    await findViewablePost(postId, req.user!);
    const parent = await this.findPostComment(postId, req.params.id as string);

    const filter = { post: new Types.ObjectId(postId), parentComment: parent._id };
    const [replies, total] = await Promise.all([
      this._commentRepo.find({
        filter,
        options: { sort: { createdAt: -1 }, skip: (page - 1) * limit, limit, populate: POPULATE_AUTHOR },
      }),
      this._commentRepo.countDocuments(filter),
    ]);

    const data = replies.map((reply) => toCommentResponse(reply, reply.createdBy as unknown as AuthorLike));
    return successResponse({ res, data: { page, limit, total, replies: data } });
  };
}

export default new CommentService();
