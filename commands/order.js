const { randomUUID } = require("node:crypto");
const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} = require("discord.js");

const { getCategories, getItemsByCategory, getItemById } = require("../utils/menuData");
const { recalculateOrder, formatCurrency, roundMoney } = require("../utils/orderCalculator");

const orders = new Map();

const CUSTOM_IDS = {
  category: "order_category",
  item: "order_item",
  quantity: "order_quantity",
  add: "order_add",
  tip: "order_tip",
  tipModal: "order_tip_modal",
  toggleDelivery: "order_toggle_delivery",
  togglePickup: "order_toggle_pickup",
  togglePremium: "order_toggle_premium",
  remove: "order_remove",
  removeSelect: "order_remove_select",
  clear: "order_clear",
  checkout: "order_checkout",
  cancel: "order_cancel",
};

function createOrderState(user) {
  const categories = getCategories();
  const defaultCategory = categories[0]?.key ?? "tacos";
  const defaultItem = getItemsByCategory(defaultCategory)[0];

  const usernameSeed =
    user.username?.toLowerCase().replace(/[^a-z0-9]/g, "") || "customer";

  const order = {
    ownerId: user.id,
    orderUuid: randomUUID(),
    createdAt: new Date(),
    items: [],
    subtotal: 0,
    deliveryFee: 0,
    tax: 0,
    tip: 0,
    premium: false,
    premiumFee: 0,
    deliveryType: "Standard",
    pickup: false,
    grandTotal: 0,
    selectedCategory: defaultCategory,
    selectedItemId: defaultItem?.id ?? null,
    selectedQuantity: 1,
    removeMode: false,
    address: "14006 Inland Hill St",
    accountName: user.globalName || user.username,
    email: `${usernameSeed}@guerrillamailblock.com`,
    cardMasked: "•••• 9275",
  };

  return recalculateOrder(order);
}

function getOwnerIdFromCustomId(customId) {
  return customId?.split(":")[1] ?? null;
}

function withOwner(customId, ownerId) {
  return `${customId}:${ownerId}`;
}

function truncateLabel(text, max = 100) {
  if (text.length <= max) {
    return text;
  }

  return `${text.slice(0, Math.max(0, max - 3))}...`;
}

function ensureSelectedItem(order) {
  const items = getItemsByCategory(order.selectedCategory);

  if (order.selectedItemId && items.some((item) => item.id === order.selectedItemId)) {
    return;
  }

  order.selectedItemId = items[0]?.id ?? null;
}

function buildCategoryRow(order, disabled = false) {
  const categoryOptions = getCategories().map((category) => ({
    label: truncateLabel(`${category.emoji} ${category.label}`),
    value: category.key,
    description: truncateLabel(category.description, 100),
    default: category.key === order.selectedCategory,
  }));

  const categorySelect = new StringSelectMenuBuilder()
    .setCustomId(withOwner(CUSTOM_IDS.category, order.ownerId))
    .setPlaceholder("Select a category")
    .setDisabled(disabled)
    .addOptions(categoryOptions);

  return new ActionRowBuilder().addComponents(categorySelect);
}

function buildItemRow(order, disabled = false) {
  if (order.removeMode) {
    const removeOptions =
      order.items.length > 0
        ? order.items.map((item) => ({
            label: truncateLabel(`${item.name} (x${item.quantity})`),
            value: item.id,
            description: truncateLabel(`Remove ${item.name} from your cart.`),
          }))
        : [
            {
              label: "No items to remove",
              value: "none",
              description: "Your cart is empty.",
            },
          ];

    const removeSelect = new StringSelectMenuBuilder()
      .setCustomId(withOwner(CUSTOM_IDS.removeSelect, order.ownerId))
      .setPlaceholder("Select a cart item to remove")
      .setDisabled(disabled || order.items.length === 0)
      .addOptions(removeOptions);

    return new ActionRowBuilder().addComponents(removeSelect);
  }

  const items = getItemsByCategory(order.selectedCategory);
  const itemOptions = items.map((item) => ({
    label: truncateLabel(`${item.name} (${formatCurrency(item.price)})`),
    value: item.id,
    description: truncateLabel(item.description, 100),
    default: item.id === order.selectedItemId,
  }));

  const fallbackOptions =
    itemOptions.length > 0
      ? itemOptions
      : [
          {
            label: "No menu items available",
            value: "none",
            description: "This category is currently unavailable.",
          },
        ];

  const itemSelect = new StringSelectMenuBuilder()
    .setCustomId(withOwner(CUSTOM_IDS.item, order.ownerId))
    .setPlaceholder("Select a menu item")
    .setDisabled(disabled || itemOptions.length === 0)
    .addOptions(fallbackOptions);

  return new ActionRowBuilder().addComponents(itemSelect);
}

