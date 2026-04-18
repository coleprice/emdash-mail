import type {
  ParsedSettingsForm,
  SettingsFormValues,
  StoredSettings
} from "../types.js";
import { isValidEmail } from "../settings.js";

function readString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function readBoolean(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback;
}

export function parseSettingsForm(
  values: SettingsFormValues,
  stored: StoredSettings
): { value?: ParsedSettingsForm; errors: string[] } {
  const enabled = readBoolean(values.enabled, stored.enabled);
  const providerRaw = readString(values.provider, stored.provider).trim();
  const senderName = readString(values.senderName, stored.senderName).trim();
  const senderAddress = readString(values.senderAddress, stored.senderAddress).trim();
  const defaultReplyTo = readString(values.defaultReplyTo, stored.defaultReplyTo).trim();
  const testRecipientAddress = readString(
    values.testRecipientAddress,
    stored.testRecipientAddress
  ).trim();
  const subjectPrefix = readString(values.subjectPrefix, stored.subjectPrefix).trim();
  const zeptoMailApiKey = readString(values.zeptoMailApiKey).trim();

  const errors: string[] = [];

  if (
    providerRaw !== "cloudflare" &&
    providerRaw !== "zeptomail" &&
    providerRaw !== "console"
  ) {
    errors.push("Provider must be one of cloudflare, zeptomail, or console.");
  }

  if (!isValidEmail(senderAddress)) {
    errors.push("Sender address must be a valid email address.");
  }

  if (defaultReplyTo && !isValidEmail(defaultReplyTo)) {
    errors.push("Default reply-to address must be a valid email address.");
  }

  if (testRecipientAddress && !isValidEmail(testRecipientAddress)) {
    errors.push("Test recipient address must be a valid email address.");
  }

  if (providerRaw === "zeptomail" && !stored.hasZeptoMailApiKey && zeptoMailApiKey.length === 0) {
    errors.push("ZeptoMail API key is required when the ZeptoMail provider is selected.");
  }

  if (errors.length > 0) {
    return { errors };
  }

  const provider =
    providerRaw === "zeptomail"
      ? "zeptomail"
      : providerRaw === "cloudflare"
        ? "cloudflare"
        : "console";

  return {
    value: {
      enabled,
      provider,
      senderName,
      senderAddress,
      defaultReplyTo,
      testRecipientAddress,
      subjectPrefix,
      ...(zeptoMailApiKey ? { zeptoMailApiKey } : {})
    },
    errors: []
  };
}
