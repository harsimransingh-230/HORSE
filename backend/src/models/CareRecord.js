import mongoose from 'mongoose';

const careRecordSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    horse: { type: mongoose.Schema.Types.ObjectId, ref: 'Horse', required: true, index: true },
    type: { type: String, enum: ['Vaccination', 'Medication', 'Vet check', 'Dental', 'Farrier', 'Deworming', 'Other'], default: 'Other' },
    title: { type: String, required: true, trim: true },
    date: { type: Date, required: true },
    nextDueDate: { type: Date, default: null },
    provider: { type: String, trim: true, default: '' },
    cost: { type: Number, min: 0, default: 0 },
    notes: { type: String, trim: true, default: '' }
  },
  { timestamps: true }
);

export default mongoose.model('CareRecord', careRecordSchema);
