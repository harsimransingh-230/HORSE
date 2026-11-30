import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    horse: { type: mongoose.Schema.Types.ObjectId, ref: 'Horse', required: true, index: true },
    assignedVet: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    title: { type: String, required: true, trim: true },
    type: { type: String, enum: ['Veterinarian', 'Farrier', 'Dental', 'Vaccination', 'Training', 'Other'], default: 'Other' },
    date: { type: Date, required: true },
    time: { type: String, default: '09:00' },
    location: { type: String, trim: true, default: '' },
    status: { type: String, enum: ['Scheduled', 'Completed', 'Cancelled'], default: 'Scheduled' },
    notes: { type: String, trim: true, default: '' },
    vetNotes: { type: String, trim: true, default: '' }
  },
  { timestamps: true }
);

export default mongoose.model('Appointment', appointmentSchema);