function buildQuantityRow(order, disabled = false) {
  const quantityOptions = Array.from({ length: 5 }, (_, index) => {
    const quantity = index + 1;
    return {
      label: `Qty ${quantity}`,
      value: quantity.toString(),
      default: order.selectedQuantity === quantity,
    };
  });

  const quantitySelect = new StringSelectMenuBuilder()
    .setCustomId(withOwner(CUSTOM_IDS.quantity, order.ownerId))
    .setPlaceholder("Select quantity")
    .setDisabled(disabled || order.removeMode)
    .addOptions(quantityOptions);

  return new ActionRowBuilder().addComponents(quantitySelect);
}

function buildControlRowOne(order, disabled = false) {
  const modifyTipButton = new ButtonBuilder()
    .setCustomId(withOwner(CUSTOM_IDS.tip, order.ownerId))
    .setLabel("💰 Modify Tip")
    .setStyle(ButtonStyle.Secondary)
    .setDisabled(disabled);

  const deliveryTypeButton = new ButtonBuilder()
    .setCustomId(withOwner(CUSTOM_IDS.toggleDelivery, order.ownerId))
    .setLabel(`🚗 Type: ${order.deliveryType}`)
    .setStyle(ButtonStyle.Primary)
    .setDisabled(disabled || order.pickup);

  const pickupButton = new ButtonBuilder()
    .setCustomId(withOwner(CUSTOM_IDS.togglePickup, order.ownerId))
    .setLabel(`📦 Pickup: ${order.pickup ? "Yes" : "No"}`)
    .setStyle(order.pickup ? ButtonStyle.Success : ButtonStyle.Secondary)
    .setDisabled(disabled);

  const premiumButton = new ButtonBuilder()
    .setCustomId(withOwner(CUSTOM_IDS.togglePremium, order.ownerId))
    .setLabel(`⚡ Premium: ${order.premium ? "Yes" : "No"}`)
    .setStyle(order.premium ? ButtonStyle.Success : ButtonStyle.Secondary)
    .setDisabled(disabled);

  return new ActionRowBuilder().addComponents(
    modifyTipButton,
    deliveryTypeButton,
    pickupButton,
    premiumButton,
  );
}

function buildControlRowTwo(order, disabled = false) {
  const addButton = new ButtonBuilder()
    .setCustomId(withOwner(CUSTOM_IDS.add, order.ownerId))
    .setLabel("➕ Add to Cart")
    .setStyle(ButtonStyle.Success)
    .setDisabled(disabled || order.removeMode || !order.selectedItemId);

  const removeButton = new ButtonBuilder()
    .setCustomId(withOwner(CUSTOM_IDS.remove, order.ownerId))
    .setLabel(order.removeMode ? "↩ Back to Menu" : "🗑 Remove Item")
    .setStyle(ButtonStyle.Secondary)
    .setDisabled(disabled || order.items.length === 0);

  const clearButton = new ButtonBuilder()
    .setCustomId(withOwner(CUSTOM_IDS.clear, order.ownerId))
    .setLabel("🔄 Clear Cart")
    .setStyle(ButtonStyle.Secondary)
    .setDisabled(disabled || order.items.length === 0);

  const checkoutButton = new ButtonBuilder()
    .setCustomId(withOwner(CUSTOM_IDS.checkout, order.ownerId))
    .setLabel("✅ Checkout")
    .setStyle(ButtonStyle.Success)
    .setDisabled(disabled || order.items.length === 0);

  const cancelButton = new ButtonBuilder()
    .setCustomId(withOwner(CUSTOM_IDS.cancel, order.ownerId))
    .setLabel("❌ Cancel")
    .setStyle(ButtonStyle.Danger)
    .setDisabled(disabled);

  return new ActionRowBuilder().addComponents(
    addButton,
    removeButton,
    clearButton,
    checkoutButton,
    cancelButton,
  );
}

