export const lkr = (value: number) => `Rs. ${Math.round(value).toLocaleString("en-US")}`;

export const discountPercent = (price: number, compareAt?: number) =>
  compareAt && compareAt > price ? Math.round(((compareAt - price) / compareAt) * 100) : 0;

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const FREE_SHIPPING_THRESHOLD = 1999;
export const SHIPPING_FEE = 99;

export const shippingFor = (subtotal: number) =>
  subtotal === 0 || subtotal > FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
