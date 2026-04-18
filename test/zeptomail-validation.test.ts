import { describe, expect, it } from "vitest";
import { parseSettingsForm } from "../src/admin/validation.js";

describe("settings validation", () => {
  it("requires a ZeptoMail API key when ZeptoMail is selected and no key is stored", () => {
    const result = parseSettingsForm(
      {
        enabled: true,
        provider: "zeptomail",
        senderName: "EmDash",
        senderAddress: "sender@example.com",
        defaultReplyTo: "reply@example.com",
        testRecipientAddress: "dest@example.com",
        subjectPrefix: "[Site]"
      },
      {
        enabled: true,
        provider: "console",
        senderName: "EmDash",
        senderAddress: "sender@example.com",
        defaultReplyTo: "reply@example.com",
        testRecipientAddress: "dest@example.com",
        subjectPrefix: "[Site]",
        hasZeptoMailApiKey: false
      }
    );

    expect(result.errors).toContain(
      "ZeptoMail API key is required when the ZeptoMail provider is selected."
    );
  });
});
