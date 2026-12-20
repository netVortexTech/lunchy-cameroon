/** Deployment-wide constants. Change these to re-brand or move the app to another country. */
export const BRAND = {
  /** Shown next to the logo and in the footer. */
  name: 'betPawa',
  logo: '/betpawa-logo.svg',
  credit: 'Steward',
} as const;

/**
 * Every date in the app (today, tomorrow, the night-shift rollover) is computed in this
 * time zone, whatever the device is set to. Cameroon is on West Africa Time (UTC+1, no DST).
 * Keep in sync with `app_timezone()` in the database and APP_TIMEZONE in the Edge Function.
 */
export const APP_TIMEZONE = 'Africa/Douala';
