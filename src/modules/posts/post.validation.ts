import { Types } from 'mongoose';
import { z } from 'zod';

export const objectId = z.string().refine((value) => Types.ObjectId.isValid(value), 'Invalid id');

export const idParamsSchema = z.object({ id: objectId });

export const createPostSchema = z.object({
  content: z.string().trim().min(1).max(5000).optional(),
});

export const updatePostSchema = z.object({
  content: z.string().trim().min(1).max(5000),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type CreatePostDTO = z.infer<typeof createPostSchema>;
export type UpdatePostDTO = z.infer<typeof updatePostSchema>;
