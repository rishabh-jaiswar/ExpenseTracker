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

const expenseRouter = express.Router();
const expenseHandler = (handler) => (req, res) => handler(req, res, 'expense');

expenseRouter.use(authMiddleware);
expenseRouter.get('/overview', expenseHandler(getTransactionOverview));
expenseRouter.get('/export', expenseHandler(exportTransactions));
expenseRouter.get('/', expenseHandler(listTransactions));
expenseRouter.post('/', expenseHandler(createTransaction));
expenseRouter.put('/:id', expenseHandler(updateTransaction));
expenseRouter.delete('/:id', expenseHandler(deleteTransaction));

export default expenseRouter;
