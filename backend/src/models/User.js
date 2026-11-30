import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['ADMIN', 'OWNER', 'VET'], default: 'OWNER', index: true },
    isActive: { type: Boolean, default: true, index: true },
    phone: { type: String, trim: true, default: '' },
    clinicName: { type: String, trim: true, default: '' }
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
