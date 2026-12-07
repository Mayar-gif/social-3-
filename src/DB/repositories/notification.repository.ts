import { DBRepository } from './db.repository.js';
import { NotificationModel, type INotification } from '../models/notification.model.js';

export class NotificationRepository extends DBRepository<INotification> {
  constructor() {
    super(NotificationModel);
  }

  markAsRead(id: string, recipientId: string) {
    return this.model.updateOne({ _id: id, recipient_id: recipientId }, { is_read: true });
  }

  markAllAsRead(recipientId: string) {
    return this.model.updateMany({ recipient_id: recipientId, is_read: false }, { is_read: true });
  }

  deleteOneBy(filter: Partial<Record<keyof INotification, unknown>>) {
    return this.model.deleteOne(filter as any);
  }

  deleteByTarget(targetId: string) {
    return this.model.deleteMany({ target_id: targetId });
  }
}
