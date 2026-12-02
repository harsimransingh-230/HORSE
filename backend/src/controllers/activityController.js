import Horse from '../models/Horse.js';
import HorseActivity from '../models/HorseActivity.js';

export async function listActivities(req, res, next) {
  try {
    const activities = await HorseActivity.find({ owner: req.user._id }).populate('horse', 'name').sort({ startedAt: -1 }).limit(100);
    res.json({ activities });
  } catch (error) { next(error); }
}

export async function createActivity(req, res, next) {
  try {
    const { horse, startedAt, endedAt, durationSeconds, distanceMeters, averageSpeedKph, maxSpeedKph, route } = req.body;
    if (!horse || !startedAt || !endedAt || !Array.isArray(route) || route.length < 2) {
      return res.status(400).json({ message: 'A horse, start and end time, and at least two GPS points are required.' });
    }
    if (route.length > 5000) return res.status(400).json({ message: 'The route contains too many GPS points.' });
    const horseExists = await Horse.exists({ _id: horse, owner: req.user._id });
    if (!horseExists) return res.status(404).json({ message: 'Horse not found.' });

    const activity = await HorseActivity.create({
      owner: req.user._id, horse, startedAt, endedAt, durationSeconds, distanceMeters,
      averageSpeedKph, maxSpeedKph,
      route: route.map((point) => ({ latitude: point.latitude, longitude: point.longitude, altitude: point.altitude, speed: point.speed, accuracy: point.accuracy, timestamp: point.timestamp }))
    });
    await activity.populate('horse', 'name');
    res.status(201).json({ activity });
  } catch (error) { next(error); }
}

export async function deleteActivity(req, res, next) {
  try {
    const activity = await HorseActivity.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!activity) return res.status(404).json({ message: 'Activity not found.' });
    res.json({ message: 'Activity deleted.' });
  } catch (error) { next(error); }
}
