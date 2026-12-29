import express from 'express';
import authMiddleware from '../middleware/authMiddleware.js';
import {
  createTransaction,
  deleteTransaction,
  exportTransactions,
  getDashboardOverview,
  listTransactions,
  updateTransaction,
} from '../controller/transactionController.js';

const transactionRouter = express.Router();

transactionRouter.use(authMiddleware);
transactionRouter.get('/dashboard/overview', getDashboardOverview);
transactionRouter.get('/transactions/export', (req, res) => exportTransactions(req, res));
transactionRouter.get('/transactions', (req, res) => listTransactions(req, res));
transactionRouter.post('/transactions', (req, res) => createTransaction(req, res));
transactionRouter.put('/transactions/:id', (req, res) => updateTransaction(req, res));
transactionRouter.delete('/transactions/:id', (req, res) => deleteTransaction(req, res));

export default transactionRouter;
