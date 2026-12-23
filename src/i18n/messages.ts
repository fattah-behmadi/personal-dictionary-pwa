import { i18n, resources } from "./index";

// Models and gateways keep language-independent messages; localization stays at the UI boundary.
const messageKeys = new Map<string, string>();
function collect(value: unknown, prefix: string) {
  if (typeof value === "string") {
    if (!value.includes("{{")) messageKeys.set(value, prefix);
    return;
  }
  if (value && typeof value === "object")
    for (const [key, child] of Object.entries(value))
      collect(child, `${prefix}.${key}`);
}
for (const language of Object.values(resources))
  for (const [namespace, resource] of Object.entries(language)) {
    for (const [key, value] of Object.entries(resource))
      collect(value, `${namespace}:${key}`);
  }
export function translateMessage(message: string): string {
  const key = messageKeys.get(message);
  if (key) return i18n.t(key);
  const patterns: [RegExp, string, string][] = [
    [
      /^Mistral request failed \(HTTP (\d+)\)\. Check your model and account permissions\.$/,
      "errors:aiHttp",
      "status",
    ],
    [
      /^Key test failed \(HTTP (\d+)\)\. Check the key and account permissions\.$/,
      "errors:keyHttp",
      "status",
    ],
    [/^Invalid relationship in ([\s\S]*)$/, "errors:relationship", "term"],
    [
      /^Unresolved entry or sense in example: ([\s\S]*)$/,
      "errors:exampleReference",
      "text",
    ],
    [
      /^([\s\S]*) Storage writes are not atomic; inspect the library before retrying\.$/,
      "errors:importPartial",
      "error",
    ],
  ];
  for (const [pattern, translation, field] of patterns) {
    const match = message.match(pattern);
    if (match)
      return i18n.t(translation, {
        [field]: field === "error" ? translateMessage(match[1]) : match[1],
      });
  }
  // Zod exposes structured errors as JSON; present their paths and localized explanations.
  try {
    const issues: unknown = JSON.parse(message);
    if (
      Array.isArray(issues) &&
      issues.every(
        (issue) => issue && typeof issue === "object" && "message" in issue,
      )
    )
      return issues
        .map(
          (issue) =>
            `${Array.isArray(issue.path) ? issue.path.join(".") + ": " : ""}${messageKeys.has(issue.message) ? translateMessage(issue.message) : i18n.t("errors:validation")}`,
        )
        .join("\n");
  } catch {
    /* Preserve details from unknown browser/provider errors. */
  }
  return message;
}
export function translateSearchReason(reason: string): string {
  const keys: Record<string, string> = {
    "Saved locally": "saved",
    "Exact headword or saved form": "exact",
    "Example linked to the matched entry or sense": "linked",
    "Related entry, meaning, or other library content": "related",
  };
  if (keys[reason]) return i18n.t(`library:searchReasons.${keys[reason]}`);
  const sentence = reason.match(/^Sentence contains “([\s\S]*)”$/);
  return sentence
    ? i18n.t("library:searchReasons.sentence", { term: sentence[1] })
    : reason;
}
