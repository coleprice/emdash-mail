import {
  DEFAULT_ENABLED,
  DEFAULT_PROVIDER,
  DEFAULT_REPLY_TO,
  DEFAULT_SENDER_ADDRESS,
  DEFAULT_SENDER_NAME,
  DEFAULT_SUBJECT_PREFIX,
  DEFAULT_TEST_RECIPIENT,
  SETTINGS_KEYS,
  STATE_KEYS
} from "./constants.js";
import type {
  ParsedSettingsForm,
  PluginContextLike,
  PluginSettings,
  StoredRuntimeError,
  StoredSettings
} from "./types.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export async function seedDefaultSettings(ctx: PluginContextLike): Promise<void> {
  const pairs: Array<[string, unknown]> = [
    [SETTINGS_KEYS.enabled, DEFAULT_ENABLED],
    [SETTINGS_KEYS.provider, DEFAULT_PROVIDER],
    [SETTINGS_KEYS.senderName, DEFAULT_SENDER_NAME],
    [SETTINGS_KEYS.senderAddress, DEFAULT_SENDER_ADDRESS],
    [SETTINGS_KEYS.defaultReplyTo, DEFAULT_REPLY_TO],
    [SETTINGS_KEYS.testRecipientAddress, DEFAULT_TEST_RECIPIENT],
    [SETTINGS_KEYS.subjectPrefix, DEFAULT_SUBJECT_PREFIX]
  ];

  for (const [key, fallback] of pairs) {
    const existing = await ctx.kv.get(key);
    if (existing === null || existing === undefined) {
      await ctx.kv.set(key, fallback);
    }
  }
}

export async function getSettings(ctx: PluginContextLike): Promise<PluginSettings> {
  const enabled = (await ctx.kv.get<boolean>(SETTINGS_KEYS.enabled)) ?? DEFAULT_ENABLED;
  const provider =
    (await ctx.kv.get<PluginSettings["provider"]>(SETTINGS_KEYS.provider)) ?? DEFAULT_PROVIDER;
  const senderName = (await ctx.kv.get<string>(SETTINGS_KEYS.senderName)) ?? DEFAULT_SENDER_NAME;
  const senderAddress =
    (await ctx.kv.get<string>(SETTINGS_KEYS.senderAddress)) ?? DEFAULT_SENDER_ADDRESS;
  const defaultReplyTo =
    (await ctx.kv.get<string>(SETTINGS_KEYS.defaultReplyTo)) ?? DEFAULT_REPLY_TO;
  const testRecipientAddress =
    (await ctx.kv.get<string>(SETTINGS_KEYS.testRecipientAddress)) ?? DEFAULT_TEST_RECIPIENT;
  const subjectPrefix =
    (await ctx.kv.get<string>(SETTINGS_KEYS.subjectPrefix)) ?? DEFAULT_SUBJECT_PREFIX;
  const zeptoMailApiKey = await ctx.kv.get<string>(SETTINGS_KEYS.zeptoMailApiKey);

  return {
    enabled,
    provider,
    senderName,
    senderAddress,
    defaultReplyTo,
    testRecipientAddress,
    subjectPrefix,
    ...(zeptoMailApiKey ? { zeptoMailApiKey } : {})
  };
}

export async function getStoredSettings(ctx: PluginContextLike): Promise<StoredSettings> {
  const settings = await getSettings(ctx);

  return {
    enabled: settings.enabled,
    provider: settings.provider,
    senderName: settings.senderName,
    senderAddress: settings.senderAddress,
    defaultReplyTo: settings.defaultReplyTo,
    testRecipientAddress: settings.testRecipientAddress,
    subjectPrefix: settings.subjectPrefix,
    hasZeptoMailApiKey: Boolean(settings.zeptoMailApiKey)
  };
}

export async function saveSettings(
  ctx: PluginContextLike,
  values: ParsedSettingsForm
): Promise<void> {
  await ctx.kv.set(SETTINGS_KEYS.enabled, values.enabled);
  await ctx.kv.set(SETTINGS_KEYS.provider, values.provider);
  await ctx.kv.set(SETTINGS_KEYS.senderName, values.senderName.trim());
  await ctx.kv.set(SETTINGS_KEYS.senderAddress, normalizeEmail(values.senderAddress));
  await ctx.kv.set(
    SETTINGS_KEYS.defaultReplyTo,
    values.defaultReplyTo ? normalizeEmail(values.defaultReplyTo) : ""
  );
  await ctx.kv.set(
    SETTINGS_KEYS.testRecipientAddress,
    values.testRecipientAddress ? normalizeEmail(values.testRecipientAddress) : ""
  );
  await ctx.kv.set(SETTINGS_KEYS.subjectPrefix, values.subjectPrefix.trim());

  if (values.zeptoMailApiKey) {
    await ctx.kv.set(SETTINGS_KEYS.zeptoMailApiKey, values.zeptoMailApiKey);
  }
}

export function clearRuntimeErrorIfExpired(
  error: StoredRuntimeError | undefined,
  now: Date
): StoredRuntimeError | undefined {
  if (!error) {
    return undefined;
  }

  if (Date.parse(error.expiresAt) <= now.getTime()) {
    return undefined;
  }

  return error;
}

export async function getRuntimeError(
  ctx: PluginContextLike,
  now: Date
): Promise<StoredRuntimeError | undefined> {
  const expiresAt = await ctx.kv.get<string>(STATE_KEYS.lastRuntimeErrorExpiresAt);
  if (expiresAt && Date.parse(expiresAt) <= now.getTime()) {
    await clearRuntimeError(ctx);
    return undefined;
  }

  const error = await ctx.kv.get<StoredRuntimeError>(STATE_KEYS.lastRuntimeError);
  if (!error) {
    return undefined;
  }

  const liveError = clearRuntimeErrorIfExpired(error, now);
  if (!liveError) {
    await clearRuntimeError(ctx);
  }

  return liveError;
}

export async function storeRuntimeError(
  ctx: PluginContextLike,
  error: StoredRuntimeError
): Promise<void> {
  await ctx.kv.set(STATE_KEYS.lastRuntimeError, error);
  await ctx.kv.set(STATE_KEYS.lastRuntimeErrorExpiresAt, error.expiresAt);
}

export async function clearRuntimeError(ctx: PluginContextLike): Promise<void> {
  await ctx.kv.delete(STATE_KEYS.lastRuntimeError);
  await ctx.kv.delete(STATE_KEYS.lastRuntimeErrorExpiresAt);
}
