import { SETTINGS_KEYS } from "../../src/constants.js";
import type {
  HttpLike,
  KVEntryLike,
  KVLike,
  PluginContextLike
} from "../../src/types.js";

class InMemoryKV implements KVLike {
  private readonly map = new Map<string, unknown>();

  async get<T = unknown>(key: string): Promise<T | undefined> {
    return this.map.get(key) as T | undefined;
  }

  async set(key: string, value: unknown): Promise<void> {
    this.map.set(key, value);
  }

  async delete(key: string): Promise<void> {
    this.map.delete(key);
  }

  async list(prefix?: string): Promise<Array<KVEntryLike>> {
    return Array.from(this.map.entries())
      .filter(([key]) => (prefix ? key.startsWith(prefix) : true))
      .map(([key, value]) => ({ key, value }));
  }
}

export interface MockContextOptions {
  http?: HttpLike;
}

export function createMockContext(options: MockContextOptions = {}) {
  const kv = new InMemoryKV();
  const logs: Array<{ level: string; message: string; data?: unknown }> = [];

  const ctx: PluginContextLike = {
    plugin: {
      id: "emdash-mail",
      version: "0.1.0"
    },
    kv,
    log: {
      info(message, data) {
        logs.push({ level: "info", message, data });
      },
      warn(message, data) {
        logs.push({ level: "warn", message, data });
      },
      error(message, data) {
        logs.push({ level: "error", message, data });
      }
    },
    ...(options.http ? { http: options.http } : {})
  };

  return { ctx, kv, logs };
}

export async function seedConfiguredSettings(
  ctx: PluginContextLike,
  overrides: Partial<{
    enabled: boolean;
    provider: "cloudflare" | "zeptomail" | "console";
    senderName: string;
    senderAddress: string;
    defaultReplyTo: string;
    testRecipientAddress: string;
    subjectPrefix: string;
    zeptoMailApiKey: string;
  }> = {}
): Promise<void> {
  await ctx.kv.set(SETTINGS_KEYS.enabled, overrides.enabled ?? true);
  await ctx.kv.set(SETTINGS_KEYS.provider, overrides.provider ?? "console");
  await ctx.kv.set(SETTINGS_KEYS.senderName, overrides.senderName ?? "EmDash");
  await ctx.kv.set(SETTINGS_KEYS.senderAddress, overrides.senderAddress ?? "sender@example.com");
  await ctx.kv.set(SETTINGS_KEYS.defaultReplyTo, overrides.defaultReplyTo ?? "reply@example.com");
  await ctx.kv.set(
    SETTINGS_KEYS.testRecipientAddress,
    overrides.testRecipientAddress ?? "dest@example.com"
  );
  await ctx.kv.set(SETTINGS_KEYS.subjectPrefix, overrides.subjectPrefix ?? "[Site]");

  if (overrides.zeptoMailApiKey) {
    await ctx.kv.set(SETTINGS_KEYS.zeptoMailApiKey, overrides.zeptoMailApiKey);
  }
}
