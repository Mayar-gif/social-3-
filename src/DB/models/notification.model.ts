import { Schema, model, models, type Model, type Types } from 'mongoose';
import { NotificationTargetModelEnum, NotificationTypeEnum } from '../../common/enums/notification.enums.js';

export interface INotification {
  recipient_id: Types.ObjectId;
  sender_id: Types.ObjectId;
  type: NotificationTypeEnum;
  target_id: Types.ObjectId;
  target_model: NotificationTargetModelEnum;
  is_read: boolean;
  created_at?: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    recipient_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    sender_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: Object.values(NotificationTypeEnum), required: true },
    target_id: { type: Schema.Types.ObjectId, refPath: 'target_model', required: true },
    target_model: { type: String, enum: Object.values(NotificationTargetModelEnum), required: true },
    is_read: { type: Boolean, default: false },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: false },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

notificationSchema.virtual('notification_id').get(function () {
  return this._id;
});

notificationSchema.index({ recipient_id: 1, is_read: 1, created_at: -1 });

export const NotificationModel =
  (models.Notification as Model<INotification>) || model<INotification>('Notification', notificationSchema);
