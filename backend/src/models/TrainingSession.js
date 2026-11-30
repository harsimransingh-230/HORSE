import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  horse: { type: mongoose.Schema.Types.ObjectId, ref: 'Horse', required: true, index: true },
  activity: { type: String, required: true, trim: true },
  date: { type: Date, required: true },
  durationMinutes: { type: Number, min: 0, default: 30 },
  intensity: { type: String, enum: ['Light', 'Moderate', 'Intense'], default: 'Moderate' },
  distanceKm: { type: Number, min: 0, default: 0 },
  trainer: { type: String, trim: true, default: '' },
  notes: { type: String, trim: true, default: '' }
}, { timestamps: true });
export default mongoose.model('TrainingSession', schema);
