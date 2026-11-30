import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true },
  category: { type: String, enum: ['Feed', 'Medicine', 'Equipment', 'Grooming', 'Bedding', 'Other'], default: 'Other' },
  quantity: { type: Number, required: true, min: 0, default: 0 },
  unit: { type: String, trim: true, default: 'units' },
  reorderLevel: { type: Number, min: 0, default: 1 },
  supplier: { type: String, trim: true, default: '' },
  costPerUnit: { type: Number, min: 0, default: 0 },
  expiryDate: { type: Date, default: null },
  notes: { type: String, trim: true, default: '' }
}, { timestamps: true });
schema.virtual('lowStock').get(function () { return this.quantity <= this.reorderLevel; });
export default mongoose.model('InventoryItem', schema);
