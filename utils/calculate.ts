export const rules = {
  rent: 0.3,
  food: 0.2,
  savings: 0.2,
  transport: 0.1,
  misc: 0.1,
  fun: 0.1,
};

export function calculateBudget(income: number) {
  const result: Record<string, number> = {};

  for (const key in rules) {
    result[key] = income * rules[key];
  }

  return result;
}
