import { Router } from 'express';
import * as cashController from '../controllers/cash.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requirePermissions } from '../middlewares/rbac.middleware';
import { validate } from '../middlewares/validate.middleware';
import { PERMISSION_CODES } from '../constants/permissions';
import {
  createCashTransactionSchema,
  createCashWalletSchema,
  createTransferSchema,
} from '../validators/debtCash.validator';

const router = Router();
router.use(authenticate);

router.get('/', requirePermissions(PERMISSION_CODES.CASH_READ), cashController.getCashOverview);
router.get('/balance', requirePermissions(PERMISSION_CODES.CASH_READ), cashController.getBalance);
router.get(
  '/transactions',
  requirePermissions(PERMISSION_CODES.CASH_READ),
  cashController.listTransactions,
);
router.post(
  '/wallets',
  requirePermissions(PERMISSION_CODES.CASH_WRITE),
  validate({ body: createCashWalletSchema }),
  cashController.createWallet,
);
router.post(
  '/transactions',
  requirePermissions(PERMISSION_CODES.CASH_WRITE),
  validate({ body: createCashTransactionSchema }),
  cashController.createTransaction,
);
router.post(
  '/transfers',
  requirePermissions(PERMISSION_CODES.CASH_WRITE),
  validate({ body: createTransferSchema }),
  cashController.createTransfer,
);

export default router;
