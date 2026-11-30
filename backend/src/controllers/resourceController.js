import Horse from '../models/Horse.js';

export function makeResourceController(Model, { populateHorse = true, sort = { createdAt: -1 }, required = [] } = {}) {
  const populate = (query) => populateHorse ? query.populate('horse', 'name breed') : query;
  async function list(req, res, next) {
    try {
      const rows = await populate(Model.find({ owner: req.user._id }).sort(sort));
      res.json({ items: rows });
    } catch (error) { next(error); }
  }
  async function create(req, res, next) {
    try {
      for (const field of required) {
        if (req.body[field] === undefined || req.body[field] === null || String(req.body[field]).trim() === '') {
          return res.status(400).json({ message: `${field} is required.` });
        }
      }
      if (req.body.horse && !(await Horse.exists({ _id: req.body.horse, owner: req.user._id }))) {
        return res.status(404).json({ message: 'Horse not found in your stable.' });
      }
      const payload = { ...req.body, owner: req.user._id };
      delete payload._id;
      const item = await Model.create(payload);
      if (populateHorse) await item.populate('horse', 'name breed');
      res.status(201).json({ item });
    } catch (error) { next(error); }
  }
  async function update(req, res, next) {
    try {
      if (req.body.horse && !(await Horse.exists({ _id: req.body.horse, owner: req.user._id }))) {
        return res.status(404).json({ message: 'Horse not found in your stable.' });
      }
      const updates = { ...req.body };
      delete updates.owner; delete updates._id;
      const item = await Model.findOneAndUpdate({ _id: req.params.id, owner: req.user._id }, updates, { new: true, runValidators: true });
      if (!item) return res.status(404).json({ message: 'Record not found.' });
      if (populateHorse) await item.populate('horse', 'name breed');
      res.json({ item });
    } catch (error) { next(error); }
  }
  async function remove(req, res, next) {
    try {
      const item = await Model.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
      if (!item) return res.status(404).json({ message: 'Record not found.' });
      res.json({ message: 'Record deleted successfully.' });
    } catch (error) { next(error); }
  }
  return { list, create, update, remove };
}