function buildCartLines(order) {
  if (order.items.length === 0) {
    return "• Your cart is empty.";
  }

  return order.items
    .map((item) => `• ${item.name} (x${item.quantity}) — ${formatCurrency(item.price * item.quantity)}`)
    .join("\n");
}

function buildSelectedItemSummary(order) {
  const category = getCategories().find((entry) => entry.key === order.selectedCategory);
  const item = getItemById(order.selectedItemId);

  const categoryText = category ? `${category.emoji} ${category.label}` : "N/A";
  const itemText = item ? `${item.name} (${formatCurrency(item.price)})` : "No item selected";

  return `${categoryText}\n${itemText}\nQty: ${order.selectedQuantity}`;
}

function buildBreakdown(order) {
  return [
    `Subtotal: **${formatCurrency(order.subtotal)}**`,
    `Delivery Fee: **${formatCurrency(order.deliveryFee)}**`,
    `Tax (8%): **${formatCurrency(order.tax)}**`,
    `Tip: **${formatCurrency(order.tip)}**`,
    `Premium: **${formatCurrency(order.premiumFee)}**`,
    `Grand Total: **${formatCurrency(order.grandTotal)}**`,
  ].join("\n");
}

function buildOrderEmbed(order, state = "active") {
  const embed = new EmbedBuilder().setTimestamp(new Date()).setFooter({
    text: "Powered by DealDash",
  });

  if (state === "confirmed") {
    return embed
      .setColor(0x2ecc71)
      .setTitle("✅ Order Confirmed")
      .setDescription(
        `Your order has been placed successfully.\nFinal total: **${formatCurrency(order.grandTotal)}**`,
      )
      .addFields(
        {
          name: "🪪 Order UUID",
          value: `\`${order.orderUuid}\``,
          inline: false,
        },
        {
          name: "🛒 Cart Items",
          value: buildCartLines(order),
          inline: false,
        },
        {
          name: "💵 Final Breakdown",
          value: buildBreakdown(order),
          inline: false,
        },
      );
  }

  if (state === "cancelled") {
    return embed
      .setColor(0xe74c3c)
      .setTitle("❌ Order Cancelled")
      .setDescription("Your order session has been cancelled.")
      .addFields({
        name: "🪪 Order UUID",
        value: `\`${order.orderUuid}\``,
      });
  }

  return embed
    .setColor(0x5865f2)
    .setTitle("🍽 Restaurant")
    .setDescription("Build your order and customize before checkout.")
    .addFields(
      {
        name: "🪪 Order UUID",
        value: `\`${order.orderUuid}\``,
        inline: false,
      },
      {
        name: "🎯 Current Selection",
        value: buildSelectedItemSummary(order),
        inline: true,
      },
      {
        name: "⏱ Delivery",
        value: "ASAP",
        inline: true,
      },
      {
        name: "🛒 Cart Items",
        value: buildCartLines(order),
        inline: false,
      },
      {
        name: "💵 Breakdown",
        value: buildBreakdown(order),
        inline: false,
      },
      {
        name: "📍 Delivery Address",
        value: `${order.address}`,
        inline: false,
      },
      {
        name: "⚙ Order Settings",
        value: [
          "Delivery: **ASAP**",
          `Type: **${order.pickup ? "Pickup" : order.deliveryType}**`,
          `Pickup: **${order.pickup ? "Yes" : "No"}**`,
          `Premium: **${order.premium ? "Yes" : "No"}**`,
        ].join("\n"),
        inline: true,
      },
      {
        name: "👤 Account Info",
        value: [
          `Email: **${order.email}**`,
          `Card: **${order.cardMasked}**`,
          `Account: **${order.accountName}**`,
        ].join("\n"),
        inline: true,
      },
    );
}

