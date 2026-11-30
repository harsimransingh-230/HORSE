import Appointment from '../models/Appointment.js';
import Horse from '../models/Horse.js';
import User from '../models/User.js';

export async function listAppointments(req, res, next) {
  try {
    const appointments = await Appointment.find({ owner: req.user._id })
      .populate('horse', 'name breed')
      .populate('assignedVet', 'name email clinicName')
      .sort({ date: 1, time: 1 });
    res.json({ appointments });
  } catch (error) { next(error); }
}

export async function createAppointment(req, res, next) {
  try {
    const { horse, title, date } = req.body;
    if (!horse || !title?.trim() || !date) {
      return res.status(400).json({ message: 'Horse, title and date are required.' });
    }
    const horseExists = await Horse.exists({ _id: horse, owner: req.user._id });
    if (!horseExists) return res.status(404).json({ message: 'Horse not found.' });
    if (req.body.assignedVet) {
      const vetExists = await User.exists({ _id: req.body.assignedVet, role: 'VET', isActive: true });
      if (!vetExists) return res.status(400).json({ message: 'Select an active veterinarian account.' });
    }
    const payload = {};
    ['horse', 'title', 'type', 'date', 'time', 'location', 'status', 'notes', 'assignedVet'].forEach((key) => {
      if (req.body[key] !== undefined) payload[key] = req.body[key];
    });
    const appointment = await Appointment.create({ ...payload, owner: req.user._id });
    await appointment.populate([{ path: 'horse', select: 'name breed' }, { path: 'assignedVet', select: 'name email clinicName' }]);
    res.status(201).json({ appointment });
  } catch (error) { next(error); }
}

export async function updateAppointment(req, res, next) {
  try {
    if (req.body.horse) {
      const horseExists = await Horse.exists({ _id: req.body.horse, owner: req.user._id });
      if (!horseExists) return res.status(404).json({ message: 'Horse not found.' });
    }
    if (req.body.assignedVet) {
      const vetExists = await User.exists({ _id: req.body.assignedVet, role: 'VET', isActive: true });
      if (!vetExists) return res.status(400).json({ message: 'Select an active veterinarian account.' });
    }
    const updates = { ...req.body };
    delete updates.owner; delete updates._id; delete updates.vetNotes;
    if (updates.assignedVet === '') updates.assignedVet = null;
    const appointment = await Appointment.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id }, updates,
      { new: true, runValidators: true }
    ).populate('horse', 'name breed').populate('assignedVet', 'name email clinicName');
    if (!appointment) return res.status(404).json({ message: 'Appointment not found.' });
    res.json({ appointment });
  } catch (error) { next(error); }
}

export async function deleteAppointment(req, res, next) {
  try {
    const appointment = await Appointment.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!appointment) return res.status(404).json({ message: 'Appointment not found.' });
    res.json({ message: 'Appointment deleted successfully.' });
  } catch (error) { next(error); }
}
