import { Router } from 'express';
import commentService from './comment.service.js';
import { validation } from '../../common/middleware/validation.middleware.js';
import { paginationQuerySchema } from '../posts/post.validation.js';
import {
  commentParamsSchema,
  createCommentSchema,
  postIdParamsSchema,
  updateCommentSchema,
} from './comment.validation.js';

const router = Router({ mergeParams: true });

router.post('/', validation({ params: postIdParamsSchema, body: createCommentSchema }), commentService.createComment);
router.get('/', validation({ params: postIdParamsSchema, query: paginationQuerySchema }), commentService.getPostComments);
router.get('/:id', validation({ params: commentParamsSchema }), commentService.getComment);
router.patch('/:id', validation({ params: commentParamsSchema, body: updateCommentSchema }), commentService.updateComment);
router.delete('/:id', validation({ params: commentParamsSchema }), commentService.deleteComment);
router.patch('/:id/like', validation({ params: commentParamsSchema }), commentService.toggleLike);
router.post('/:id/replies', validation({ params: commentParamsSchema, body: createCommentSchema }), commentService.createReply);
router.get('/:id/replies', validation({ params: commentParamsSchema, query: paginationQuerySchema }), commentService.getReplies);

export default router;
