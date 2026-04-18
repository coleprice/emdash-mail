import { buildSettingsBlocks } from "../admin/blocks.js";
import { getConfigHealthIssues } from "../admin/config-health.js";
import { parseSettingsForm } from "../admin/validation.js";
import { createMailService } from "../mail/mail-service.js";
import { createTestMessage } from "../mail/normalize-message.js";
import {
  getRuntimeError,
  getSettings,
  getStoredSettings,
  saveSettings
} from "../settings.js";
import type { PluginContextLike, RouteContextLike, SettingsFormValues } from "../types.js";

interface AdminInteraction {
  type?: string;
  page?: string;
  action_id?: string;
  values?: SettingsFormValues;
}

function readInteraction(input: unknown): AdminInteraction {
  if (typeof input === "object" && input !== null) {
    return input as AdminInteraction;
  }

  return {};
}

export async function handleAdminRoute(
  routeCtx: RouteContextLike,
  ctx: PluginContextLike,
  now = new Date()
): Promise<Record<string, unknown>> {
  const interaction = readInteraction(routeCtx.input);
  const storedSettings = await getStoredSettings(ctx);
  const runtimeError = await getRuntimeError(ctx, now);
  const configIssues = getConfigHealthIssues(ctx, storedSettings, runtimeError);

  if (interaction.type === "form_submit" && interaction.action_id === "save_settings") {
    const parsed = parseSettingsForm(interaction.values ?? {}, storedSettings);

    if (parsed.errors.length > 0 || !parsed.value) {
      const issues = [
        {
          variant: "error" as const,
          title: "Validation error",
          description: parsed.errors.join(" ")
        },
        ...configIssues
      ];

      return {
        blocks: buildSettingsBlocks({
          settings: storedSettings,
          issues
        }),
        toast: {
          type: "error",
          message: "Settings could not be saved."
        }
      };
    }

    await saveSettings(ctx, parsed.value);
    const nextSettings = await getStoredSettings(ctx);
    const nextRuntimeError = await getRuntimeError(ctx, now);
    const nextIssues = getConfigHealthIssues(ctx, nextSettings, nextRuntimeError);

    return {
      blocks: buildSettingsBlocks({
        settings: nextSettings,
        issues: nextIssues
      }),
      toast: {
        type: "success",
        message: "Settings saved."
      }
    };
  }

  if (interaction.type === "form_submit" && interaction.action_id === "send_test_email") {
    const settings = await getSettings(ctx);

    if (!settings.testRecipientAddress) {
      return {
        blocks: buildSettingsBlocks({
          settings: storedSettings,
          issues: [
            {
              variant: "error" as const,
              title: "Test recipient missing",
              description: "Set a test recipient address before sending a test email."
            },
            ...configIssues
          ]
        }),
        toast: {
          type: "error",
          message: "Test email could not be sent."
        }
      };
    }

    const service = createMailService(ctx, settings);
    const result = await service.deliver(createTestMessage(settings));
    const nextRuntimeError = await getRuntimeError(ctx, now);
    const nextIssues = getConfigHealthIssues(ctx, storedSettings, nextRuntimeError);

    return {
      blocks: buildSettingsBlocks({
        settings: storedSettings,
        issues: nextIssues
      }),
      toast: result.ok
        ? {
            type: "success",
            message: `Test email sent via ${result.provider}.`
          }
        : {
            type: "error",
            message: `Test email failed via ${result.provider}.`
          }
    };
  }

  return {
    blocks: buildSettingsBlocks({
      settings: storedSettings,
      issues: configIssues
    })
  };
}
