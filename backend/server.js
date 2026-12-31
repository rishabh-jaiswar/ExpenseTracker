import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { connectDB } from './config/db.js';
import userRouter from './route/userRoute.js';
import transactionRouter from './route/transactionRoute.js';
import incomeRouter from './route/incomeRoute.js';
import expenseRouter from './route/expenseRoute.js';
import dashboardRouter from './route/dashboardRoute.js';

const app = express();
const port = Number(process.env.PORT) || 4000;
const allowedOrigins = process.env.CLIENT_ORIGIN
  ?.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({ origin: allowedOrigins?.length ? allowedOrigins : '*' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.send('API IS WORKING');
});

app.use('/api/user', userRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/income', incomeRouter);
app.use('/api/expense', expenseRouter);
app.use('/api', transactionRouter);

const startServer = async () => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured.');
  }
  await connectDB();
  app.listen(port, () => {
    console.log(`Server Started on http://localhost:${port}`);
  });
};

startServer().catch((error) => {
  console.error('Unable to start the server:', error);
  process.exitCode = 1;
});