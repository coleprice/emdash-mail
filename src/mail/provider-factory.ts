import type { MailProvider, PluginContextLike, PluginSettings } from "../types.js";
import { CloudflareProvider } from "./providers/cloudflare-provider.js";
import { ConsoleProvider } from "./providers/console-provider.js";
import { ZeptomailProvider } from "./providers/zeptomail-provider.js";

export function createProvider(
  ctx: PluginContextLike,
  settings: PluginSettings
): MailProvider {
  if (settings.provider === "zeptomail") {
    return new ZeptomailProvider(ctx, settings.zeptoMailApiKey ?? "");
  }

  if (settings.provider === "cloudflare") {
    return new CloudflareProvider();
  }

  return new ConsoleProvider(ctx);
}
