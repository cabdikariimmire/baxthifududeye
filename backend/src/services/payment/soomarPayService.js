const https = require('https');
const { URL } = require('url');
const config = require('../../config/env');

class SoomarPayService {
  constructor() {
    this.apiKey = config.soomarPay?.secretKey || process.env.SOOMAR_PAY_SECRET_KEY || '';
    this.baseUrl = config.soomarPay?.baseUrl || process.env.SOOMAR_PAY_BASE_URL || 'https://soomarpay.com/api';
    this.environment = config.soomarPay?.environment || process.env.SOOMAR_PAY_ENVIRONMENT || 'sandbox';
  }

  getCredentials() {
    return {
      apiKey: config.soomarPay?.secretKey || process.env.SOOMAR_PAY_SECRET_KEY || this.apiKey,
      baseUrl: config.soomarPay?.baseUrl || process.env.SOOMAR_PAY_BASE_URL || this.baseUrl,
      environment: config.soomarPay?.environment || process.env.SOOMAR_PAY_ENVIRONMENT || this.environment
    };
  }

  /**
   * Format customer phone to Somalia standard E.164 (e.g., 25261XXXXXXX)
   */
  formatPhone(phone) {
    if (!phone) return '';
    let cleaned = String(phone).trim().replace(/[^0-9]/g, '');
    if (cleaned.startsWith('00252')) {
      cleaned = cleaned.slice(2);
    } else if (cleaned.startsWith('+252')) {
      cleaned = cleaned.slice(1);
    } else if (cleaned.startsWith('0')) {
      cleaned = '252' + cleaned.slice(1);
    } else if (!cleaned.startsWith('252') && cleaned.length === 9) {
      cleaned = '252' + cleaned;
    }
    return cleaned;
  }

  /**
   * Process a payment request through SoomarPay
   * @param {Object} data
   * @param {number} data.amount
   * @param {string} data.customerPhone
   * @param {string} data.paymentMethod - 'EVC' | 'ZAAD' | 'EDAHAB' | 'SAHAL' | 'PREMIER' | 'CARD'
   * @param {string} data.description
   */
  async createPayment({ amount, customerPhone, paymentMethod = 'EVC', description = 'Platform Support' }) {
    const creds = this.getCredentials();
    if (!creds.apiKey) {
      throw new Error('SOOMAR_PAY_SECRET_KEY is not configured on the server.');
    }

    const cleanPhone = this.formatPhone(customerPhone);
    const validMethods = ['EVC', 'ZAAD', 'EDAHAB', 'SAHAL', 'PREMIER', 'CARD'];
    const method = String(paymentMethod).toUpperCase();
    const finalMethod = validMethods.includes(method) ? method : 'EVC';

    const payload = JSON.stringify({
      amount: Number(parseFloat(amount).toFixed(2)),
      customerPhone: cleanPhone,
      paymentMethod: finalMethod,
      description: description || 'Research Assistant Platform Support'
    });

    const parsedUrl = new URL(`${creds.baseUrl.replace(/\/+$/, '')}/payments`);

    return new Promise((resolve, reject) => {
      const options = {
        hostname: parsedUrl.hostname,
        port: parsedUrl.port || 443,
        path: parsedUrl.pathname,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${creds.apiKey}`,
          'Content-Length': Buffer.byteLength(payload)
        }
      };

      const req = https.request(options, (res) => {
        let responseData = '';
        res.on('data', chunk => responseData += chunk);
        res.on('end', () => {
          try {
            const parsed = JSON.parse(responseData);
            if (res.statusCode >= 200 && res.statusCode < 300 && parsed.success) {
              resolve(parsed.payment);
            } else {
              reject(new Error(parsed.message || `Soomar Pay transaction failed with status ${res.statusCode}`));
            }
          } catch (e) {
            reject(new Error(`Failed to parse Soomar Pay response: ${responseData}`));
          }
        });
      });

      req.on('error', (err) => {
        reject(new Error(`Network error connecting to Soomar Pay: ${err.message}`));
      });

      req.setTimeout(30000, () => {
        req.destroy();
        reject(new Error('Connection to Soomar Pay timed out (30s)'));
      });

      req.write(payload);
      req.end();
    });
  }

  /**
   * Verify an existing transaction status by reference
   * @param {string} reference e.g., PAY-72259952
   */
  async verifyPayment(reference) {
    const creds = this.getCredentials();
    if (!creds.apiKey) {
      throw new Error('SOOMAR_PAY_SECRET_KEY is not configured on the server.');
    }

    const parsedUrl = new URL(`${creds.baseUrl.replace(/\/+$/, '')}/payments/verify/${encodeURIComponent(reference)}`);

    return new Promise((resolve, reject) => {
      const options = {
        hostname: parsedUrl.hostname,
        port: parsedUrl.port || 443,
        path: parsedUrl.pathname,
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${creds.apiKey}`
        }
      };

      const req = https.request(options, (res) => {
        let responseData = '';
        res.on('data', chunk => responseData += chunk);
        res.on('end', () => {
          try {
            const parsed = JSON.parse(responseData);
            if (res.statusCode >= 200 && res.statusCode < 300 && parsed.success) {
              resolve(parsed.payment);
            } else {
              reject(new Error(parsed.message || `Soomar Pay verification failed with status ${res.statusCode}`));
            }
          } catch (e) {
            reject(new Error(`Failed to parse Soomar Pay verification response: ${responseData}`));
          }
        });
      });

      req.on('error', (err) => {
        reject(new Error(`Network error connecting to Soomar Pay verification: ${err.message}`));
      });

      req.setTimeout(20000, () => {
        req.destroy();
        reject(new Error('Connection to Soomar Pay timed out during verification'));
      });

      req.end();
    });
  }
}

module.exports = new SoomarPayService();
