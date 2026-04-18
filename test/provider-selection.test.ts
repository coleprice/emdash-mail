import { describe, expect, it } from "vitest";
import { createProvider } from "../src/mail/provider-factory.js";
import { CloudflareProvider } from "../src/mail/providers/cloudflare-provider.js";
import { ConsoleProvider } from "../src/mail/providers/console-provider.js";
import { ZeptomailProvider } from "../src/mail/providers/zeptomail-provider.js";
import { createMockContext } from "./helpers/mock-context.js";

describe("provider selection", () => {
  it("selects console provider when configured", () => {
    const { ctx } = createMockContext();
    const provider = createProvider(ctx, {
      enabled: true,
      provider: "console",
      senderName: "EmDash",
      senderAddress: "sender@example.com",
      defaultReplyTo: "",
      testRecipientAddress: "dest@example.com",
      subjectPrefix: "",
    });

    expect(provider).toBeInstanceOf(ConsoleProvider);
  });

  it("selects ZeptoMail provider when configured", () => {
    const { ctx } = createMockContext();
    const provider = createProvider(ctx, {
      enabled: true,
      provider: "zeptomail",
      senderName: "EmDash",
      senderAddress: "sender@example.com",
      defaultReplyTo: "",
      testRecipientAddress: "dest@example.com",
      subjectPrefix: "",
      zeptoMailApiKey: "zepto-test-key"
    });

    expect(provider).toBeInstanceOf(ZeptomailProvider);
  });

  it("selects Cloudflare placeholder provider when configured", () => {
    const { ctx } = createMockContext();
    const provider = createProvider(ctx, {
      enabled: true,
      provider: "cloudflare",
      senderName: "EmDash",
      senderAddress: "sender@example.com",
      defaultReplyTo: "",
      testRecipientAddress: "dest@example.com",
      subjectPrefix: ""
    });

    expect(provider).toBeInstanceOf(CloudflareProvider);
  });
});
