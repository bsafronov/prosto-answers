export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;
export const freshnessValues = ["stable", "time-sensitive"];
export const factualRiskValues = ["standard", "high"];

export const hasText = (value) =>
  typeof value === "string" && value.trim().length > 0;

export function isIsoDate(value) {
  if (typeof value !== "string" || !isoDatePattern.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value
  );
}

export function isHttpUrl(value) {
  if (typeof value !== "string") return false;
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

export const isSlug = (value) =>
  typeof value === "string" && slugPattern.test(value);

export const isFreshness = (value) => freshnessValues.includes(value);
export const isFactualRisk = (value) => factualRiskValues.includes(value);
export const needsFreshnessSchedule = (value) => value === "time-sensitive";
