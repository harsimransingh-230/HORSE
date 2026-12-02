import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import horseRoutes from './routes/horseRoutes.js';
import careRoutes from './routes/careRoutes.js';
import appointmentRoutes from './routes/appointmentRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import feedingRoutes from './routes/feedingRoutes.js';
import trainingRoutes from './routes/trainingRoutes.js';
import expenseRoutes from './routes/expenseRoutes.js';
import inventoryRoutes from './routes/inventoryRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import vetRoutes from './routes/vetRoutes.js';
import directoryRoutes from './routes/directoryRoutes.js';
import reminderRoutes from './routes/reminderRoutes.js';
import assistantRoutes from './routes/assistantRoutes.js';
import activityRoutes from './routes/activityRoutes.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

const app = express();
const port = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Copy .env.example to .env and set a private secret.');
  process.exit(1);
}

// Development-friendly CORS. Restrict this to known origins before production deployment.
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((value) => value.trim());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') return callback(null, true);
    return callback(new Error('This origin is not allowed by CORS.'));
  },
  credentials: true
}));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => res.json({ success: true, message: 'Horse Care API is running.' }));
app.use('/api/auth', authRoutes);
app.use('/api/horses', horseRoutes);
app.use('/api/care-records', careRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/feeding-plans', feedingRoutes);
app.use('/api/training-sessions', trainingRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/vet', vetRoutes);
app.use('/api/directory', directoryRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/assistant', assistantRoutes);
app.use('/api/activities', activityRoutes);
app.use(notFound);
app.use(errorHandler);

connectDB()
  .then(() => app.listen(port, '0.0.0.0', () => console.log(`Horse Care API running at http://localhost:${port}`)))
  .catch((error) => {
    console.error('Failed to start API:', error.message);
    process.exit(1);
  });
