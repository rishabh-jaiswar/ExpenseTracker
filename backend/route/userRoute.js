import express from 'express';
import {
  getCurrentUser,
  loginUser,
  registerUser,
  updateCurrentUser,
} from '../controller/userController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const userRouter = express.Router();

userRouter.post('/register', registerUser);
userRouter.post('/login', loginUser);
userRouter.get('/me', authMiddleware, getCurrentUser);
userRouter.patch('/me', authMiddleware, updateCurrentUser);

export default userRouter;
