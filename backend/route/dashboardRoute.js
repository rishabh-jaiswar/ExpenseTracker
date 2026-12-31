import express from 'express';
import authMiddleware from '../middleware/authMiddleware.js';
import { getDashboardOverview } from '../controller/transactionController.js';
import { getDashboardSettings, updateDashboardSettings } from '../controller/dashboardSettingsController.js';

const dashboardRouter = express.Router();

dashboardRouter.use(authMiddleware);
dashboardRouter.get('/settings', getDashboardSettings);
dashboardRouter.patch('/settings', updateDashboardSettings);
dashboardRouter.get('/', getDashboardOverview);
dashboardRouter.get('/overview', getDashboardOverview);

export default dashboardRouter;
