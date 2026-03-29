export const rules = {
  rent: 0.3,
  food: 0.2,
  savings: 0.2,
  transport: 0.1,
  misc: 0.1,
  fun: 0.1,
};

export function calculateBudget(income: number) {
  const result: Record<keyof typeof rules, number> = {} as any;

  for (const key in rules) {
    const typedKey = key as keyof typeof rules;
    result[typedKey] = income * rules[typedKey];
  }

  return result;
}