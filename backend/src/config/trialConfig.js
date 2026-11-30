/**
 * 3-Month Trial Configuration
 * ============================
 * During the active 3-month trial period, all authorized users have
 * UNLIMITED research creation quotas. Users can create multiple research
 * documents consecutively without any artificial daily or monthly limits.
 *
 * Configurable via environment variables or sensible defaults:
 * - TRIAL_START_DATE: Defaults to deployment date (2026-10-09)
 * - TRIAL_DURATION_DAYS: Defaults to 90 days (approx. 3 calendar months)
 * - TRIAL_END_DATE: Defaults to start date + 90 days (2027-01-07)
 */

const DEFAULT_START_DATE = '2026-10-09T00:00:00.000Z';
const DEFAULT_DURATION_DAYS = 90;

function parseDate(dateStr, fallback) {
  if (!dateStr) return fallback;
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? fallback : d;
}

const trialStartDate = parseDate(
  process.env.TRIAL_START_DATE,
  new Date(DEFAULT_START_DATE)
);

const trialDurationDays = process.env.TRIAL_DURATION_DAYS
  ? parseInt(process.env.TRIAL_DURATION_DAYS, 10)
  : DEFAULT_DURATION_DAYS;

const defaultEndDate = new Date(trialStartDate.getTime() + trialDurationDays * 24 * 60 * 60 * 1000);

const trialEndDate = parseDate(
  process.env.TRIAL_END_DATE,
  defaultEndDate
);

/**
 * Returns whether the 3-month trial is currently active.
 * @param {Date} [now] - Optional reference date (defaults to current time)
 * @returns {boolean}
 */
function isTrialActive(now = new Date()) {
  const currentTime = now.getTime();
  return currentTime >= trialStartDate.getTime() && currentTime <= trialEndDate.getTime();
}

/**
 * Returns trial metadata for system inspection and admin reporting.
 */
function getTrialInfo() {
  const now = new Date();
  const active = isTrialActive(now);
  const remainingMs = Math.max(0, trialEndDate.getTime() - now.getTime());
  const remainingDays = Math.ceil(remainingMs / (24 * 60 * 60 * 1000));

  return {
    active,
    name: '3-Month Unlimited Research Trial',
    startDate: trialStartDate.toISOString(),
    endDate: trialEndDate.toISOString(),
    durationDays: trialDurationDays,
    remainingDays,
    unlimitedResearchCreation: active
  };
}

module.exports = {
  isTrialActive,
  getTrialInfo,
  trialStartDate,
  trialEndDate,
  trialDurationDays
};
