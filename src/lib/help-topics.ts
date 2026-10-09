import { DELIVERY_FEE_GHS } from "./catalog-types";

export type HelpTopic = {
  id: string;
  question: string;
  /** Numbered steps, or a short paragraph when there is only one thing to say. */
  steps: string[];
  action?: {
    label: string;
    to: "/shop" | "/finder" | "/trade-in" | "/account" | "/contact" | "/delivery-warranty";
  };
};

// One word per idea: it's always "bag" (never cart/basket), "trade in", "UK used", "brand new".
export const HELP_TOPICS: HelpTopic[] = [
  {
    id: "buy",
    question: "How do I buy something?",
    steps: [
      "Open the Shop and tap a phone or device.",
      "Choose the storage, SIM type and colour you want.",
      "Tap Add to bag, then Go to checkout.",
      "Type where it should be delivered and pay with Paystack.",
    ],
    action: { label: "Open the shop", to: "/shop" },
  },
  {
    id: "choose",
    question: "I don't know which phone to get",
    steps: [
      "Open Help me choose.",
      "Write what you need in your own words, for example: a phone with a good camera under GH₵8,000.",
      "We suggest up to three phones that are in stock and fit your budget.",
    ],
    action: { label: "Help me choose", to: "/finder" },
  },
  {
    id: "pay",
    question: "How do I pay?",
    steps: [
      "At checkout, tap Pay with Paystack.",
      "Pick card or mobile money on the Paystack page.",
      "You come straight back to us with your receipt. We never see your card or mobile money details.",
    ],
  },
  {
    id: "delivery",
    question: "How long does delivery take, and what does it cost?",
    steps: [
      `Delivery is 1 to 3 working days anywhere in Ghana, for a flat GH₵${DELIVERY_FEE_GHS} per order.`,
      "There is no shop to visit. A rider or courier brings it to your address.",
    ],
    action: { label: "Delivery and warranty", to: "/delivery-warranty" },
  },
  {
    id: "used",
    question: "What does “UK used” mean?",
    steps: [
      "These are phones from the UK that we open and test across 42 checkpoints before we sell them.",
      "Each one is graded A or A-, with battery health and condition written down.",
      "UK used phones come with 3 months of M.tech cover. Brand new phones are sealed and come with a 12-month warranty.",
    ],
  },
  {
    id: "sim",
    question: "eSIM or Physical SIM: which should I choose?",
    steps: [
      "Physical SIM works like any phone you have used: you put a SIM card in the tray.",
      "eSIM has no card. Your network switches your number on digitally. Check that your network supports eSIM first.",
      "Not sure? Choose Physical SIM, or ask us on WhatsApp.",
    ],
    action: { label: "Ask us", to: "/contact" },
  },
  {
    id: "stock",
    question: "A phone says “Ask if it's in stock”",
    steps: [
      "That model is in our catalogue, but we have none ready to ship right now.",
      "Tap the button. WhatsApp opens with your question already written, and we reply with price and arrival time.",
    ],
    action: { label: "Contact us", to: "/contact" },
  },
  {
    id: "trade",
    question: "How do I trade in my phone?",
    steps: [
      "Open Trade in and choose your phone.",
      "Answer a few honest questions: does it turn on, does it have cracks, does anything not work.",
      "Turn off Find My on your phone first. We can't accept a phone that is still signed in to iCloud.",
      "See what it is worth in cedis, then book. We message you to arrange pickup.",
    ],
    action: { label: "Start a trade-in", to: "/trade-in" },
  },
  {
    id: "orders",
    question: "Where is my order?",
    steps: [
      "Open Account and sign in with the email you used at checkout.",
      "Your orders appear with a progress bar from Paid to Delivered.",
      "No account yet? Create one with the same email and your past orders show up automatically.",
    ],
    action: { label: "Open my orders", to: "/account" },
  },
  {
    id: "password",
    question: "I forgot my password",
    steps: [
      "Open Account and tap Sign in.",
      "Type your email, then tap Forgot password.",
      "Open the email we send and choose a new password.",
    ],
    action: { label: "Open account", to: "/account" },
  },
  {
    id: "contact",
    question: "How do I talk to someone?",
    steps: [
      "Message us on WhatsApp. We usually answer within the hour, 9am to 8pm.",
      "You can also find us on TikTok and Instagram.",
    ],
    action: { label: "Contact us", to: "/contact" },
  },
];
