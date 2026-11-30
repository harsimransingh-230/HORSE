import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import Horse from './models/Horse.js';
import CareRecord from './models/CareRecord.js';
import Appointment from './models/Appointment.js';
import FeedingPlan from './models/FeedingPlan.js';
import TrainingSession from './models/TrainingSession.js';
import Expense from './models/Expense.js';
import InventoryItem from './models/InventoryItem.js';

await connectDB();

// Backfill role fields for accounts created by the earlier single-owner version.
await User.updateMany({ role: { $nin: ['ADMIN', 'OWNER', 'VET'] } }, { $set: { role: 'OWNER' } });
await User.updateMany({ $or: [{ isActive: { $exists: false } }, { isActive: null }] }, { $set: { isActive: true } });

async function ensureUser({ name, email, password, role, clinicName = '' }) {
  let user = await User.findOne({ email }).select('+password');
  const passwordHash = await bcrypt.hash(password, 12);
  if (!user) {
    user = await User.create({ name, email, password: passwordHash, role, clinicName, isActive: true });
  } else {
    user.name = name;
    user.role = role;
    user.isActive = true;
    user.password = passwordHash;
    if (clinicName) user.clinicName = clinicName;
    await user.save();
  }
  return user;
}

const owner = await ensureUser({ name: 'Alex Morgan', email: 'demo@horsecare.com', password: 'HorseCare@123', role: 'OWNER' });
const admin = await ensureUser({ name: 'Horse Haven Admin', email: 'admin@horsecare.com', password: 'HorseAdmin@123', role: 'ADMIN' });
const vet = await ensureUser({ name: 'Dr. Emma Reed', email: 'vet@horsecare.com', password: 'HorseVet@123', role: 'VET', clinicName: 'Green Valley Equine Clinic' });

let horses = await Horse.find({ owner: owner._id });
if (!horses.length) {
  horses = await Horse.insertMany([
    { owner: owner._id, name: 'Willow', breed: 'Arabian', sex: 'Mare', color: 'Chestnut', weightKg: 430, notes: 'Gentle and energetic. Prefers morning exercise.' },
    { owner: owner._id, name: 'Atlas', breed: 'Thoroughbred', sex: 'Gelding', color: 'Bay', weightKg: 510, notes: 'Keep an eye on hydration after training.' },
    { owner: owner._id, name: 'Clover', breed: 'Quarter Horse', sex: 'Mare', color: 'Palomino', weightKg: 470, notes: 'Enjoys trail rides.' }
  ]);
}

const today = new Date();
const ago = (days) => new Date(today.getTime() - days * 86400000);
const future = (days) => new Date(today.getTime() + days * 86400000);

if (!(await CareRecord.exists({ owner: owner._id }))) {
  await CareRecord.insertMany([
    { owner: owner._id, horse: horses[0]._id, type: 'Vaccination', title: 'Annual flu vaccination', date: ago(18), nextDueDate: future(165), provider: 'Dr. Emma Reed', cost: 65, notes: 'No adverse reaction.' },
    { owner: owner._id, horse: horses[1]._id, type: 'Farrier', title: 'Routine shoeing', date: ago(9), nextDueDate: future(19), provider: 'James Carter', cost: 90, notes: 'Hooves in good condition.' },
    { owner: owner._id, horse: horses[2]._id, type: 'Dental', title: 'Dental float', date: ago(35), nextDueDate: future(330), provider: 'Dr. Emma Reed', cost: 120, notes: 'Routine check completed.' }
  ]);
}

if (!(await Appointment.exists({ owner: owner._id }))) {
  await Appointment.insertMany([
    { owner: owner._id, horse: horses[0]._id, assignedVet: vet._id, title: 'Routine health check', type: 'Veterinarian', date: future(2), time: '10:30', location: 'Green Valley Equine Clinic', notes: 'Bring previous vaccination record.' },
    { owner: owner._id, horse: horses[1]._id, title: 'Hoof trimming', type: 'Farrier', date: future(5), time: '14:00', location: 'Stable yard' }
  ]);
}

if (!(await FeedingPlan.exists({ owner: owner._id }))) {
  await FeedingPlan.insertMany([
    { owner: owner._id, horse: horses[0]._id, foodName: 'Timothy hay', amount: 4, unit: 'kg', frequency: 'Twice daily', feedingTime: '07:30', notes: 'Split between morning and evening.' },
    { owner: owner._id, horse: horses[1]._id, foodName: 'Balanced performance feed', amount: 1.5, unit: 'kg', frequency: 'Twice daily', feedingTime: '08:00', notes: 'Adjust only with vet guidance.' }
  ]);
}

if (!(await TrainingSession.exists({ owner: owner._id }))) {
  await TrainingSession.insertMany([
    { owner: owner._id, horse: horses[0]._id, activity: 'Flatwork and walk practice', date: ago(1), durationMinutes: 35, intensity: 'Moderate', trainer: 'Sam Taylor', notes: 'Relaxed session with good focus.' },
    { owner: owner._id, horse: horses[2]._id, activity: 'Trail conditioning', date: ago(3), durationMinutes: 50, intensity: 'Light', distanceKm: 4.2, trainer: 'Alex Morgan' }
  ]);
}

if (!(await Expense.exists({ owner: owner._id }))) {
  await Expense.insertMany([
    { owner: owner._id, horse: horses[0]._id, category: 'Feed', description: 'Monthly hay delivery', amount: 2400, date: ago(4), paymentStatus: 'Paid', vendor: 'Meadow Feed Store' },
    { owner: owner._id, horse: horses[1]._id, category: 'Veterinary', description: 'Routine health check', amount: 1800, date: ago(18), paymentStatus: 'Paid', vendor: 'Green Valley Equine Clinic' },
    { owner: owner._id, category: 'Equipment', description: 'Stable grooming kit', amount: 950, date: ago(10), paymentStatus: 'Pending', vendor: 'Equine Essentials' }
  ]);
}

if (!(await InventoryItem.exists({ owner: owner._id }))) {
  await InventoryItem.insertMany([
    { owner: owner._id, name: 'Timothy hay bales', category: 'Feed', quantity: 8, unit: 'bales', reorderLevel: 4, supplier: 'Meadow Feed Store', costPerUnit: 300 },
    { owner: owner._id, name: 'Grooming brushes', category: 'Grooming', quantity: 2, unit: 'pieces', reorderLevel: 3, costPerUnit: 180 },
    { owner: owner._id, name: 'Electrolyte supplement', category: 'Medicine', quantity: 5, unit: 'packs', reorderLevel: 2, costPerUnit: 220 }
  ]);
}

console.log('Demo data is ready.');
console.log('OWNER: demo@horsecare.com / HorseCare@123');
console.log('ADMIN: admin@horsecare.com / HorseAdmin@123');
console.log('VET:   vet@horsecare.com / HorseVet@123');
console.log('Development only: change these passwords and rotate JWT_SECRET before deployment.');
await import('mongoose').then(({ default: mongoose }) => mongoose.disconnect());
