import Horse from '../models/Horse.js';

export async function listHorses(req, res, next) {
  try {
    const horses = await Horse.find({ owner: req.user._id }).sort({ createdAt: -1 });
    res.json({ horses });
  } catch (error) { next(error); }
}

export async function createHorse(req, res, next) {
  try {
    const { name } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: 'Horse name is required.' });
    const horse = await Horse.create({ ...req.body, owner: req.user._id });
    res.status(201).json({ horse });
  } catch (error) { next(error); }
}

export async function updateHorse(req, res, next) {
  try {
    const updates = { ...req.body };
    delete updates.owner; delete updates._id;
    const horse = await Horse.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id }, updates,
      { new: true, runValidators: true }
    );
    if (!horse) return res.status(404).json({ message: 'Horse not found.' });
    res.json({ horse });
  } catch (error) { next(error); }
}

export async function deleteHorse(req, res, next) {
  try {
    const horse = await Horse.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!horse) return res.status(404).json({ message: 'Horse not found.' });
    res.json({ message: 'Horse deleted successfully.' });
  } catch (error) { next(error); }
}
