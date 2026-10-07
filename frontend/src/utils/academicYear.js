/**
 * Dynamic Academic Year Calculation
 * Beginning of academic year is September 1.
 * - Gregorian: Start year to end year (e.g. August 2026 -> 2025–2026, September 1, 2026 -> 2026–2027)
 * - Hijri: Calculated dynamically based on proper Gregorian-to-Hijri conversion.
 */

export function getHijriYear(date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { year: 'numeric' }).formatToParts(date);
    const yearPart = parts.find((p) => p.type === 'year');
    if (yearPart && yearPart.value) {
      return parseInt(yearPart.value, 10);
    }
  } catch (e) {
    // Fallback if calendar unavailable
  }
  // Astronomical approximation fallback:
  // Hijri epoch began 622 AD; Hijri year length is approx 354.367 days (0.970224 solar years)
  const gYear = date.getFullYear() + (date.getMonth() >= 8 ? 0.7 : 0.2);
  return Math.round((gYear - 622) * 1.030684);
}

export function calculateAcademicYears(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getFullYear();
  const month = d.getMonth(); // 0-based: 8 is September
  // Academic year begins September 1
  const startGregorian = month >= 8 ? year : year - 1;
  const endGregorian = startGregorian + 1;
  const gregorianYear = `${startGregorian}–${endGregorian}`;

  // Start date of this academic year: September 1 of start year
  const startHijri = getHijriYear(new Date(startGregorian, 8, 1));
  // End date of this academic year: August 31 of end year
  const endHijri = getHijriYear(new Date(endGregorian, 7, 31));
  const academicYear = startHijri === endHijri ? `${startHijri}–${startHijri + 1}هـ` : `${startHijri}–${endHijri}هـ`;

  return {
    gregorianYear,
    academicYear,
    startGregorian,
    endGregorian,
    startHijri,
    endHijri
  };
}
