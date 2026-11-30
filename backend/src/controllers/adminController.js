import User from '../models/User.js';
import Horse from '../models/Horse.js';
import CareRecord from '../models/CareRecord.js';
import Appointment from '../models/Appointment.js';
import Expense from '../models/Expense.js';
import InventoryItem from '../models/InventoryItem.js';

export async function overview(req, res, next) {
  try {
    const [users, owners, vets, admins, horses, careRecords, appointments, expenses, pendingAppointments] = await Promise.all([
      User.countDocuments(), User.countDocuments({ role: 'OWNER' }), User.countDocuments({ role: 'VET' }), User.countDocuments({ role: 'ADMIN' }),
      Horse.countDocuments(), CareRecord.countDocuments(), Appointment.countDocuments(), Expense.aggregate([{ $group: { _id: null, total: { $sum: '$amount' } } }]),
      Appointment.countDocuments({ status: 'Scheduled', date: { $gte: new Date() } })
    ]);
    const [recentUsers, recentAppointments, lowStockCount] = await Promise.all([
      User.find().select('name email role isActive createdAt').sort({ createdAt: -1 }).limit(6),
      Appointment.find().populate('horse', 'name').populate('owner', 'name').populate('assignedVet', 'name').sort({ date: -1 }).limit(6),
      InventoryItem.countDocuments({ $expr: { $lte: ['$quantity', '$reorderLevel'] } })
    ]);
    res.json({ stats: { users, owners, vets, admins, horses, careRecords, appointments, pendingAppointments, totalExpenses: expenses[0]?.total || 0, lowStockCount }, recentUsers, recentAppointments });
  } catch (error) { next(error); }
}

export async function listUsers(req, res, next) {
  try {
    const search = String(req.query.search || '').trim();
    const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const filter = search ? { $or: [{ name: new RegExp(safeSearch, 'i') }, { email: new RegExp(safeSearch, 'i') }] } : {};
    const users = await User.find(filter).select('name email role isActive phone clinicName createdAt').sort({ createdAt: -1 }).limit(200);
    res.json({ users });
  } catch (error) { next(error); }
}

export async function updateUser(req, res, next) {
  try {
    const { role, isActive } = req.body;
    if (req.params.id === String(req.user._id) && (role && role !== 'ADMIN' || isActive === false)) {
      return res.status(400).json({ message: 'You cannot remove your own admin access or deactivate your account.' });
    }
    const updates = {};
    if (role) {
      if (!['ADMIN', 'OWNER', 'VET'].includes(role)) return res.status(400).json({ message: 'Invalid role.' });
      updates.role = role;
    }
    if (typeof isActive === 'boolean') updates.isActive = isActive;
    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true })
      .select('name email role isActive phone clinicName createdAt');
    if (!user) return res.status(404).json({ message: 'User not found.' });
    res.json({ user });
  } catch (error) { next(error); }
}

export async function listHorses(req, res, next) {
  try {
    const horses = await Horse.find().populate('owner', 'name email').sort({ createdAt: -1 }).limit(300);
    res.json({ horses });
  } catch (error) { next(error); }
}

export async function listAppointments(req, res, next) {
  try {
    const appointments = await Appointment.find().populate('horse', 'name').populate('owner', 'name email').populate('assignedVet', 'name email').sort({ date: -1 }).limit(300);
    res.json({ appointments });
  } catch (error) { next(error); }
}
