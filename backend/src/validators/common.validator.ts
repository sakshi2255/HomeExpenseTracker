import { z } from 'zod';

export const positiveIntId = (msg = 'Valid positive integer ID is required') =>
  z.preprocess(
    (v) => (typeof v === 'string' && v.trim() !== '' ? Number(v) : v),
    z.number({ invalid_type_error: msg }).int(msg).positive(msg),
  );

export const optionalPositiveIntId = () =>
  z.preprocess(
    (v) =>
      v === '' || v === null || v === undefined
        ? undefined
        : typeof v === 'string'
          ? Number(v)
          : v,
    z.number().int().positive().optional(),
  );

export const nullablePositiveIntId = () =>
  z.preprocess(
    (v) =>
      v === '' || v === undefined
        ? undefined
        : v === null
          ? null
          : typeof v === 'string'
            ? Number(v)
            : v,
    z.number().int().positive().nullable().optional(),
  );

export const idParamSchema = z.object({
  id: positiveIntId('Invalid numeric identifier'),
});
