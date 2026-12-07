import { Router } from 'express';
import notificationService from './notification.service.js';
import { authentication } from '../../common/middleware/auth.middleware.js';
import { validation } from '../../common/middleware/validation.middleware.js';
import { idParamsSchema, paginationQuerySchema } from '../posts/post.validation.js';

const router = Router();

router.use(authentication);

router.get('/', validation({ query: paginationQuerySchema }), notificationService.getMyNotifications);
router.patch('/read-all', notificationService.markAllAsRead);
router.patch('/:id/read', validation({ params: idParamsSchema }), notificationService.markAsRead);

export default router;
