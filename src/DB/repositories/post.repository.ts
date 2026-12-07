import { DBRepository } from './db.repository.js';
import { PostModel, type IPost } from '../models/post.model.js';

export class PostRepository extends DBRepository<IPost> {
  constructor() {
    super(PostModel);
  }

  deleteById(id: string) {
    return this.model.deleteOne({ _id: id });
  }
}
