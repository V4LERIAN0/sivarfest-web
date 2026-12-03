import type { CategoryResponse } from "@/features/categories/categories.types";

const divisions = [
  {
    capacity: 4,
    lift: ["08:00", "08:15", "08:30"],
    amrap: ["11:00", "11:15", "11:30"],
  },
  {
    capacity: 3,
    lift: ["09:00", "09:15", "09:30", "09:45"],
    amrap: ["11:45", "12:00", "12:15", "12:30"],
  },
  { capacity: 2, lift: ["10:00"], amrap: ["13:30"] },
  { capacity: 4, lift: ["10:15", "10:30"], amrap: ["13:45", "14:00"] },
];

export function referenceSchedule(
  category: Pick<CategoryResponse, "divisionLabel" | "genderClassification">,
  wod: string,
) {
  const index =
    (category.divisionLabel === "RX" ? 2 : 0) +
    (category.genderClassification === "FEMALE" ? 0 : 1);
  const { capacity, lift, amrap } = divisions[index];
  const times = wod === "2" ? amrap : lift;
  return { start: "2026-12-05T" + times[0], capacity, times };
}