function buildOrderPayload(order, state = "active", disableAllComponents = false) {
  ensureSelectedItem(order);

  return {
    embeds: [buildOrderEmbed(order, state)],
    components: [
      buildCategoryRow(order, disableAllComponents),
      buildItemRow(order, disableAllComponents),
      buildQuantityRow(order, disableAllComponents),
      buildControlRowOne(order, disableAllComponents),
      buildControlRowTwo(order, disableAllComponents),
    ],
  };
}

async function rejectIfNotOwner(interaction) {
  const ownerId = getOwnerIdFromCustomId(interaction.customId);

  if (!ownerId) {
    return null;
  }

  if (ownerId !== interaction.user.id) {
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({
        content: "This order belongs to another user. Start your own with `/order`.",
        ephemeral: true,
      });
    }
    return null;
  }

  return ownerId;
}

function addItemToCart(order, itemId, quantity) {
  const menuItem = getItemById(itemId);
  if (!menuItem) {
    return false;
  }

  const existing = order.items.find((item) => item.id === itemId);
  if (existing) {
    existing.quantity += quantity;
  } else {
    order.items.push({
      id: menuItem.id,
      name: menuItem.name,
      price: menuItem.price,
      quantity,
    });
  }

  return true;
}

async function handleSelectMenu(interaction, order, ownerId) {
  switch (interaction.customId.split(":")[0]) {
    case CUSTOM_IDS.category: {
      order.selectedCategory = interaction.values[0];
      order.removeMode = false;
      ensureSelectedItem(order);
      recalculateOrder(order);
      await interaction.update(buildOrderPayload(order));
      return;
    }

    case CUSTOM_IDS.item: {
      order.selectedItemId = interaction.values[0];
      recalculateOrder(order);
      await interaction.update(buildOrderPayload(order));
      return;
    }

    case CUSTOM_IDS.quantity: {
      const selectedQuantity = Number.parseInt(interaction.values[0], 10);
      order.selectedQuantity =
        Number.isNaN(selectedQuantity) || selectedQuantity < 1 || selectedQuantity > 5
          ? 1
          : selectedQuantity;

      recalculateOrder(order);
      await interaction.update(buildOrderPayload(order));
      return;
    }

    case CUSTOM_IDS.removeSelect: {
      const itemId = interaction.values[0];
      if (itemId !== "none") {
        order.items = order.items.filter((item) => item.id !== itemId);
      }

      order.removeMode = false;
      recalculateOrder(order);
      await interaction.update(buildOrderPayload(order));
      return;
    }

    default: {
      await interaction.reply({
        content: "Unsupported order select menu interaction.",
        ephemeral: true,
      });
      return;
    }
  }
}

