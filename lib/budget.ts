export type Category = {
  key: string;
  label: string;
  percentage: number;
};

export const categories: Category[] = [
  { key: "rent", label: "Rent", percentage: 0.3 },
  { key: "food", label: "Food", percentage: 0.2 },
  { key: "savings", label: "Savings", percentage: 0.2 },
  { key: "transport", label: "Transport", percentage: 0.1 },
  { key: "misc", label: "Misc", percentage: 0.1 },
  { key: "fun", label: "Fun", percentage: 0.1 },
];

export function calculateBudget(income: number) {
  const result: Record<string, number> = {};

  categories.forEach((cat) => {
    result[cat.key] = income * cat.percentage;
  });

  return result;
}

export function loadState() {
  if (typeof window === "undefined") return null;

  return {
    income: localStorage.getItem("income") || "",
    spent: JSON.parse(localStorage.getItem("spent") || "{}"),
  };
}

export function saveIncome(income: string) {
  localStorage.setItem("income", income);
}

export function saveSpent(spent: Record<string, number>) {
  localStorage.setItem("spent", JSON.stringify(spent));
}
