import type { Brand, ProjectScreens } from "../types";

const brand: Brand = {
  name: "Cartwheel",
  mark: "wheel",
  primary: "#B4532A",
  onPrimary: "#FFFFFF",
  accent: "#F6E7D3",
  ink: "#2A211C",
  muted: "#7A6D64",
  canvas: "#FBF6EF",
  surface: "#FFFFFF",
  line: "#EDE4D8",
  sidebar: { bg: "#FFFFFF", ink: "#2A211C", activeBg: "#F6E7D3", activeInk: "#B4532A" },
  font: 'Seravek, "Avenir Next", system-ui, sans-serif',
  display: '"Iowan Old Style", Georgia, serif',
  radius: 14,
};

const TINT = { mug: "#DCE6DF", board: "#F1E6D6", throw: "#EFE3DA", bowl: "#ECE7DF", vase: "#E2EAF0", planter: "#E3EADB", carafe: "#E1ECEF", candle: "#EEE4D6" };

export const cartwheel: ProjectScreens = {
  slug: "cartwheel",
  brand,
  screens: [
    {
      caption: "Storefront home: the autumn collection and picks based on what the shopper viewed",
      spec: {
        template: "marketing",
        announcement: "Free delivery over $60 · Easy 30-day returns",
        links: ["New in", "Kitchen", "Living", "Outdoor", "Gifts", "Journal"],
        cta: "Bag · 2",
        hero: {
          eyebrow: "Autumn at home",
          title: "Slow mornings, made by hand",
          body: "Stoneware, linen and oak from small makers. Every piece is chosen to be used every day, for years.",
          primary: "Shop the collection",
          secondary: "Meet the makers",
          visual: {
            kind: "products",
            items: [
              { name: "Stoneware mug", price: "$28", art: "mug", tint: TINT.mug, tag: "Bestseller" },
              { name: "Terracotta planter", price: "$34", art: "planter", tint: TINT.planter },
              { name: "Glass carafe", price: "$42", art: "carafe", tint: TINT.carafe, tag: "New" },
            ],
          },
        },
        section: {
          title: "Picked for you",
          sub: "Based on the oak board and linen you looked at",
          action: "See all",
          kind: "products",
          products: [
            { name: "Oak serving board", price: "$48", art: "board", tint: TINT.board, tag: "You viewed this", note: "Hand-oiled oak" },
            { name: "Linen throw", price: "$96", art: "throw", tint: TINT.throw, note: "Stonewashed linen" },
            { name: "Stoneware bowls", price: "$54", art: "bowl", tint: TINT.bowl, note: "Set of four" },
            { name: "Glass vase", price: "$38", art: "vase", tint: TINT.vase, note: "Mouth-blown glass" },
          ],
        },
      },
    },
    {
      caption: "One-page checkout: contact, delivery, payment and the order summary on one screen",
      flow: "checkout",
      spec: {
        template: "detail",
        chrome: { kind: "site", links: [], steps: ["Bag", "Checkout", "Done"], activeStep: 1 },
        title: "Checkout",
        subtitle: "Have an account? Sign in to fill this in for you.",
        main: [
          {
            kind: "form",
            title: "Contact",
            fields: [
              { label: "Email", value: "sam.rivera@example.com" },
              { label: "Create an account with these details", value: "Track orders and check out faster next time", type: "toggle", on: true },
            ],
          },
          {
            kind: "form",
            title: "Delivery",
            fields: [
              { label: "First name", value: "Sam", half: true },
              { label: "Last name", value: "Rivera", half: true },
              { label: "Address", value: "214 Alder Street, Apt 3B" },
              { label: "City", value: "Portland", half: true },
              { label: "ZIP code", value: "97205", half: true },
              { label: "Standard · Free", value: "Arrives Thu 14 – Mon 18 Nov", type: "choice", on: true, half: true },
              { label: "Express · $12", value: "Arrives tomorrow", type: "choice", half: true },
            ],
          },
          {
            kind: "form",
            title: "Payment",
            fields: [
              { label: "Card number", value: "•••• •••• •••• 4821" },
              { label: "Expiry", value: "09 / 28", half: true },
              { label: "Security code", value: "•••", half: true },
            ],
          },
        ],
        aside: [
          {
            kind: "order",
            title: "Order summary",
            items: [
              { name: "Oak serving board", meta: "Large · Qty 1", price: "$48.00", art: "board", tint: TINT.board },
              { name: "Stoneware mug", meta: "Sage · Qty 2", price: "$56.00", art: "mug", tint: TINT.mug },
              { name: "Linen throw", meta: "Clay · Qty 1", price: "$96.00", art: "throw", tint: TINT.throw },
            ],
            lines: [
              { label: "Subtotal", value: "$200.00" },
              { label: "Delivery", value: "Free" },
              { label: "Tax", value: "$16.00" },
            ],
            total: { label: "Total", value: "$216.00" },
            action: "Pay $216.00",
          },
          { kind: "note", title: "Gift note", body: "Add a handwritten note and we'll leave prices off the packing slip." },
        ],
      },
    },
    {
      caption: "Shopping app: product page with matching picks, the bag and express checkout",
      flow: "checkout",
      spec: {
        template: "mobile",
        backdrop: "linear-gradient(160deg,#F5EADC 0%,#EAD7C3 100%)",
        headline: { eyebrow: "Shopping app", title: "Browse, bag and pay with one thumb", ink: "#2A211C" },
        phones: [
          {
            label: "Product",
            blocks: [
              { kind: "header", title: "Kitchen", back: true, action: "bag" },
              {
                kind: "product",
                art: "mug",
                tint: TINT.mug,
                name: "Stoneware mug",
                price: "$28",
                note: "Handmade in Portland · 350 ml",
                swatches: ["#5F7F72", "#C8754E", "#2F3B35", "#EADCC6"],
              },
              { kind: "section", title: "Goes well with", action: "See all" },
              {
                kind: "tiles",
                items: [
                  { art: "bowl", tint: TINT.bowl, name: "Stoneware bowls", price: "$54" },
                  { art: "carafe", tint: TINT.carafe, name: "Glass carafe", price: "$42" },
                ],
              },
            ],
            footer: [{ kind: "cta", label: "Add to bag · $28", icon: "bag" }],
          },
          {
            label: "Bag",
            blocks: [
              { kind: "header", title: "Your bag", sub: "3 items", back: true },
              {
                kind: "rows",
                items: [
                  { art: "mug", tint: TINT.mug, title: "Stoneware mug", sub: "Sage · Qty 2", right: "$56" },
                  { art: "board", tint: TINT.board, title: "Oak serving board", sub: "Large · Qty 1", right: "$48" },
                ],
              },
              { kind: "section", title: "Picked for you" },
              { kind: "rows", items: [{ art: "candle", tint: TINT.candle, title: "Fig leaf candle", sub: "Pairs with your mugs", right: "+ $32" }] },
              {
                kind: "summary",
                lines: [
                  { label: "Subtotal", value: "$104.00" },
                  { label: "Delivery", value: "Free" },
                ],
                total: { label: "Total", value: "$104.00" },
              },
            ],
            footer: [{ kind: "cta", label: "Checkout" }],
          },
          {
            label: "Express checkout",
            blocks: [
              { kind: "header", title: "Checkout", back: true },
              {
                kind: "rows",
                items: [
                  { icon: "pin", title: "Sam Rivera", sub: "214 Alder St, Portland", right: "Edit" },
                  { icon: "truck", title: "Standard delivery", sub: "Thu 14 – Mon 18 Nov", right: "Free" },
                  { icon: "card", title: "Card ending 4821", sub: "Billing same as delivery", right: "Change" },
                ],
              },
              {
                kind: "summary",
                lines: [
                  { label: "Subtotal", value: "$104.00" },
                  { label: "Delivery", value: "Free" },
                  { label: "Tax", value: "$8.32" },
                ],
                total: { label: "Total", value: "$112.32" },
              },
            ],
            footer: [{ kind: "cta", label: "Pay $112.32", icon: "lock", secondary: "Or pay with a saved wallet" }],
          },
        ],
      },
    },
  ],
};
