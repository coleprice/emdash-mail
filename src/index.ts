import type { PluginDescriptor } from "emdash";
import {
  PLUGIN_ID,
  PLUGIN_LABEL,
  PLUGIN_VERSION,
  SANDBOX_ENTRYPOINT
} from "./constants.js";

export function emdashMailPlugin(): PluginDescriptor {
  return {
    id: PLUGIN_ID,
    version: PLUGIN_VERSION,
    format: "standard",
    entrypoint: SANDBOX_ENTRYPOINT,
    capabilities: ["email:provide", "network:fetch"],
    allowedHosts: ["api.zeptomail.com"],
    adminPages: [
      {
        path: "/settings",
        label: PLUGIN_LABEL,
        icon: "mail"
      }
    ]
  };
}
