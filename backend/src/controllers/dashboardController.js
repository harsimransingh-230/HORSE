import Horse from '../models/Horse.js';
import CareRecord from '../models/CareRecord.js';
import Appointment from '../models/Appointment.js';

export async function getDashboard(req, res, next) {
  try {
    const owner = req.user._id;
    const now = new Date();
    const soon = new Date();
    soon.setDate(soon.getDate() + 7);

    const [horseCount, careCount, upcomingCount, upcomingAppointments, recentCare, dueCare] = await Promise.all([
      Horse.countDocuments({ owner }),
      CareRecord.countDocuments({ owner }),
      Appointment.countDocuments({ owner, status: 'Scheduled', date: { $gte: now } }),
      Appointment.find({ owner, status: 'Scheduled', date: { $gte: now } })
        .populate('horse', 'name').sort({ date: 1, time: 1 }).limit(4),
      CareRecord.find({ owner }).populate('horse', 'name').sort({ date: -1 }).limit(5),
      CareRecord.find({ owner, nextDueDate: { $gte: now, $lte: soon } })
        .populate('horse', 'name').sort({ nextDueDate: 1 }).limit(5)
    ]);

    res.json({
      stats: { horseCount, careCount, upcomingCount },
      upcomingAppointments,
      recentCare,
      dueCare
    });
  } catch (error) { next(error); }
}
