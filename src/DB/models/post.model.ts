import { Schema, model, models, type Model, type Types } from 'mongoose';

export interface IPost {
  content?: string;
  attachments: string[];
  assetFolderId: string;
  createdBy: Types.ObjectId;
  likes: Types.ObjectId[];
  createdAt?: Date;
  updatedAt?: Date;
}

const postSchema = new Schema<IPost>(
  {
    content: { type: String, trim: true, maxlength: 5000 },
    attachments: { type: [String], default: [] },
    assetFolderId: { type: String, required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    likes: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true },
);

postSchema.index({ createdBy: 1, createdAt: -1 });

postSchema.pre('validate', function () {
  if (!this.content && !this.attachments.length) {
    throw new Error('Post must have content or at least one attachment');
  }
});

export const PostModel = (models.Post as Model<IPost>) || model<IPost>('Post', postSchema);
