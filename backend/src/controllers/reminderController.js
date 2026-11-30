import CareRecord from '../models/CareRecord.js';
import Appointment from '../models/Appointment.js';
import InventoryItem from '../models/InventoryItem.js';

export async function listReminders(req, res, next) {
  try {
    const now = new Date();
    const horizon = new Date(); horizon.setDate(horizon.getDate() + 30);
    const [careDue, appointments, lowStock] = await Promise.all([
      CareRecord.find({ owner: req.user._id, nextDueDate: { $lte: horizon, $ne: null } }).populate('horse', 'name').sort({ nextDueDate: 1 }).limit(30),
      Appointment.find({ owner: req.user._id, status: 'Scheduled', date: { $gte: now, $lte: horizon } }).populate('horse', 'name').sort({ date: 1 }).limit(30),
      InventoryItem.find({ owner: req.user._id, $expr: { $lte: ['$quantity', '$reorderLevel'] } }).sort({ quantity: 1 }).limit(30)
    ]);
    const reminders = [
      ...careDue.map((item) => ({ id: `care-${item._id}`, kind: 'care', title: item.title, horse: item.horse?.name || 'Horse', dueDate: item.nextDueDate, overdue: new Date(item.nextDueDate) < now, detail: item.type })),
      ...appointments.map((item) => ({ id: `appointment-${item._id}`, kind: 'appointment', title: item.title, horse: item.horse?.name || 'Horse', dueDate: item.date, overdue: false, detail: item.type })),
      ...lowStock.map((item) => ({ id: `stock-${item._id}`, kind: 'inventory', title: `Restock ${item.name}`, horse: '', dueDate: null, overdue: true, detail: `${item.quantity} ${item.unit} left · reorder level ${item.reorderLevel}` }))
    ].sort((a, b) => (a.dueDate ? new Date(a.dueDate).getTime() : 0) - (b.dueDate ? new Date(b.dueDate).getTime() : 0));
    res.json({ reminders });
  } catch (error) { next(error); }
}
