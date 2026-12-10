const SENSITIVE_KEYS = new Set([
  'password',
  'passwordHash',
  'pin',
  'pinHash',
  'familyPin',
  'familyPinHash',
  'newPin',
  'newPassword',
  'currentPassword',
  'refreshToken',
  'accessToken',
  'tokenHash',
  'cvv',
  'cardNumber',
  'upiPin',
]);

export function redactSensitiveData<T>(data: T): T {
  if (data === null || data === undefined) return data;
  if (Array.isArray(data)) {
    return data.map((item) => redactSensitiveData(item)) as unknown as T;
  }
  if (typeof data === 'object' && !(data instanceof Date)) {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.has(key)) {
        result[key] = '[REDACTED]';
      } else {
        result[key] = redactSensitiveData(value);
      }
    }
    return result as T;
  }
  return data;
}
