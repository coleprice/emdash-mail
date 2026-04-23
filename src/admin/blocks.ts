import { buildAuthorCreditBlocks } from "./author-credit.js";
import { CLOUDFLARE_COMPANION_URL } from "../constants.js";
import type { ConfigHealthIssue, StoredSettings } from "../types.js";

function bannerBlock(issue: ConfigHealthIssue): Record<string, unknown> {
  return {
    type: "banner",
    variant: issue.variant,
    title: issue.title,
    description: issue.description
  };
}

function cloudflareCompanionBlocks(settings: StoredSettings): Array<Record<string, unknown>> {
  if (settings.provider !== "cloudflare") {
    return [];
  }

  return [
    {
      type: "section",
      text:
        "Cloudflare Worker binding delivery requires the optional EmDash Mail Cloudflare companion plugin. Keep this standard plugin installed for catalog-safe providers and settings, then install the companion only when you need Cloudflare binding support."
    },
    {
      type: "context",
      text: `Cloudflare companion repo: ${CLOUDFLARE_COMPANION_URL}`
    }
  ];
}

export function buildSettingsBlocks(input: {
  settings: StoredSettings;
  issues: ConfigHealthIssue[];
}): Array<Record<string, unknown>> {
  const { settings, issues } = input;

  return [
    {
      type: "header",
      text: "EmDash Mail"
    },
    {
      type: "context",
      text: "General outbound transactional mail infrastructure for EmDash."
    },
    ...issues.map(bannerBlock),
    {
      type: "form",
      block_id: "emdash-mail-settings",
      fields: [
        {
          type: "toggle",
          action_id: "enabled",
          label: "Enable plugin",
          initial_value: settings.enabled
        },
        {
          type: "select",
          action_id: "provider",
          label: "Provider",
          options: [
            { label: "Console", value: "console" },
            { label: "ZeptoMail", value: "zeptomail" },
            { label: "Cloudflare (Coming later)", value: "cloudflare" }
          ],
          initial_value: settings.provider
        },
        {
          type: "text_input",
          action_id: "senderName",
          label: "Sender name",
          initial_value: settings.senderName
        },
        {
          type: "text_input",
          action_id: "senderAddress",
          label: "Sender address",
          initial_value: settings.senderAddress
        },
        {
          type: "text_input",
          action_id: "defaultReplyTo",
          label: "Default reply-to address",
          initial_value: settings.defaultReplyTo
        },
        {
          type: "text_input",
          action_id: "testRecipientAddress",
          label: "Test recipient address",
          initial_value: settings.testRecipientAddress
        },
        {
          type: "text_input",
          action_id: "subjectPrefix",
          label: "Subject prefix",
          initial_value: settings.subjectPrefix
        },
        {
          type: "secret_input",
          action_id: "zeptoMailApiKey",
          label: "ZeptoMail API key"
        }
      ],
      submit: {
        label: "Save settings",
        action_id: "save_settings"
      }
    },
    {
      type: "actions",
      elements: [
        {
          type: "button",
          action_id: "send_test_email",
          label: "Send test email",
          style: "secondary"
        }
      ]
    },
    {
      type: "fields",
      fields: [
        {
          label: "ZeptoMail API key",
          value: settings.hasZeptoMailApiKey ? "Stored" : "Not stored"
        },
        {
          label: "Cloudflare",
          value: "Planned"
        }
      ]
    },
    {
      type: "context",
      text:
        "Console is the recommended local-dev provider. ZeptoMail is the first production HTTP provider."
    },
    ...cloudflareCompanionBlocks(settings),
    ...buildAuthorCreditBlocks()
  ];
}
