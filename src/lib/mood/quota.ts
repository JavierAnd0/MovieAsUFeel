/** Whether a provider's error says a daily quota is used up, not a per-minute limit. */
export const isDailyQuota = (error: string) => /per[-_ ]?day|daily|credits/i.test(error);

/** How long to skip a model after a quota error: per-minute limits clear quickly, daily ones don't. */
export const quotaPauseMs = (error: string) => (isDailyQuota(error) ? 30 : 1) * 60 * 1000;
