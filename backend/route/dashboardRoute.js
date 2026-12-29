import express from 'express';
import authMiddleware from '../middleware/authMiddleware.js';
import { getDashboardOverview } from '../controller/transactionController.js';

const dashboardRouter = express.Router();

dashboardRouter.use(authMiddleware);
dashboardRouter.get('/', getDashboardOverview);
dashboardRouter.get('/overview', getDashboardOverview);

export default dashboardRouter;
