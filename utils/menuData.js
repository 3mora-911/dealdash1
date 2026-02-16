const MENU_DATA = {
  tacos: {
    key: "tacos",
    label: "Tacos",
    emoji: "🌮",
    description: "Street tacos and house specialties.",
    items: [
      {
        id: "quesabirria_tacos",
        name: "Quesabirria Tacos",
        price: 20.99,
        description: "Braised beef, melted cheese, consommé dip.",
      },
      {
        id: "chicken_tacos",
        name: "Chicken Tacos",
        price: 12.99,
        description: "Grilled chicken, pico de gallo, crema.",
      },
      {
        id: "steak_tacos",
        name: "Steak Tacos",
        price: 14.99,
        description: "Seared steak, onions, cilantro, salsa verde.",
      },
    ],
  },
  burgers: {
    key: "burgers",
    label: "Burgers",
    emoji: "🍔",
    description: "Smash burgers and signature stacks.",
    items: [
      {
        id: "classic_burger",
        name: "Classic Burger",
        price: 10.99,
        description: "Beef patty, lettuce, tomato, house sauce.",
      },
      {
        id: "double_cheese_burger",
        name: "Double Cheese Burger",
        price: 13.99,
        description: "Double patty, cheddar, pickles, onion.",
      },
    ],
  },
  pizza: {
    key: "pizza",
    label: "Pizza",
    emoji: "🍕",
    description: "Hand-tossed pies and gourmet slices.",
    items: [
      {
        id: "margherita_pizza",
        name: "Margherita Pizza",
        price: 15.99,
        description: "Fresh mozzarella, basil, tomato sauce.",
      },
      {
        id: "pepperoni_pizza",
        name: "Pepperoni Pizza",
        price: 17.99,
        description: "Classic pepperoni and mozzarella blend.",
      },
      {
        id: "bbq_chicken_pizza",
        name: "BBQ Chicken Pizza",
        price: 18.49,
        description: "BBQ chicken, red onions, cilantro.",
      },
    ],
  },
  drinks: {
    key: "drinks",
    label: "Drinks",
    emoji: "🥤",
    description: "Refreshing beverages and smoothies.",
    items: [
      {
        id: "soda_combo",
        name: "Fountain Soda",
        price: 2.99,
        description: "Chilled soft drink, regular size.",
      },
      {
        id: "sparkling_lemonade",
        name: "Sparkling Lemonade",
        price: 4.5,
        description: "Citrus lemonade with sparkling water.",
      },
      {
        id: "mango_smoothie",
        name: "Mango Smoothie",
        price: 5.99,
        description: "Fresh mango blend with ice.",
      },
    ],
  },
  sides: {
    key: "sides",
    label: "Sides",
    emoji: "🍟",
    description: "Crispy sides and snack extras.",
    items: [
      {
        id: "loaded_fries",
        name: "Loaded Fries",
        price: 6.99,
        description: "Cheese sauce, scallions, bacon bits.",
      },
      {
        id: "onion_rings",
        name: "Onion Rings",
        price: 5.99,
        description: "Golden-fried onion rings with dip.",
      },
      {
        id: "mozzarella_sticks",
        name: "Mozzarella Sticks",
        price: 7.49,
        description: "Served with marinara sauce.",
      },
    ],
  },
};

const CATEGORY_ORDER = ["tacos", "burgers", "pizza", "drinks", "sides"];

function getCategories() {
  return CATEGORY_ORDER.map((key) => MENU_DATA[key]).filter(Boolean);
}

function getItemsByCategory(categoryKey) {
  return MENU_DATA[categoryKey]?.items ?? [];
}

function getItemById(itemId) {
  for (const category of Object.values(MENU_DATA)) {
    const item = category.items.find((entry) => entry.id === itemId);
    if (item) {
      return { ...item, category: category.key };
    }
  }

  return null;
}

module.exports = {
  MENU_DATA,
  getCategories,
  getItemsByCategory,
  getItemById,
};
