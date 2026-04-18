import type {
  MailProvider,
  OutboundMessage,
  PluginContextLike,
  SendResult
} from "../../types.js";

function createConsoleMessageId(message: OutboundMessage): string {
  const base = `${message.messageType}-${message.to[0] ?? "unknown"}`.replace(/[^a-z0-9@._-]/gi, "-");
  return `console-${base.toLowerCase()}`;
}

function redactRecipient(address: string): string {
  const [localPart = "", domain = ""] = address.split("@");
  return `${localPart.slice(0, 1) || "*"}***@${domain || "unknown"}`;
}

export class ConsoleProvider implements MailProvider {
  constructor(private readonly ctx: PluginContextLike) {}

  async send(message: OutboundMessage): Promise<SendResult> {
    const messageId = createConsoleMessageId(message);

    this.ctx.log.info("emdash_mail_console_delivery", {
      message_id: messageId,
      provider: "console",
      message_type: message.messageType,
      to_recipient_redacted: redactRecipient(message.to[0] ?? ""),
      subject: message.subject
    });

    return {
      ok: true,
      provider: "console",
      messageId
    };
  }
}
