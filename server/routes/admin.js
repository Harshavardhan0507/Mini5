import { Router } from 'express';
import { requireAuth, requireAdmin, requireOwner } from '../middleware/auth.js';
import {
  listAllProductsStmt,
  getProductRowStmt,
  insertProductStmt,
  updateProductStmt,
  deactivateProductStmt,
  getAllOrdersStmt,
  getOrdersByStatusStmt,
  getOrderByIdStmt,
  getOrderItemsByOrderStmt,
  updateOrderStatusStmt,
  updatePaymentStatusStmt,
  cancelOrderTransaction,
  deleteOrderTransaction,
  deleteAllOrdersTransaction,
  getUserById,
  getUserRowByIdStmt,
  updateUserRole,
  updateUserActiveStmt,
  countOwnersStmt,
  updateOrderDetailsStmt,
  listUsersStmt,
  listLoginsStmt,
  listEmailLogStmt,
  countOrdersStmt,
  countRevenueStmt,
  countCustomersStmt,
  countLowStockStmt,
  countOpenOrdersStmt,
  countLoginsStmt
} from '../db.js';
import { normalizeProductInput, rowToProduct } from '../utils/products.js';
import { formatOrder, ORDER_STATUSES, PAYMENT_STATUSES } from '../utils/orders.js';
import { sendNewOrderEmail, sendOrderConfirmationEmail, sendOrderStatusEmail } from '../services/mailer.js';
import { triggerOrderWebhook } from '../services/n8n.js';

const router = Router();

// Every admin endpoint requires a valid session belonging to an admin user
router.use(requireAuth, requireAdmin);

function loadOrderWithItems(orderId) {
  const order = getOrderByIdStmt.get(orderId);
  if (!order) return null;
  const items = getOrderItemsByOrderStmt.all(orderId);
  const customer = getUserById.get(order.userId);
  return { order, items, customer };
}

/* ------------------------------- Dashboard ------------------------------- */

