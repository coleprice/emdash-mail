export type MailProviderId = "cloudflare" | "zeptomail" | "console";

export interface OutboundMessage {
  messageType: string;
  subject: string;
  text: string;
  html?: string;
  from: {
    email: string;
    name?: string;
  };
  to: string[];
  replyTo?: string;
  headers?: Record<string, string>;
}

export interface SendResult {
  ok: boolean;
  provider: MailProviderId;
  messageId?: string;
  errorType?: string;
  errorMessage?: string;
}

export interface MailProvider {
  send(message: OutboundMessage): Promise<SendResult>;
}

export interface PluginSettings {
  enabled: boolean;
  provider: MailProviderId;
  senderName: string;
  senderAddress: string;
  defaultReplyTo: string;
  testRecipientAddress: string;
  subjectPrefix: string;
  zeptoMailApiKey?: string;
}

export interface StoredSettings {
  enabled: boolean;
  provider: MailProviderId;
  senderName: string;
  senderAddress: string;
  defaultReplyTo: string;
  testRecipientAddress: string;
  subjectPrefix: string;
  hasZeptoMailApiKey: boolean;
}

export interface StoredRuntimeError {
  provider: MailProviderId;
  errorType: string;
  errorMessage: string;
  createdAt: string;
  expiresAt: string;
  messageType?: string;
  messageId?: string;
}

export interface ConfigHealthIssue {
  variant: "default" | "alert" | "error";
  title: string;
  description: string;
}

export interface SettingsFormValues {
  enabled?: unknown;
  provider?: unknown;
  senderName?: unknown;
  senderAddress?: unknown;
  defaultReplyTo?: unknown;
  testRecipientAddress?: unknown;
  subjectPrefix?: unknown;
  zeptoMailApiKey?: unknown;
}

export interface ParsedSettingsForm {
  enabled: boolean;
  provider: MailProviderId;
  senderName: string;
  senderAddress: string;
  defaultReplyTo: string;
  testRecipientAddress: string;
  subjectPrefix: string;
  zeptoMailApiKey?: string;
}

export interface RouteContextLike {
  request: Request;
  input?: unknown;
}

export interface KVEntryLike<T = unknown> {
  key: string;
  value: T;
}

export interface KVLike {
  get<T = unknown>(key: string): Promise<T | null | undefined>;
  set(key: string, value: unknown): Promise<unknown>;
  delete(key: string): Promise<unknown>;
  list(prefix?: string): Promise<Array<KVEntryLike>>;
}

export interface LogLike {
  info(message: string, data?: unknown): void;
  warn(message: string, data?: unknown): void;
  error(message: string, data?: unknown): void;
}

export interface HttpLike {
  fetch(input: string | URL | Request, init?: RequestInit): Promise<Response>;
}

export interface PluginContextLike {
  plugin: {
    id: string;
    version: string;
  };
  kv: KVLike;
  log: LogLike;
  http?: HttpLike;
}

export interface EmailDeliverEventLike {
  message: {
    to: string;
    subject: string;
    text: string;
    html?: string;
  };
  source: string;
}
