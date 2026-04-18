import type { MailProvider, OutboundMessage, SendResult } from "../../types.js";

export class CloudflareProvider implements MailProvider {
  async send(_message: OutboundMessage): Promise<SendResult> {
    return {
      ok: false,
      provider: "cloudflare",
      errorType: "not_implemented",
      errorMessage:
        "Cloudflare delivery is not implemented yet in this plugin."
    };
  }
}
