export function ageYearsFromBirthDate(
  birthDate: string,
  now: Date = new Date(),
): number {
  const [year, month, day] = birthDate.split("-").map(Number);
  if (!year || !month || !day) {
    return 0;
  }

  let age = now.getUTCFullYear() - year;
  const currentMonth = now.getUTCMonth() + 1;
  const currentDay = now.getUTCDate();
  if (
    currentMonth < month ||
    (currentMonth === month && currentDay < day)
  ) {
    age -= 1;
  }
  return Math.max(0, age);
}
