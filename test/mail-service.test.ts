import { describe, expect, it } from "vitest";
import { createMailService } from "../src/mail/mail-service.js";
import { getRuntimeError } from "../src/settings.js";
import { createMockContext, seedConfiguredSettings } from "./helpers/mock-context.js";

describe("mail service", () => {
  it("logs success for the console provider", async () => {
    const { ctx, logs } = createMockContext();
    await seedConfiguredSettings(ctx, {
      provider: "console"
    });

    const service = createMailService(ctx, {
      enabled: true,
      provider: "console",
      senderName: "EmDash",
      senderAddress: "sender@example.com",
      defaultReplyTo: "reply@example.com",
      testRecipientAddress: "dest@example.com",
      subjectPrefix: "[Site]"
    });

    const result = await service.deliver({
      messageType: "system",
      subject: "Hello",
      text: "Body",
      from: {
        email: "sender@example.com",
        name: "EmDash"
      },
      to: ["dest@example.com"],
      replyTo: "reply@example.com"
    });

    expect(result.ok).toBe(true);
    expect(logs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          level: "info",
          message: "emdash_mail_send_success"
        })
      ])
    );
  });

  it("persists runtime errors for failed delivery and expires them after ttl", async () => {
    const { ctx } = createMockContext();
    await seedConfiguredSettings(ctx, {
      provider: "cloudflare"
    });

    const service = createMailService(ctx, {
      enabled: true,
      provider: "cloudflare",
      senderName: "EmDash",
      senderAddress: "sender@example.com",
      defaultReplyTo: "",
      testRecipientAddress: "dest@example.com",
      subjectPrefix: ""
    });

    const result = await service.deliver({
      messageType: "system",
      subject: "Hello",
      text: "Body",
      from: {
        email: "sender@example.com"
      },
      to: ["dest@example.com"]
    });

    expect(result.ok).toBe(false);

    const stored = await getRuntimeError(ctx, new Date());
    expect(stored?.errorType).toBe("not_implemented");

    const expired = await getRuntimeError(ctx, new Date("2099-01-01T00:00:00.000Z"));
    expect(expired).toBeUndefined();
  });
});
