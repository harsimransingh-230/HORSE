import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  horse: { type: mongoose.Schema.Types.ObjectId, ref: 'Horse', required: true, index: true },
  foodName: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 0 },
  unit: { type: String, default: 'kg', trim: true },
  frequency: { type: String, enum: ['Once daily', 'Twice daily', 'Three times daily', 'Free choice', 'As advised'], default: 'Twice daily' },
  feedingTime: { type: String, default: '08:00' },
  startDate: { type: Date, default: Date.now },
  endDate: { type: Date, default: null },
  notes: { type: String, default: '', trim: true },
  active: { type: Boolean, default: true }
}, { timestamps: true });
export default mongoose.model('FeedingPlan', schema);
