import {
  ORDER_RECIPIENT,
  buildNewOrderEmail,
  buildOrderConfirmationEmail,
  logEmail
} from './mailer.js';

const REQUEST_TIMEOUT_MS = 15000;

function getWebhookUrl() {
  return (process.env.N8N_ORDER_WEBHOOK_URL || '').trim();
}

function getWebhookSecret() {
  return (process.env.N8N_WEBHOOK_SECRET || '').trim();
}

/**
 * Report whether an n8n order webhook URL is configured.
 */
export function getN8nStatus() {
  const webhookUrl = getWebhookUrl();
  return {
    configured: Boolean(webhookUrl),
    webhookUrl: webhookUrl || null
  };
}

/**
 * Trigger the n8n workflow webhook after an order is placed so n8n can
 * deliver the order email to ORDER_RECIPIENT (harshavardhankolli075@gmail.com).
 * Never throws: a webhook error must not fail the customer's order.
 */
export async function triggerOrderWebhook({ order, items, customer }) {
  const webhookUrl = getWebhookUrl();
  if (!webhookUrl) {
    return { triggered: false, reason: 'not_configured' };
  }

  const { subject, html, text, fullOrder } = buildNewOrderEmail({ order, items, customer });
  const customerBuilt = buildOrderConfirmationEmail({ order, items, customer });
  const logSubject = `[n8n] ${subject}`;

  const payload = {
    event: 'order.placed',
    recipientEmail: ORDER_RECIPIENT,
    subject,
    textSummary: text,
    htmlSummary: html,
    customerConfirmation: customerBuilt
      ? {
          recipientEmail: customerBuilt.customerEmails.join(','),
          subject: customerBuilt.subject,
          textSummary: customerBuilt.text,
          htmlSummary: customerBuilt.html
        }
      : null,
    order: {
      id: order.id,
      status: order.status,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      subtotal: order.subtotal ?? order.totalAmount,
      shippingFee: order.shippingFee ?? 0,
      totalAmount: order.totalAmount,
      createdAt: order.createdAt,
      shippingAddress: order.shippingAddress
    },
    customer: {
      id: customer?.id || order.userId || null,
      name: fullOrder.customerName,
      email: fullOrder.customerEmail,
      phone: customer?.phone || order.shippingPhone
    },
    items: (items || []).map((item) => ({
      productId: item.productId,
      name: item.productName || item.name,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: Number((item.unitPrice * item.quantity).toFixed(2))
    }))
  };

  try {
    const headers = { 'Content-Type': 'application/json' };
    const webhookSecret = getWebhookSecret();
    if (webhookSecret) {
      headers['X-Webhook-Secret'] = webhookSecret;
    }

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      const reason = `HTTP ${response.status}${errorText ? `: ${errorText.slice(0, 200)}` : ''}`;
      console.error(`⚠️ n8n webhook failed for ${order.id}: ${reason}`);
      logEmail({
        orderId: order.id,
        recipient: ORDER_RECIPIENT,
        subject: logSubject,
        status: 'failed',
        error: reason
      });
      return { triggered: false, reason };
    }

    console.log(`🔗 Triggered n8n order webhook for ${order.id} -> ${ORDER_RECIPIENT}`);
    logEmail({
      orderId: order.id,
      recipient: ORDER_RECIPIENT,
      subject: logSubject,
      status: 'sent'
    });
    return { triggered: true, recipient: ORDER_RECIPIENT };
  } catch (error) {
    console.error(`⚠️ n8n webhook error for ${order.id}:`, error.message);
    logEmail({
      orderId: order.id,
      recipient: ORDER_RECIPIENT,
      subject: logSubject,
      status: 'failed',
      error: error.message
    });
    return { triggered: false, reason: error.message };
  }
}
