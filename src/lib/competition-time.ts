export const competitionTimeZone = "America/El_Salvador";

// Spring stores a heat's scheduled time as local wall time, without an offset.
export function competitionDateTime(value: string) {
  const withOffset = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value);
  return new Date(withOffset ? value : value + "-06:00");
}
