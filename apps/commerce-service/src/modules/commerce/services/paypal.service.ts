import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CustomError } from '@app/common';

interface PayPalOrderItem {
  name: string;
  unitPrice: number;
  quantity: number;
}

@Injectable()
export class PaypalService {
  private readonly logger = new Logger(PaypalService.name);
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  constructor(private readonly config: ConfigService) {}

  private get baseUrl(): string {
    return this.config.get('PAYPAL_MODE', 'sandbox') === 'live'
      ? 'https://api-m.paypal.com'
      : 'https://api-m.sandbox.paypal.com';
  }

  private async getAccessToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }

    const clientId = this.config.get('PAYPAL_CLIENT_ID');
    const secret = this.config.get('PAYPAL_CLIENT_SECRET');
    const credentials = Buffer.from(`${clientId}:${secret}`).toString('base64');

    const res = await fetch(`${this.baseUrl}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });

    if (!res.ok) throw CustomError.internalError('Failed to get PayPal token');

    const data = await res.json() as any;
    this.accessToken = data.access_token;
    this.tokenExpiry = Date.now() + (data.expires_in - 60) * 1000;
    return this.accessToken;
  }

  async createOrder(items: PayPalOrderItem[], total: number, currency = 'MXN'): Promise<string> {
    const token = await this.getAccessToken();

    const orderItems = items.map((i) => ({
      name: i.name.slice(0, 127),
      unit_amount: { currency_code: currency, value: i.unitPrice.toFixed(2) },
      quantity: String(i.quantity),
    }));

    const res = await fetch(`${this.baseUrl}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [{
          amount: {
            currency_code: currency,
            value: total.toFixed(2),
            breakdown: {
              item_total: { currency_code: currency, value: total.toFixed(2) },
            },
          },
          items: orderItems,
        }],
      }),
    });

    if (!res.ok) {
      const err = await res.json();
      this.logger.error('PayPal createOrder error', err);
      throw CustomError.internalError('Failed to create PayPal order');
    }

    const data = await res.json() as any;
    return data.id;
  }

  async captureOrder(paypalOrderId: string): Promise<boolean> {
    const token = await this.getAccessToken();

    const res = await fetch(`${this.baseUrl}/v2/checkout/orders/${paypalOrderId}/capture`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      const err = await res.json();
      this.logger.error('PayPal captureOrder error', err);
      throw CustomError.internalError('Payment capture failed');
    }

    const data = await res.json() as any;
    return data.status === 'COMPLETED';
  }
}
