import Appointment from '../models/Appointment.js';
import CareRecord from '../models/CareRecord.js';
import Horse from '../models/Horse.js';

export async function overview(req, res, next) {
  try {
    const assigned = { assignedVet: req.user._id };
    const [upcoming, completed, appointments, horseIds] = await Promise.all([
      Appointment.countDocuments({ ...assigned, status: 'Scheduled', date: { $gte: new Date() } }),
      Appointment.countDocuments({ ...assigned, status: 'Completed' }),
      Appointment.find(assigned).populate('horse', 'name breed').populate('owner', 'name email phone').sort({ date: 1 }).limit(8),
      Appointment.distinct('horse', assigned)
    ]);
    res.json({ stats: { upcoming, completed, assignedHorses: horseIds.length }, appointments });
  } catch (error) { next(error); }
}

export async function listAppointments(req, res, next) {
  try {
    const appointments = await Appointment.find({ assignedVet: req.user._id }).populate('horse', 'name breed weightKg').populate('owner', 'name email phone').sort({ date: 1 });
    res.json({ appointments });
  } catch (error) { next(error); }
}

export async function updateAppointment(req, res, next) {
  try {
    const updates = {};
    if (req.body.status) {
      if (!['Scheduled', 'Completed', 'Cancelled'].includes(req.body.status)) return res.status(400).json({ message: 'Invalid appointment status.' });
      updates.status = req.body.status;
    }
    if (typeof req.body.vetNotes === 'string') updates.vetNotes = req.body.vetNotes;
    const appointment = await Appointment.findOneAndUpdate({ _id: req.params.id, assignedVet: req.user._id }, updates, { new: true, runValidators: true })
      .populate('horse', 'name breed').populate('owner', 'name email phone');
    if (!appointment) return res.status(404).json({ message: 'Assigned appointment not found.' });
    res.json({ appointment });
  } catch (error) { next(error); }
}

export async function listHorses(req, res, next) {
  try {
    const horseIds = await Appointment.distinct('horse', { assignedVet: req.user._id });
    const horses = await Horse.find({ _id: { $in: horseIds } }).populate('owner', 'name email phone').sort({ name: 1 });
    res.json({ horses });
  } catch (error) { next(error); }
}

export async function horseRecords(req, res, next) {
  try {
    const horseIds = await Appointment.distinct('horse', { assignedVet: req.user._id });
    if (!horseIds.some((id) => String(id) === req.params.horseId)) return res.status(403).json({ message: 'You are not assigned to this horse.' });
    const records = await CareRecord.find({ horse: req.params.horseId }).populate('horse', 'name breed').sort({ date: -1 });
    res.json({ records });
  } catch (error) { next(error); }
}
