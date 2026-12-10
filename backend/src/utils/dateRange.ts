export type DatePreset = 'today' | 'this_week' | 'this_month' | 'previous_month' | 'this_year' | 'custom';

export interface DateRangeResult {
  startDate: Date;
  endDate: Date;
}

export function resolveDateRange(
  preset?: DatePreset | string,
  customStart?: string,
  customEnd?: string,
): DateRangeResult | undefined {
  const now = new Date();
  if (customStart || customEnd) {
    const startDate = customStart
      ? new Date(customStart)
      : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
    const endDate = customEnd ? new Date(customEnd) : new Date();
    if (!Number.isNaN(startDate.getTime()) && !Number.isNaN(endDate.getTime())) {
      // Ensure end of day if date-only string provided
      if (customEnd && customEnd.length <= 10) {
        endDate.setUTCHours(23, 59, 59, 999);
      }
      return { startDate, endDate };
    }
  }

  switch (preset) {
    case 'today': {
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0));
      const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999));
      return { startDate: start, endDate: end };
    }
    case 'this_week': {
      const day = now.getUTCDay();
      const diffToMonday = day === 0 ? 6 : day - 1;
      const start = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - diffToMonday, 0, 0, 0, 0),
      );
      const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999));
      return { startDate: start, endDate: end };
    }
    case 'this_month': {
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
      const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999));
      return { startDate: start, endDate: end };
    }
    case 'previous_month': {
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1, 0, 0, 0, 0));
      const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0, 23, 59, 59, 999));
      return { startDate: start, endDate: end };
    }
    case 'this_year': {
      const start = new Date(Date.UTC(now.getUTCFullYear(), 0, 1, 0, 0, 0, 0));
      const end = new Date(Date.UTC(now.getUTCFullYear(), 11, 31, 23, 59, 59, 999));
      return { startDate: start, endDate: end };
    }
    default:
      return undefined;
  }
}
