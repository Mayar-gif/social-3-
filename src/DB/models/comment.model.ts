import { Schema, model, models, type Model, type Types } from 'mongoose';

export interface IComment {
  content: string;
  post: Types.ObjectId;
  createdBy: Types.ObjectId;
  parentComment?: Types.ObjectId;
  likes: Types.ObjectId[];
  createdAt?: Date;
  updatedAt?: Date;
}

const commentSchema = new Schema<IComment>(
  {
    content: { type: String, required: true, trim: true, minlength: 1, maxlength: 1000 },
    post: { type: Schema.Types.ObjectId, ref: 'Post', required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    parentComment: { type: Schema.Types.ObjectId, ref: 'Comment' },
    likes: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true },
);

commentSchema.index({ post: 1, createdAt: -1 });
commentSchema.index({ parentComment: 1, createdAt: -1 });

export const CommentModel = (models.Comment as Model<IComment>) || model<IComment>('Comment', commentSchema);
