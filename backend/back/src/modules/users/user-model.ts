import mongoose, { Schema, Document } from 'mongoose'

export type UserRole = 'employee' | 'agent' | 'admin'

export interface IUser {
  email: string
  name: string
  role: UserRole
  department?: string
  password: string
}

export interface IUserDocument extends IUser, Document {
  createdAt: Date
  updatedAt: Date
}

const UserSchema = new Schema<IUserDocument>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, enum: ['employee', 'agent', 'admin'], default: 'employee', required: true },
    department: { type: String, trim: true },
    password: { type: String, required: true, select: false },
  },
  { timestamps: true }
)

export const User = mongoose.model<IUserDocument>('User', UserSchema)
