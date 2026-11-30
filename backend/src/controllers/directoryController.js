import User from '../models/User.js';
export async function listVets(req, res, next) {
  try {
    const vets = await User.find({ role: 'VET', isActive: true }).select('name email phone clinicName').sort({ name: 1 });
    res.json({ vets });
  } catch (error) { next(error); }
}
