import { RUNTIME_ERROR_TTL_MS } from "../constants.js";
import { clearRuntimeError, storeRuntimeError } from "../settings.js";
import type {
  OutboundMessage,
  PluginContextLike,
  PluginSettings,
  SendResult
} from "../types.js";
import { createProvider } from "./provider-factory.js";

function redactRecipient(addresses: string[]): string {
  const first = addresses[0];
  if (!first) {
    return "unknown";
  }

  const restCount = Math.max(0, addresses.length - 1);
  const [localPart = "", domain = ""] = first.split("@");
  const redacted = `${localPart.slice(0, 1) || "*"}***@${domain}`;
  return restCount > 0 ? `${redacted} (+${restCount} more)` : redacted;
}

function fromDomain(senderAddress: string): string {
  return senderAddress.split("@")[1] ?? "unknown";
}

function logPayload(message: OutboundMessage, result: SendResult) {
  return {
    provider: result.provider,
    from_domain: fromDomain(message.from.email),
    to_recipient_redacted: redactRecipient(message.to),
    message_type: message.messageType,
    error_type: result.errorType ?? null,
    error_message: result.errorMessage ?? null,
    retry_count: 0,
    message_id: result.messageId ?? null
  };
}

export function createMailService(ctx: PluginContextLike, settings: PluginSettings) {
  return {
    async deliver(message: OutboundMessage): Promise<SendResult> {
      const provider = createProvider(ctx, settings);
      const result = await provider.send(message);

      if (result.ok) {
        await clearRuntimeError(ctx);
        ctx.log.info("emdash_mail_send_success", logPayload(message, result));
        return result;
      }

      await storeRuntimeError(ctx, {
        provider: result.provider,
        errorType: result.errorType ?? "send_failed",
        errorMessage: result.errorMessage ?? "Unknown send failure",
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + RUNTIME_ERROR_TTL_MS).toISOString(),
        messageType: message.messageType,
        ...(result.messageId ? { messageId: result.messageId } : {})
      });

      ctx.log.error("emdash_mail_send_failure", logPayload(message, result));
      return result;
    }
  };
}
