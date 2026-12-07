import type { HydratedDocument } from 'mongoose';
import type { IUser } from '../../DB/models/user.model.js';

export const toPublicUser = (u: HydratedDocument<IUser>) => ({
  id: u._id,
  firstName: u.firstName,
  lastName: u.lastName,
  profilePicture: u.profilePicture,
  bio: u.bio,
  isPrivate: u.isPrivate,
  followersCount: u.followers.length,
  followingCount: u.following.length,
});

export const toOwnUser = (u: HydratedDocument<IUser>) => ({
  ...toPublicUser(u),
  email: u.email,
  phone: u.phone,
  gender: u.gender,
  role: u.role,
  provider: u.provider,
  createdAt: u.createdAt,
});
