import type { EmailDeliverEventLike, OutboundMessage, PluginSettings } from "../types.js";

function withSubjectPrefix(subject: string, prefix: string): string {
  if (!prefix.trim()) {
    return subject;
  }

  return `${prefix.trim()} ${subject}`.trim();
}

export function normalizeOutboundMessage(
  event: EmailDeliverEventLike,
  settings: PluginSettings
): OutboundMessage {
  return {
    messageType: event.source,
    subject: withSubjectPrefix(event.message.subject, settings.subjectPrefix),
    text: event.message.text,
    ...(event.message.html ? { html: event.message.html } : {}),
    from: {
      email: settings.senderAddress,
      ...(settings.senderName ? { name: settings.senderName } : {})
    },
    to: [event.message.to],
    ...(settings.defaultReplyTo ? { replyTo: settings.defaultReplyTo } : {}),
    headers: {
      "X-EmDash-Source": event.source
    }
  };
}

export function createTestMessage(settings: PluginSettings): OutboundMessage {
  const now = new Date().toISOString();

  return {
    messageType: "admin-test",
    subject: withSubjectPrefix("Test email from EmDash Mail", settings.subjectPrefix),
    text:
      "This is a test email from EmDash Mail.\n\n" +
      `Provider: ${settings.provider}\n` +
      `Generated at: ${now}`,
    html:
      "<h1>Test Email</h1>" +
      `<p>This is a test email from <strong>EmDash Mail</strong>.</p>` +
      `<p>Provider: ${settings.provider}</p>` +
      `<p>Generated at: ${now}</p>`,
    from: {
      email: settings.senderAddress,
      ...(settings.senderName ? { name: settings.senderName } : {})
    },
    to: [settings.testRecipientAddress],
    ...(settings.defaultReplyTo ? { replyTo: settings.defaultReplyTo } : {}),
    headers: {
      "X-EmDash-Source": "admin-test"
    }
  };
}
