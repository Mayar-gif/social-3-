import { z } from 'zod';
import { objectId } from '../posts/post.validation.js';

export const postIdParamsSchema = z.object({ postId: objectId });

export const commentParamsSchema = z.object({ postId: objectId, id: objectId });

export const createCommentSchema = z.object({
  content: z.string().trim().min(1).max(1000),
});

export const updateCommentSchema = z.object({
  content: z.string().trim().min(1).max(1000),
});

export type CreateCommentDTO = z.infer<typeof createCommentSchema>;
export type UpdateCommentDTO = z.infer<typeof updateCommentSchema>;
