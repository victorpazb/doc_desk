import { env } from '@/config/env';
import { logger } from '@/infra/logger';

interface WhatsAppClient {
  sendText(to: string, message: string): Promise<void>;
  sendDocument(to: string, url: string, filename: string): Promise<void>;
}

class EvolutionClient implements WhatsAppClient {
  private base = env.EVOLUTION_URL!;
  private key = env.EVOLUTION_KEY!;
  private instance = env.EVOLUTION_INSTANCE ?? 'doc-desk';

  async sendText(to: string, message: string) {
    await this.request(`/message/sendText/${this.instance}`, {
      number: to,
      text: message,
    });
  }

  async sendDocument(to: string, url: string, filename: string) {
    await this.request(`/message/sendMedia/${this.instance}`, {
      number: to,
      mediatype: 'document',
      mimetype: 'application/pdf',
      media: url,
      fileName: filename,
    });
  }

  private async request(path: string, body: unknown) {
    const res = await fetch(`${this.base}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: this.key },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      logger.error({ status: res.status, path }, 'Evolution API error');
    }
  }
}

class StubClient implements WhatsAppClient {
  async sendText(to: string, message: string) {
    logger.info({ to, message }, '[WhatsApp Stub] sendText');
  }
  async sendDocument(to: string, url: string, filename: string) {
    logger.info({ to, url, filename }, '[WhatsApp Stub] sendDocument');
  }
}

const client: WhatsAppClient =
  env.WHATSAPP_PROVIDER === 'evolution' && env.EVOLUTION_URL && env.EVOLUTION_KEY
    ? new EvolutionClient()
    : new StubClient();

export function sendWhatsAppMessage(to: string, message: string) {
  return client.sendText(to, message);
}

export function sendWhatsAppDocument(to: string, url: string, filename: string) {
  return client.sendDocument(to, url, filename);
}