router.get('/stats', (req, res) => {
  try {
    const lowStockProducts = listAllProductsStmt
      .all()
      .map(rowToProduct)
      .filter((p) => p.isActive && p.stock <= 5)
      .slice(0, 10);

    return res.json({
      success: true,
      stats: {
        orders: countOrdersStmt.get().count,
        revenue: countRevenueStmt.get().total,
        customers: countCustomersStmt.get().count,
        lowStock: countLowStockStmt.get().count,
        openOrders: countOpenOrdersStmt.get().count,
        logins: countLoginsStmt.get().count
      },
      lowStockProducts,
      recentOrders: getAllOrdersStmt.all().slice(0, 6).map((order) => {
        const items = getOrderItemsByOrderStmt.all(order.id);
        const customer = getUserById.get(order.userId);
        return formatOrder(order, items, customer);
      }),
      recentEmails: listEmailLogStmt.all().slice(0, 8),
      recentLogins: listLoginsStmt.all().slice(0, 10)
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load dashboard stats.' });
  }
});

/* -------------------------------- Products -------------------------------- */

router.get('/products', (req, res) => {
  try {
    return res.json({
      success: true,
      products: listAllProductsStmt.all().map(rowToProduct)
    });
  } catch (error) {
    console.error('Admin product list error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load products.' });
  }
});

router.post('/products', (req, res) => {
  try {
    const { errors, value } = normalizeProductInput(req.body || {});
    if (errors.length) {
      return res.status(400).json({ success: false, message: errors.join(' '), errors });
    }

    const now = new Date().toISOString();
    const id = `prod-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
    const createdAt = now;

    insertProductStmt.run({
      id,
      ...value,
      suitableCrops: JSON.stringify(value.suitableCrops),
      targetProblems: JSON.stringify(value.targetProblems),
      createdAt,
      updatedAt: now
    });

    return res.status(201).json({
      success: true,
      message: 'Product created.',
      product: rowToProduct(getProductRowStmt.get(id))
    });
  } catch (error) {
    console.error('Admin product create error:', error);
    return res.status(500).json({ success: false, message: 'Failed to create product.' });
  }
});

router.put('/products/:id', (req, res) => {
  try {
    const existing = getProductRowStmt.get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const { errors, value } = normalizeProductInput(req.body || {});
    if (errors.length) {
      return res.status(400).json({ success: false, message: errors.join(' '), errors });
    }

    updateProductStmt.run({
      id: existing.id,
      ...value,
      suitableCrops: JSON.stringify(value.suitableCrops),
      targetProblems: JSON.stringify(value.targetProblems),
      updatedAt: new Date().toISOString()
    });

    return res.json({
      success: true,
      message: 'Product updated.',
      product: rowToProduct(getProductRowStmt.get(existing.id))
    });
  } catch (error) {
    console.error('Admin product update error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update product.' });
  }
});

router.delete('/products/:id', (req, res) => {
  try {
    const existing = getProductRowStmt.get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    deactivateProductStmt.run({ id: existing.id, now: new Date().toISOString() });
    return res.json({ success: true, message: 'Product removed from the store.' });
  } catch (error) {
    console.error('Admin product delete error:', error);
    return res.status(500).json({ success: false, message: 'Failed to remove product.' });
  }
});

/* --------------------------------- Orders --------------------------------- */

router.get('/orders', (req, res) => {
  try {
    const { status } = req.query;
    const rows = status ? getOrdersByStatusStmt.all(String(status)) : getAllOrdersStmt.all();
    const orders = rows.map((order) => {
      const items = getOrderItemsByOrderStmt.all(order.id);
      const customer = getUserById.get(order.userId);
      return formatOrder(order, items, customer);
    });
    return res.json({ success: true, count: orders.length, orders });
  } catch (error) {
    console.error('Admin order list error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load orders.' });
  }
});

router.patch('/orders/:id/status', async (req, res) => {
  try {
    const { status, note } = req.body || {};
    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${ORDER_STATUSES.join(', ')}.`
      });
    }

    const found = loadOrderWithItems(req.params.id);
    if (!found) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    if (found.order.status === status) {
      return res.json({ success: true, order: formatOrder(found.order, found.items, found.customer) });
    }

    if (status === 'Cancelled') {
      if (found.order.status === 'Delivered') {
        return res.status(409).json({ success: false, message: 'Delivered orders cannot be cancelled.' });
      }
      cancelOrderTransaction(found.order.id, note || 'Cancelled by store');
    } else {
      if (found.order.status === 'Cancelled') {
        return res.status(409).json({ success: false, message: 'Cancelled orders cannot be reopened.' });
      }
      updateOrderStatusStmt.run({
        id: found.order.id,
        status,
        now: new Date().toISOString()
      });
    }

    const updated = getOrderByIdStmt.get(found.order.id);
    const formatted = formatOrder(updated, found.items, found.customer);

    // Keep the customer informed; a mail failure must not fail the status change
    await sendOrderStatusEmail({
      order: formatted,
      customer: found.customer,
      status,
      note
    });

    return res.json({ success: true, order: formatted });
  } catch (error) {
    console.error('Admin order status error:', error);
    return res
      .status(error.statusCode || 500)
      .json({ success: false, message: error.message || 'Failed to update order status.' });
  }
});

router.patch('/orders/:id/payment', (req, res) => {
  try {
    const { paymentStatus, paymentReference } = req.body || {};
    if (!PAYMENT_STATUSES.includes(paymentStatus)) {
      return res.status(400).json({
        success: false,
        message: `Payment status must be one of: ${PAYMENT_STATUSES.join(', ')}.`
      });
    }

    const found = loadOrderWithItems(req.params.id);
    if (!found) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    updatePaymentStatusStmt.run({
      id: found.order.id,
      paymentStatus,
      paymentReference:
        paymentReference !== undefined
          ? String(paymentReference).slice(0, 120)
          : found.order.paymentReference,
      now: new Date().toISOString()
    });

    const updated = getOrderByIdStmt.get(found.order.id);
    return res.json({ success: true, order: formatOrder(updated, found.items, found.customer) });
  } catch (error) {
    console.error('Admin payment update error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update payment status.' });
  }
});

