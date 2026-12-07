import { DBRepository } from './db.repository.js';
import { CommentModel, type IComment } from '../models/comment.model.js';

export class CommentRepository extends DBRepository<IComment> {
  constructor() {
    super(CommentModel);
  }

  deleteById(id: string) {
    return this.model.deleteOne({ _id: id });
  }

  deleteByPost(postId: string) {
    return this.model.deleteMany({ post: postId });
  }
}
