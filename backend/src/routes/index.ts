import { Router } from 'express';
import authRoutes from './auth.routes';
import memberRoutes from './member.routes';
import categoryRoutes from './category.routes';
import paymentSourceRoutes from './paymentSource.routes';
import homeExpenseRoutes from './homeExpense.routes';
import personalExpenseRoutes from './personalExpense.routes';
import debtRoutes from './debt.routes';
import cashRoutes from './cash.routes';
import reportRoutes from './report.routes';
import adminRoutes from './admin.routes';
import settingsRoutes from './settings.routes';
import notificationRoutes from './notification.routes';
import salaryRoutes from './salary.routes';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Family Expense Manager API is healthy',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/members', memberRoutes);
router.use('/categories', categoryRoutes);
router.use('/payment-sources', paymentSourceRoutes);
router.use('/home-expenses', homeExpenseRoutes);
router.use('/personal-expenses', personalExpenseRoutes);
router.use('/debts', debtRoutes);
router.use('/cash', cashRoutes);
router.use('/salaries', salaryRoutes);
router.use('/reports', reportRoutes);
router.use('/admin', adminRoutes);
router.use('/settings', settingsRoutes);
router.use('/notifications', notificationRoutes);

export default router;
