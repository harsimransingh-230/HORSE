import CareRecord from '../models/CareRecord.js';
import Horse from '../models/Horse.js';

async function ownsHorse(horseId, ownerId) {
  return Horse.exists({ _id: horseId, owner: ownerId });
}

export async function listCareRecords(req, res, next) {
  try {
    const records = await CareRecord.find({ owner: req.user._id })
      .populate('horse', 'name breed')
      .sort({ date: -1 });
    res.json({ records });
  } catch (error) { next(error); }
}

export async function createCareRecord(req, res, next) {
  try {
    const { horse, title, date } = req.body;
    if (!horse || !title?.trim() || !date) {
      return res.status(400).json({ message: 'Horse, title and date are required.' });
    }
    if (!(await ownsHorse(horse, req.user._id))) {
      return res.status(404).json({ message: 'Horse not found.' });
    }
    const record = await CareRecord.create({ ...req.body, owner: req.user._id });
    await record.populate('horse', 'name breed');
    res.status(201).json({ record });
  } catch (error) { next(error); }
}

export async function updateCareRecord(req, res, next) {
  try {
    if (req.body.horse && !(await ownsHorse(req.body.horse, req.user._id))) {
      return res.status(404).json({ message: 'Horse not found.' });
    }
    const updates = { ...req.body };
    delete updates.owner; delete updates._id;
    const record = await CareRecord.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id }, updates,
      { new: true, runValidators: true }
    ).populate('horse', 'name breed');
    if (!record) return res.status(404).json({ message: 'Care record not found.' });
    res.json({ record });
  } catch (error) { next(error); }
}

export async function deleteCareRecord(req, res, next) {
  try {
    const record = await CareRecord.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!record) return res.status(404).json({ message: 'Care record not found.' });
    res.json({ message: 'Care record deleted successfully.' });
  } catch (error) { next(error); }
}
