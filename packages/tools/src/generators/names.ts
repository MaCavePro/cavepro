/** "record-delivery" | "stock_lines" → "recordDelivery" | "stockLines" */
export function camel(value: string): string {
  return value.replace(/[-_]+(.)/g, (_, c: string) => c.toUpperCase());
}

/** "record-delivery" → "RecordDelivery" */
export function pascal(value: string): string {
  const c = camel(value);
  return c.charAt(0).toUpperCase() + c.slice(1);
}

/** "record-delivery" → "delivery.recorded" is a judgement call; we keep the verb: "record.delivery". */
export function eventName(value: string): string {
  return value.replace(/-/g, ".");
}
