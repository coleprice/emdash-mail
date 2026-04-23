export const PLUGIN_ID = "emdash-mail";
export const PLUGIN_VERSION = "0.1.0";
export const PLUGIN_LABEL = "EmDash Mail";
export const SANDBOX_ENTRYPOINT = "emdash-mail/sandbox";
export const CLOUDFLARE_COMPANION_URL =
  "https://github.com/coleprice/emdash-mail-cloudflare";

export const ZEPTOMAIL_API_URL = "https://api.zeptomail.com/v1.1/email";
export const RUNTIME_ERROR_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const DEFAULT_PROVIDER = "console";
export const DEFAULT_ENABLED = true;
export const DEFAULT_TEST_RECIPIENT = "";
export const DEFAULT_SENDER_NAME = "";
export const DEFAULT_SENDER_ADDRESS = "";
export const DEFAULT_REPLY_TO = "";
export const DEFAULT_SUBJECT_PREFIX = "";

export const SETTINGS_KEYS = {
  enabled: "settings:enabled",
  provider: "settings:provider",
  senderName: "settings:senderName",
  senderAddress: "settings:senderAddress",
  defaultReplyTo: "settings:defaultReplyTo",
  testRecipientAddress: "settings:testRecipientAddress",
  subjectPrefix: "settings:subjectPrefix",
  zeptoMailApiKey: "settings:zeptoMailApiKey"
} as const;

export const STATE_KEYS = {
  lastRuntimeError: "state:lastRuntimeError",
  lastRuntimeErrorExpiresAt: "state:lastRuntimeErrorExpiresAt"
} as const;
