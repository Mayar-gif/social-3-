import { Schema, model, models, type Model, type Types } from 'mongoose';
import { GenderEnum, ProviderEnum, RoleEnum } from '../../common/enums/user.enums.js';

export interface IUser {
  firstName: string;
  lastName: string;
  email: string;
  password?: string;
  gender?: GenderEnum;
  phone?: string;
  bio?: string;
  profilePicture?: string;
  role: RoleEnum;
  provider: ProviderEnum;
  confirmedAt?: Date;
  credentialsChangedAt?: Date;
  isPrivate: boolean;
  followers: Types.ObjectId[];
  following: Types.ObjectId[];
  followRequests: Types.ObjectId[];
  createdAt?: Date;
  updatedAt?: Date;
}

const userSchema = new Schema<IUser>(
  {
    firstName: { type: String, required: true, trim: true, minlength: 2, maxlength: 25 },
    lastName: { type: String, required: true, trim: true, minlength: 2, maxlength: 25 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: {
      type: String,
      select: false,
      required: function (this: IUser) {
        return this.provider === ProviderEnum.system;
      },
    },
    gender: { type: String, enum: Object.values(GenderEnum) },
    phone: { type: String },
    bio: { type: String, maxlength: 200 },
    profilePicture: { type: String },
    role: { type: String, enum: Object.values(RoleEnum), default: RoleEnum.user },
    provider: { type: String, enum: Object.values(ProviderEnum), default: ProviderEnum.system },
    confirmedAt: { type: Date },
    credentialsChangedAt: { type: Date },
    isPrivate: { type: Boolean, default: false },
    followers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    following: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    followRequests: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true },
);

userSchema.index({ firstName: 1, lastName: 1 });

export const UserModel = (models.User as Model<IUser>) || model<IUser>('User', userSchema);
