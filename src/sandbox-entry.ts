import type { SandboxedPlugin } from "emdash/plugin";
import { createMailService } from "./mail/mail-service.js";
import { normalizeOutboundMessage } from "./mail/normalize-message.js";
import { handleAdminRoute } from "./routes/admin.js";
import { getSettings, seedDefaultSettings } from "./settings.js";

export default {
  hooks: {
    "plugin:install": {
      handler: async (_event: unknown, ctx: unknown) => {
        await seedDefaultSettings(ctx as never);
      }
    },
    "email:deliver": {
      exclusive: true,
      handler: async (event: unknown, ctx: unknown) => {
        const pluginCtx = ctx as never;
        const settings = await getSettings(pluginCtx);
        const service = createMailService(pluginCtx, settings);

        if (!settings.enabled) {
          throw new Error("EmDash Mail is disabled.");
        }

        const result = await service.deliver(
          normalizeOutboundMessage(event as never, settings)
        );

        if (!result.ok) {
          throw new Error(result.errorMessage ?? "Email delivery failed.");
        }
      }
    }
  },
  routes: {
    admin: {
      handler: async (routeCtx: unknown, ctx: unknown) => {
        return handleAdminRoute(routeCtx as never, ctx as never);
      }
    }
  }
} satisfies SandboxedPlugin;
