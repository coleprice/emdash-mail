import { describe, expect, it } from "vitest";
import { handleAdminRoute } from "../src/routes/admin.js";
import { createMockContext, seedConfiguredSettings } from "./helpers/mock-context.js";

describe("admin route", () => {
  it("surfaces the Cloudflare unavailable config-health issue", async () => {
    const { ctx } = createMockContext();
    await seedConfiguredSettings(ctx, {
      provider: "cloudflare"
    });

    const result = (await handleAdminRoute(
      {
        request: new Request("https://admin.example/_emdash/plugins/settings"),
        input: {
          type: "page_load",
          page: "/settings"
        }
      },
      ctx
    )) as { blocks: Array<Record<string, unknown>> };

    expect(result.blocks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: "banner",
          title: "Cloudflare provider unavailable"
        })
      ])
    );
  });

  it("sends a test email through the console provider", async () => {
    const { ctx } = createMockContext();
    await seedConfiguredSettings(ctx, {
      provider: "console",
      testRecipientAddress: "dest@example.com"
    });

    const result = (await handleAdminRoute(
      {
        request: new Request("https://admin.example/_emdash/plugins/settings"),
        input: {
          type: "form_submit",
          action_id: "send_test_email"
        }
      },
      ctx
    )) as { toast: { type: string; message: string } };

    expect(result.toast).toEqual({
      type: "success",
      message: "Test email sent via console."
    });
  });
});
