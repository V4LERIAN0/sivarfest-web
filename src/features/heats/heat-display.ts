// Older backend versions include a separator in generated heat names.
export function displayHeatName(name: string) {
  return name.replace(/\s*\u00b7\s*/g, " — ");
}
