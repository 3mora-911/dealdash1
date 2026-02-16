const TAX_RATE = 0.08;
const STANDARD_DELIVERY_FEE = 0;
const EXPRESS_DELIVERY_FEE = 4.99;
const PREMIUM_FEE = 6.99;

function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function calculateOrderTotals(order) {
  const subtotal = roundMoney(
    order.items.reduce((sum, item) => sum + item.price * item.quantity, 0),
  );

  const deliveryFee = order.pickup
    ? STANDARD_DELIVERY_FEE
    : order.deliveryType === "Express"
      ? EXPRESS_DELIVERY_FEE
      : STANDARD_DELIVERY_FEE;

  const premiumFee = order.premium ? PREMIUM_FEE : 0;
  const tax = roundMoney(subtotal * TAX_RATE);
  const tip = roundMoney(order.tip || 0);

  const grandTotal = roundMoney(subtotal + deliveryFee + tax + tip + premiumFee);

  return {
    subtotal,
    deliveryFee: roundMoney(deliveryFee),
    tax,
    tip,
    premiumFee: roundMoney(premiumFee),
    grandTotal,
  };
}

function recalculateOrder(order) {
  const totals = calculateOrderTotals(order);

  order.subtotal = totals.subtotal;
  order.deliveryFee = totals.deliveryFee;
  order.tax = totals.tax;
  order.tip = totals.tip;
  order.premiumFee = totals.premiumFee;
  order.grandTotal = totals.grandTotal;

  return order;
}

function formatCurrency(value) {
  return `$${roundMoney(value).toFixed(2)}`;
}

module.exports = {
  TAX_RATE,
  STANDARD_DELIVERY_FEE,
  EXPRESS_DELIVERY_FEE,
  PREMIUM_FEE,
  calculateOrderTotals,
  recalculateOrder,
  formatCurrency,
  roundMoney,
};
