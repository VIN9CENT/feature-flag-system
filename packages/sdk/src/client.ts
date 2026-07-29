export interface FlagClientOptions {
  baseUrl: string;
  environment?: string;
  fallbackValue?: boolean;
}

export class FlagClient {
  constructor(private readonly options: FlagClientOptions) {}

  async isEnabled(flagKey: string, userId: string): Promise<boolean> {
    try {
      const response = await fetch(
        `${this.options.baseUrl}/evaluate?flag=${encodeURIComponent(flagKey)}&user=${encodeURIComponent(userId)}&environment=${encodeURIComponent(this.options.environment ?? "staging")}`,
      );
      if (!response.ok) {
        return this.options.fallbackValue ?? false;
      }
      const payload = await response.json();
      return Boolean(payload.enabled);
    } catch {
      return this.options.fallbackValue ?? false;
    }
  }
}
