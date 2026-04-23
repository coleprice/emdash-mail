import { isValidEmail } from "../settings.js";
import { CLOUDFLARE_COMPANION_URL } from "../constants.js";
import type {
  ConfigHealthIssue,
  PluginContextLike,
  StoredRuntimeError,
  StoredSettings
} from "../types.js";

function sanitizeDisplayText(input: string): string {
  return input
    .replace(/[<>&"]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 240);
}

export function getConfigHealthIssues(
  _ctx: PluginContextLike,
  settings: StoredSettings,
  runtimeError?: StoredRuntimeError
): ConfigHealthIssue[] {
  const issues: ConfigHealthIssue[] = [];

  if (!settings.enabled) {
    issues.push({
      variant: "alert",
      title: "Plugin disabled",
      description: "Email delivery is disabled until you turn the plugin back on."
    });
  }

  if (!settings.senderAddress) {
    issues.push({
      variant: "error",
      title: "Sender address missing",
      description: "A valid sender address is required before delivery can work."
    });
  }

  if (settings.defaultReplyTo && !isValidEmail(settings.defaultReplyTo)) {
    issues.push({
      variant: "error",
      title: "Reply-to address invalid",
      description: "Default reply-to must be a valid email address."
    });
  }

  if (settings.provider === "zeptomail" && !settings.hasZeptoMailApiKey) {
    issues.push({
      variant: "error",
      title: "ZeptoMail API key missing",
      description: "ZeptoMail is selected, but no API key has been stored yet."
    });
  }

  if (settings.provider === "cloudflare") {
    issues.push({
      variant: "error",
      title: "Cloudflare companion required",
      description:
        `Cloudflare Worker binding delivery requires the optional native companion plugin: ${CLOUDFLARE_COMPANION_URL}`
    });
  }

  if (runtimeError) {
    issues.push({
      variant: "error",
      title: "Last runtime failure",
      description: sanitizeDisplayText(
        `${runtimeError.errorType}: ${runtimeError.errorMessage}`
      )
    });
  }

  return issues;
}
