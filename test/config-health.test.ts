import { describe, expect, it } from "vitest";
import { getConfigHealthIssues } from "../src/admin/config-health.js";
import { createMockContext } from "./helpers/mock-context.js";

describe("config health", () => {
  it("sanitizes runtime error text before rendering", () => {
    const { ctx } = createMockContext();

    const issues = getConfigHealthIssues(
      ctx,
      {
        enabled: true,
        provider: "console",
        senderName: "EmDash",
        senderAddress: "sender@example.com",
        defaultReplyTo: "",
        testRecipientAddress: "dest@example.com",
        subjectPrefix: "",
        hasZeptoMailApiKey: false
      },
      {
        provider: "console",
        errorType: "bad<script>",
        errorMessage: "boom <b>danger</b>",
        createdAt: "2026-04-18T00:00:00.000Z",
        expiresAt: "2026-04-25T00:00:00.000Z"
      }
    );

    expect(issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          title: "Last runtime failure",
          description: "badscript: boom bdanger/b"
        })
      ])
    );
  });
});
