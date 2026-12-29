import express from 'express';
import authMiddleware from '../middleware/authMiddleware.js';
import {
  createTransaction,
  deleteTransaction,
  exportTransactions,
  getTransactionOverview,
  listTransactions,
  updateTransaction,
} from '../controller/transactionController.js';

const incomeRouter = express.Router();
const incomeHandler = (handler) => (req, res) => handler(req, res, 'income');

incomeRouter.use(authMiddleware);
incomeRouter.get('/overview', incomeHandler(getTransactionOverview));
incomeRouter.get('/export', incomeHandler(exportTransactions));
incomeRouter.get('/', incomeHandler(listTransactions));
incomeRouter.post('/', incomeHandler(createTransaction));
incomeRouter.put('/:id', incomeHandler(updateTransaction));
incomeRouter.delete('/:id', incomeHandler(deleteTransaction));

export default incomeRouter;
