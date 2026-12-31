import mongoose from 'mongoose';

const categoryBudgetSchema = new mongoose.Schema({
  category: { type: String, required: true, trim: true, maxlength: 80 },
  amount: { type: Number, required: true, min: 0.01 },
});

const savingsContributionSchema = new mongoose.Schema({
  amount: { type: Number, required: true, min: 0.01 },
  savedAt: { type: Date, required: true, default: Date.now },
}, { _id: false });

const savingsGoalSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  targetAmount: { type: Number, required: true, min: 0.01 },
  savedAmount: { type: Number, required: true, min: 0, default: 0 },
  contributions: { type: [savingsContributionSchema], default: [] },
});

const recurringPaymentRecordSchema = new mongoose.Schema({
  dueDate: { type: Date, required: true },
  paidAt: { type: Date, required: true },
  amount: { type: Number, required: true, min: 0.01 },
}, { _id: false });

const recurringPaymentSchema = new mongoose.Schema({
  description: { type: String, required: true, trim: true, maxlength: 120 },
  category: { type: String, required: true, trim: true, maxlength: 80 },
  amount: { type: Number, required: true, min: 0.01 },
  nextDueDate: { type: Date, required: true },
  frequency: { type: String, enum: ['weekly', 'monthly', 'yearly'], required: true },
  billingDay: { type: Number, min: 1, max: 31 },
  paymentHistory: { type: [recurringPaymentRecordSchema], default: [] },
});

const dashboardSettingsSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'user',
    required: true,
    unique: true,
    index: true,
  },
  monthlyBudget: { type: Number, min: 0, default: 0 },
  categoryBudgets: { type: [categoryBudgetSchema], default: [] },
  savingsGoals: { type: [savingsGoalSchema], default: [] },
  recurringPayments: { type: [recurringPaymentSchema], default: [] },
}, { timestamps: true });

const DashboardSettings = mongoose.models.DashboardSettings
  || mongoose.model('DashboardSettings', dashboardSettingsSchema);

export default DashboardSettings;
