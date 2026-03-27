export const stripePaymentLinks: Record<string, string> = {
  small: "https://buy.stripe.com/test_bJe7sLe0JecR8qIbLjaEE00",
  growing: "https://buy.stripe.com/test_00w5kD9Kt0m1bCUaHfaEE01",
  mid: "https://buy.stripe.com/test_cNidR9f4N4Ch8qI8z7aEE02",
  large: "https://buy.stripe.com/test_cNicN52i1ecRcGYcPnaEE03",
  enterprise: "https://buy.stripe.com/test_8x2eVd9Ktb0F7mE7v3aEE04",
  add_user: "https://buy.stripe.com/test_5kQ4gz09T3yd9uMcPnaEE05",
  add_location: "https://buy.stripe.com/test_7sY6oHf4N0m1dL27v3aEE06",
};

/** Annual payment links — TODO: replace with real Stripe annual price links */
export const stripeAnnualPaymentLinks: Record<string, string> = {
  small: "https://buy.stripe.com/test_bJe7sLe0JecR8qIbLjaEE00",
  growing: "https://buy.stripe.com/test_00w5kD9Kt0m1bCUaHfaEE01",
  mid: "https://buy.stripe.com/test_cNidR9f4N4Ch8qI8z7aEE02",
  large: "https://buy.stripe.com/test_cNicN52i1ecRcGYcPnaEE03",
  enterprise: "https://buy.stripe.com/test_8x2eVd9Ktb0F7mE7v3aEE04",
};

export const openStripeCheckout = (tier: string, annual = false) => {
  const links = annual ? stripeAnnualPaymentLinks : stripePaymentLinks;
  const url = links[tier];
  if (url) window.open(url, "_blank");
};
