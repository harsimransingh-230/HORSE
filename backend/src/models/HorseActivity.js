import mongoose from 'mongoose';

const routePointSchema = new mongoose.Schema({
  latitude: { type: Number, required: true },
  longitude: { type: Number, required: true },
  altitude: { type: Number, default: null },
  speed: { type: Number, default: null },
  accuracy: { type: Number, default: null },
  timestamp: { type: Date, required: true }
}, { _id: false });

const horseActivitySchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  horse: { type: mongoose.Schema.Types.ObjectId, ref: 'Horse', required: true, index: true },
  title: { type: String, trim: true, default: 'GPS ride' },
  startedAt: { type: Date, required: true },
  endedAt: { type: Date, required: true },
  durationSeconds: { type: Number, required: true, min: 0 },
  distanceMeters: { type: Number, required: true, min: 0 },
  averageSpeedKph: { type: Number, required: true, min: 0 },
  maxSpeedKph: { type: Number, required: true, min: 0 },
  route: { type: [routePointSchema], default: [] }
}, { timestamps: true });

horseActivitySchema.index({ owner: 1, startedAt: -1 });
export default mongoose.model('HorseActivity', horseActivitySchema);
