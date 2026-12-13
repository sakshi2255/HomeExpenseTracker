import request from 'supertest';
import { EntryMode, RoleCode, UserStatus } from '@prisma/client';
import { app } from '../../src/app';
import { prisma } from '../../src/database/prisma';
import { signAccessToken } from '../../src/utils/crypto';

describe('API Integration & Security Tests (Supertest)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('GET /api/health returns 200 OK', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('GET /api/docs.json serves valid OpenAPI 3 specification', async () => {
    const res = await request(app).get('/api/docs.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.3');
    expect(res.body.info.title).toBe('Family Expense Manager API');
  });

  it('rejects unauthenticated access to protected endpoints with 401', async () => {
    const res = await request(app).get('/api/home-expenses');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('MISSING_TOKEN');
  });

  it('validates login payloads with 422 before DB lookup', async () => {
    const res = await request(app).post('/api/auth/pin-login').send({
      userId: 'not-an-int',
      pin: '12',
    });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('blocks FAMILY_MEMBER from accessing /api/admin/activity-logs with 403', async () => {
    const memberId = 1;
    const householdId = 10;
    const sessionId = 100;

    jest.spyOn(prisma.loginSession, 'findFirst').mockResolvedValue({
      id: sessionId,
      householdId,
      userId: memberId,
      authMethod: 'PIN',
      deviceInfo: null,
      ipAddress: null,
      isActive: true,
      lastActivityAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
      createdAt: new Date(),
    });
    jest.spyOn(prisma.loginSession, 'update').mockResolvedValue({} as never);
    jest.spyOn(prisma.user, 'findFirst').mockResolvedValue({
      id: memberId,
      householdId,
      status: UserStatus.ACTIVE,
      role: {
        code: RoleCode.FAMILY_MEMBER,
        rolePermissions: [],
      },
      userPermissions: [],
    } as never);

    const token = signAccessToken({
      sub: String(memberId),
      householdId,
      role: RoleCode.FAMILY_MEMBER,
      sessionId,
      accountOwnerId: memberId,
      entryMode: EntryMode.SELF,
    });

    const res = await request(app)
      .get('/api/admin/activity-logs')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('INSUFFICIENT_ROLE');
  });

  it('blocks negative expense amount with 422 validation error', async () => {
    const memberId = 1;
    const householdId = 10;
    const sessionId = 100;

    jest.spyOn(prisma.loginSession, 'findFirst').mockResolvedValue({
      id: sessionId,
      householdId,
      userId: memberId,
      authMethod: 'PIN',
      deviceInfo: null,
      ipAddress: null,
      isActive: true,
      lastActivityAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
      createdAt: new Date(),
    });
    jest.spyOn(prisma.loginSession, 'update').mockResolvedValue({} as never);
    jest.spyOn(prisma.user, 'findFirst').mockResolvedValue({
      id: memberId,
      householdId,
      status: UserStatus.ACTIVE,
      role: {
        code: RoleCode.FAMILY_MEMBER,
        rolePermissions: [{ permission: { code: 'home_expenses:write' } }],
      },
      userPermissions: [],
    } as never);

    const token = signAccessToken({
      sub: String(memberId),
      householdId,
      role: RoleCode.FAMILY_MEMBER,
      sessionId,
      accountOwnerId: memberId,
      entryMode: EntryMode.SELF,
    });

    const res = await request(app)
      .post('/api/home-expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        categoryId: 3,
        paymentMethod: 'CASH',
        amount: -100,
        description: 'Invalid negative',
        expenseDate: '2026-12-10',
      });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('validates verify-family requires 4-digit PIN and returns 422 on invalid PIN format', async () => {
    const res = await request(app).post('/api/auth/verify-family').send({
      familyName: 'Shah Family',
      familyPin: '12',
    });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('GET /api/auth/profiles returns empty list without unlocked householdId (hiding admin tiles)', async () => {
    const res = await request(app).get('/api/auth/profiles');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });

  it('validates family-login requires numeric userId and 4-digit familyPin', async () => {
    const res = await request(app).post('/api/auth/family-login').send({
      userId: 'abc',
      familyPin: '12',
    });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
