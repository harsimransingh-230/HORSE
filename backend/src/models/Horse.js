import mongoose from 'mongoose';

const horseSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    breed: { type: String, trim: true, default: 'Not specified' },
    sex: { type: String, enum: ['Mare', 'Stallion', 'Gelding', 'Filly', 'Colt', 'Unknown'], default: 'Unknown' },
    birthDate: { type: Date, default: null },
    color: { type: String, trim: true, default: '' },
    weightKg: { type: Number, min: 0, default: null },
    photoUrl: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, default: '' }
  },
  { timestamps: true }
);

export default mongoose.model('Horse', horseSchema);
