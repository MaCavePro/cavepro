/**
 * Sets KEY=value lines in a dotenv file's text, keeping every other line and comment as is.
 * Existing keys are replaced in place; new keys are appended.
 */
export function setEnvValues(text, values) {
  const lines = text === "" ? [] : text.replace(/\n$/, "").split("\n");
  const pending = new Map(Object.entries(values));
  const updated = lines.map((line) => {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=/.exec(line);
    if (!match || !pending.has(match[1])) return line;
    const key = match[1];
    const value = pending.get(key);
    pending.delete(key);
    return `${key}=${value}`;
  });
  for (const [key, value] of pending) updated.push(`${key}=${value}`);
  return `${updated.join("\n")}\n`;
}

/** Reads KEY's value from dotenv text, or undefined when missing or empty. */
export function getEnvValue(text, key) {
  const match = new RegExp(`^\\s*${key}\\s*=(.*)$`, "m").exec(text);
  const value = match?.[1]?.trim();
  return value ? value : undefined;
}
