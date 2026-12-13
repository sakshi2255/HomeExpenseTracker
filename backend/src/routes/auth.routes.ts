import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { authRateLimiter } from '../middlewares/rateLimit.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  assistedAccessSchema,
  familyLoginSchema,
  passwordLoginSchema,
  pinLoginSchema,
  refreshTokenSchema,
  registerFamilySchema,
  registerMemberSchema,
  resetFamilyPinSchema,
  resetPinSchema,
  verifyFamilySchema,
} from '../validators/auth.validator';

const router = Router();

/**
 * @openapi
 * /auth/households:
 *   get:
 *     tags: [Authentication]
 *     summary: List registered families / households for login or member registration
 *     security: []
 */
router.get('/households', authController.getHouseholds);

/**
 * @openapi
 * /auth/profiles:
 *   get:
 *     tags: [Authentication]
 *     summary: List registered household member profile cards for login selection
 *     security: []
 *     responses:
 *       200:
 *         description: List of member profiles
 */
router.get('/profiles', authController.getProfiles);

/**
 * @openapi
 * /auth/register-family:
 *   post:
 *     tags: [Authentication]
 *     summary: Dynamically register a new Family/Household and its Administrator account
 *     security: []
 */
router.post(
  '/verify-family',
  authRateLimiter,
  validate({ body: verifyFamilySchema }),
  authController.verifyFamily,
);

router.post(
  '/register-family',
  authRateLimiter,
  validate({ body: registerFamilySchema }),
  authController.registerFamily,
);

/**
 * @openapi
 * /auth/register-member:
 *   post:
 *     tags: [Authentication]
 *     summary: Dynamically register a new Family Member into a registered Household
 *     security: []
 */
router.post(
  '/register-member',
  authRateLimiter,
  validate({ body: registerMemberSchema }),
  authController.registerMember,
);

/**
 * @openapi
 * /auth/login:
 *   post:
 *     tags: [Authentication]
 *     summary: Authenticate member with email or userId and password
 *     security: []
 */
router.post('/login', authRateLimiter, validate({ body: passwordLoginSchema }), authController.login);

/**
 * @openapi
 * /auth/pin-login:
 *   post:
 *     tags: [Authentication]
 *     summary: Authenticate member with 4 or 6 digit PIN
 *     security: []
 */
router.post('/pin-login', authRateLimiter, validate({ body: pinLoginSchema }), authController.pinLogin);
router.post('/family-login', authRateLimiter, validate({ body: familyLoginSchema }), authController.familyLogin);

/**
 * @openapi
 * /auth/refresh:
 *   post:
 *     tags: [Authentication]
 *     summary: Rotate refresh token and issue new access token
 *     security: []
 */
router.post('/refresh', authRateLimiter, validate({ body: refreshTokenSchema }), authController.refresh);

router.post('/logout', authenticate, authController.logout);
router.post('/assisted-access', authenticate, validate({ body: assistedAccessSchema }), authController.assistedAccess);
router.post('/end-assisted-access', authenticate, authController.endAssistedAccess);
router.post('/reset-pin', authenticate, validate({ body: resetPinSchema }), authController.resetPin);
router.post('/reset-family-pin', authenticate, validate({ body: resetFamilyPinSchema }), authController.resetFamilyPin);
router.get('/me', authenticate, authController.getMe);

export default router;