// Edit the delivery details of an order (typos, phone corrections, address changes)
router.patch('/orders/:id/details', (req, res) => {
  try {
    const found = loadOrderWithItems(req.params.id);
    if (!found) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const body = req.body || {};
    const shippingName = String(body.shippingName ?? found.order.shippingName ?? '').trim();
    const shippingPhone = String(body.shippingPhone ?? found.order.shippingPhone ?? '').trim();
    const shippingAddress = String(body.shippingAddress ?? found.order.shippingAddress ?? '').trim();
    const shippingPincode = String(body.shippingPincode ?? found.order.shippingPincode ?? '').trim();

    const errors = [];
    if (shippingName.length < 2) errors.push('Customer name must be at least 2 characters.');
    if (!/^\d{10}$/.test(shippingPhone)) errors.push('Phone must be exactly 10 digits.');
    if (shippingAddress.length < 5) errors.push('Delivery address must be at least 5 characters.');
    if (shippingPincode && !/^\d{6}$/.test(shippingPincode)) errors.push('PIN code must be exactly 6 digits.');
    if (errors.length) {
      return res.status(400).json({ success: false, message: errors.join(' '), errors });
    }

    updateOrderDetailsStmt.run({
      id: found.order.id,
      shippingName,
      shippingPhone,
      shippingAddress,
      shippingPincode: shippingPincode || null,
      now: new Date().toISOString()
    });

    const updated = getOrderByIdStmt.get(found.order.id);
    return res.json({
      success: true,
      message: 'Delivery details updated.',
      order: formatOrder(updated, found.items, found.customer)
    });
  } catch (error) {
    console.error('Admin order details error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update delivery details.' });
  }
});

router.post('/orders/:id/notify', async (req, res) => {
  try {
    const found = loadOrderWithItems(req.params.id);
    if (!found) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const formatted = formatOrder(found.order, found.items, found.customer);
    const [result, customerResult, n8nResult] = await Promise.all([
      sendNewOrderEmail({
        order: formatted,
        items: formatted.items,
        customer: found.customer
      }),
      sendOrderConfirmationEmail({
        order: formatted,
        items: formatted.items,
        customer: found.customer
      }),
      triggerOrderWebhook({
        order: formatted,
        items: formatted.items,
        customer: found.customer
      })
    ]);
    const sent = Boolean(result.sent || n8nResult.triggered);
    const customerEmailSent = Boolean(customerResult.sent);

    return res.json({
      success: true,
      sent,
      customerEmailSent,
      n8n: n8nResult,
      message: sent
        ? customerEmailSent
          ? 'Order notification sent to the store inbox and customer email.'
          : 'Order notification sent to the store inbox (customer confirmation skipped/failed — check email log).'
        : 'Email was not sent. Check SMTP or n8n webhook settings and the email log.'
    });
  } catch (error) {
    console.error('Admin order notify error:', error);
    return res.status(500).json({ success: false, message: 'Failed to send the order email.' });
  }
});

/* ---------------------------- Delete order history ------------------------ */

// Permanently delete one order. Admins may do this for single orders.
router.delete('/orders/:id', (req, res) => {
  try {
    const found = loadOrderWithItems(req.params.id);
    if (!found) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const order = deleteOrderTransaction(found.order.id);
    const restocked = !['Delivered', 'Cancelled'].includes(order.status);
    return res.json({
      success: true,
      message: restocked
        ? `Order ${order.id} deleted and its stock returned to inventory.`
        : `Order ${order.id} deleted from history.`
    });
  } catch (error) {
    console.error('Admin order delete error:', error);
    return res
      .status(error.statusCode || 500)
      .json({ success: false, message: error.message || 'Failed to delete the order.' });
  }
});