async function handleButton(interaction, order, ownerId) {
  const baseId = interaction.customId.split(":")[0];

  switch (baseId) {
    case CUSTOM_IDS.add: {
      ensureSelectedItem(order);

      const quantity = Math.max(1, Math.min(5, order.selectedQuantity));
      const added = addItemToCart(order, order.selectedItemId, quantity);

      if (!added) {
        await interaction.reply({
          content: "Please select an item before adding to cart.",
          ephemeral: true,
        });
        return;
      }

      order.removeMode = false;
      recalculateOrder(order);
      await interaction.update(buildOrderPayload(order));
      return;
    }

    case CUSTOM_IDS.tip: {
      const tipModal = new ModalBuilder()
        .setCustomId(withOwner(CUSTOM_IDS.tipModal, ownerId))
        .setTitle("Modify Tip");

      const tipInput = new TextInputBuilder()
        .setCustomId("tip_amount")
        .setLabel("Tip amount (USD)")
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setPlaceholder("e.g. 3.50")
        .setValue(order.tip.toFixed(2));

      const row = new ActionRowBuilder().addComponents(tipInput);
      tipModal.addComponents(row);

      await interaction.showModal(tipModal);
      return;
    }

    case CUSTOM_IDS.toggleDelivery: {
      order.deliveryType = order.deliveryType === "Standard" ? "Express" : "Standard";
      recalculateOrder(order);
      await interaction.update(buildOrderPayload(order));
      return;
    }

    case CUSTOM_IDS.togglePickup: {
      order.pickup = !order.pickup;
      recalculateOrder(order);
      await interaction.update(buildOrderPayload(order));
      return;
    }

    case CUSTOM_IDS.togglePremium: {
      order.premium = !order.premium;
      recalculateOrder(order);
      await interaction.update(buildOrderPayload(order));
      return;
    }

    case CUSTOM_IDS.remove: {
      order.removeMode = !order.removeMode;
      await interaction.update(buildOrderPayload(order));
      return;
    }

    case CUSTOM_IDS.clear: {
      order.items = [];
      order.tip = 0;
      order.removeMode = false;
      recalculateOrder(order);
      await interaction.update(buildOrderPayload(order));
      return;
    }

    case CUSTOM_IDS.checkout: {
      if (order.items.length === 0) {
        await interaction.reply({
          content: "Your cart is empty. Add items before checkout.",
          ephemeral: true,
        });
        return;
      }

      recalculateOrder(order);
      const payload = buildOrderPayload(order, "confirmed", true);
      await interaction.update(payload);
      orders.delete(ownerId);
      return;
    }

    case CUSTOM_IDS.cancel: {
      const payload = buildOrderPayload(order, "cancelled", true);
      await interaction.update(payload);
      orders.delete(ownerId);
      return;
    }

    default: {
      await interaction.reply({
        content: "Unsupported order button interaction.",
        ephemeral: true,
      });
    }
  }
}

async function handleModal(interaction, order) {
  const baseId = interaction.customId.split(":")[0];
  if (baseId !== CUSTOM_IDS.tipModal) {
    await interaction.reply({
      content: "Unsupported modal interaction.",
      ephemeral: true,
    });
    return;
  }

  const tipValue = interaction.fields.getTextInputValue("tip_amount");
  const parsedTip = roundMoney(Number.parseFloat(tipValue));

  if (!Number.isFinite(parsedTip) || parsedTip < 0 || parsedTip > 500) {
    await interaction.reply({
      content: "Tip must be a valid number between 0 and 500.",
      ephemeral: true,
    });
    return;
  }

  order.tip = parsedTip;
  recalculateOrder(order);
  await interaction.update(buildOrderPayload(order));
}

const data = new SlashCommandBuilder()
  .setName("order")
  .setDescription("Build a restaurant order with dynamic cart controls.");

async function execute(interaction) {
  const order = createOrderState(interaction.user);
  orders.set(interaction.user.id, order);
  await interaction.reply(buildOrderPayload(order));
}

async function handleInteraction(interaction) {
  const ownerId = await rejectIfNotOwner(interaction);
  if (!ownerId) {
    return;
  }

  const order = orders.get(ownerId);
  if (!order) {
    await interaction.reply({
      content: "This order session has expired. Run `/order` to start again.",
      ephemeral: true,
    });
    return;
  }

  if (interaction.isStringSelectMenu()) {
    await handleSelectMenu(interaction, order, ownerId);
    return;
  }

  if (interaction.isButton()) {
    await handleButton(interaction, order, ownerId);
    return;
  }

  if (interaction.isModalSubmit()) {
    await handleModal(interaction, order, ownerId);
  }
}

function isOrderInteraction(interaction) {
  if (!("customId" in interaction) || typeof interaction.customId !== "string") {
    return false;
  }

  return interaction.customId.startsWith("order_");
}

module.exports = {
  data,
  execute,
  handleInteraction,
  isOrderInteraction,
};
