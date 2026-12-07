import type { NextFunction, Request, Response } from 'express';
import type { Types } from 'mongoose';
import { AppError } from '../../common/utils/globalErrorHandling.js';
import { successResponse } from '../../common/utils/response.js';
import { NotificationTargetModelEnum, NotificationTypeEnum } from '../../common/enums/notification.enums.js';
import { NotificationRepository } from '../../DB/repositories/notification.repository.js';
import { paginationQuerySchema } from '../posts/post.validation.js';

const POPULATE_SENDER = { path: 'sender_id', select: 'firstName lastName profilePicture' };

class NotificationService {
  private readonly _notificationRepo = new NotificationRepository();

  constructor() {}

  notify = async ({
    recipient,
    sender,
    type,
    target,
    targetModel,
  }: {
    recipient: Types.ObjectId;
    sender: Types.ObjectId;
    type: NotificationTypeEnum;
    target: Types.ObjectId;
    targetModel: NotificationTargetModelEnum;
  }) => {
    if (recipient.equals(sender)) return null;
    return this._notificationRepo.create({
      recipient_id: recipient,
      sender_id: sender,
      type,
      target_id: target,
      target_model: targetModel,
    });
  };

  removeNotification = async ({
    recipient,
    sender,
    type,
    target,
  }: {
    recipient: Types.ObjectId;
    sender: Types.ObjectId;
    type: NotificationTypeEnum;
    target: Types.ObjectId;
  }) => this._notificationRepo.deleteOneBy({ recipient_id: recipient, sender_id: sender, type, target_id: target });

  getMyNotifications = async (req: Request, res: Response, _next: NextFunction) => {
    const { page, limit } = paginationQuerySchema.parse(req.query);
    const me = req.user!;
    const filter = { recipient_id: me._id };

    const [notifications, total, unread] = await Promise.all([
      this._notificationRepo.find({
        filter,
        options: { sort: { created_at: -1 }, skip: (page - 1) * limit, limit, populate: POPULATE_SENDER },
      }),
      this._notificationRepo.countDocuments(filter),
      this._notificationRepo.countDocuments({ ...filter, is_read: false }),
    ]);

    const data = notifications.map((n) => ({
      notification_id: n._id,
      sender: n.sender_id,
      type: n.type,
      target_id: n.target_id,
      target_model: n.target_model,
      is_read: n.is_read,
      created_at: n.created_at,
    }));

    return successResponse({ res, data: { page, limit, total, unread, notifications: data } });
  };

  markAsRead = async (req: Request, res: Response, _next: NextFunction) => {
    const result = await this._notificationRepo.markAsRead(req.params.id as string, String(req.user!._id));
    if (!result.matchedCount) throw new AppError('Notification not found', 404);
    return successResponse({ res, message: 'Notification marked as read' });
  };

  markAllAsRead = async (req: Request, res: Response, _next: NextFunction) => {
    await this._notificationRepo.markAllAsRead(String(req.user!._id));
    return successResponse({ res, message: 'All notifications marked as read' });
  };
}

export default new NotificationService();