// Wipe the entire order history. Owner only, and only with an explicit confirmation.
router.delete('/orders', (req, res) => {
  try {
    if (req.user.role !== 'owner') {
      return res.status(403).json({
        success: false,
        message: 'Only the store owner can delete the whole order history.'
      });
    }
    if (req.query.confirm !== 'yes') {
      return res.status(400).json({
        success: false,
        message: 'Deleting every order requires confirm=yes in the request.'
      });
    }

    const deleted = deleteAllOrdersTransaction();
    return res.json({
      success: true,
      deleted,
      message: deleted
        ? `Deleted ${deleted} order${deleted === 1 ? '' : 's'} and returned unshipped stock to inventory.`
        : 'There were no orders to delete.'
    });
  } catch (error) {
    console.error('Admin order history delete error:', error);
    return res.status(500).json({ success: false, message: 'Failed to clear the order history.' });
  }
});

/* -------------------------------- Customers ------------------------------- */

router.get('/customers', (req, res) => {
  try {
    return res.json({ success: true, customers: listUsersStmt.all() });
  } catch (error) {
    console.error('Admin customer list error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load customers.' });
  }
});

/* ------------------------------- Team access ------------------------------ */

// Change a user's role: customer -> admin -> owner. Owner only.
router.patch('/users/:id/role', requireOwner, (req, res) => {
  try {
    const { role } = req.body || {};
    if (!['customer', 'admin', 'owner'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Role must be one of: customer, admin, owner.'
      });
    }

    const target = getUserRowByIdStmt.get(req.params.id);
    if (!target) {
      return res.status(404).json({ success: false, message: 'Account not found.' });
    }

    if (target.id === req.user.id) {
      return res.status(400).json({ success: false, message: 'You cannot change your own role.' });
    }

    if (target.role === role) {
      return res.json({ success: true, message: 'Role unchanged.', user: getUserById.get(target.id) });
    }

    if (target.role === 'owner' && role !== 'owner' && countOwnersStmt.get().count <= 1) {
      return res.status(409).json({
        success: false,
        message: 'This is the only owner account. Promote another owner before changing this one.'
      });
    }

    updateUserRole.run({ role, id: target.id });
    return res.json({
      success: true,
      message: `${target.name} is now ${role === 'owner' ? 'an owner' : role === 'admin' ? 'an admin' : 'a customer'}.`,
      user: getUserById.get(target.id)
    });
  } catch (error) {
    console.error('Admin role update error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update the account role.' });
  }
});

// Enable or disable an account. Owner only.
router.patch('/users/:id/status', requireOwner, (req, res) => {
  try {
    const isActive = req.body?.isActive;
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ success: false, message: 'isActive must be true or false.' });
    }

    const target = getUserRowByIdStmt.get(req.params.id);
    if (!target) {
      return res.status(404).json({ success: false, message: 'Account not found.' });
    }

    if (target.id === req.user.id) {
      return res.status(400).json({ success: false, message: 'You cannot disable your own account.' });
    }

    updateUserActiveStmt.run({ isActive: isActive ? 1 : 0, id: target.id });
    return res.json({
      success: true,
      message: isActive ? `${target.name} can sign in again.` : `${target.name} has been disabled and can no longer sign in.`,
      user: getUserById.get(target.id)
    });
  } catch (error) {
    console.error('Admin account status error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update the account status.' });
  }
});

router.get('/logins', (req, res) => {
  try {
    return res.json({ success: true, logins: listLoginsStmt.all() });
  } catch (error) {
    console.error('Admin logins list error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load login history.' });
  }
});

router.get('/emails', (req, res) => {
  try {
    return res.json({ success: true, emails: listEmailLogStmt.all() });
  } catch (error) {
    console.error('Admin email log error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load the email log.' });
  }
});

export default router;
