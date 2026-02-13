import { Injectable } from '@nestjs/common';
import * as QRCode from 'qrcode';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const generatePayload = require('promptpay-qr');

@Injectable()
export class PromptPayService {
  async generateQR(promptpayId: string, amount: number): Promise<string> {
    const payload = generatePayload(promptpayId, { amount });
    const qrDataUrl = await QRCode.toDataURL(payload, {
      width: 400,
      margin: 2,
      color: { dark: '#000000', light: '#ffffff' },
    });
    return qrDataUrl;
  }
}
