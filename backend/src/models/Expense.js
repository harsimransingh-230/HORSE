import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  horse: { type: mongoose.Schema.Types.ObjectId, ref: 'Horse', default: null, index: true },
  category: { type: String, enum: ['Feed', 'Veterinary', 'Medication', 'Equipment', 'Training', 'Boarding', 'Transport', 'Other'], default: 'Other' },
  description: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 0 },
  date: { type: Date, required: true },
  paymentStatus: { type: String, enum: ['Paid', 'Pending'], default: 'Paid' },
  vendor: { type: String, trim: true, default: '' },
  notes: { type: String, trim: true, default: '' }
}, { timestamps: true });
export default mongoose.model('Expense', schema);
