import { Router } from 'express';
import postService from './post.service.js';
import commentRouter from '../comments/comment.controller.js';
import { authentication } from '../../common/middleware/auth.middleware.js';
import { validation } from '../../common/middleware/validation.middleware.js';
import { uploadFiles } from '../../common/middleware/multer.middleware.js';
import { createPostSchema, idParamsSchema, paginationQuerySchema, updatePostSchema } from './post.validation.js';

const router = Router();

router.use(authentication);
router.use('/:postId/comments', commentRouter);

router.post('/', uploadFiles({ field: 'attachments', maxCount: 5 }), validation({ body: createPostSchema }), postService.createPost);
router.get('/', validation({ query: paginationQuerySchema }), postService.getMyPosts);
router.get('/:id', validation({ params: idParamsSchema }), postService.getPost);
router.patch('/:id', validation({ params: idParamsSchema, body: updatePostSchema }), postService.updatePost);
router.delete('/:id', validation({ params: idParamsSchema }), postService.deletePost);
router.patch('/:id/like', validation({ params: idParamsSchema }), postService.toggleLike);

export default router;
