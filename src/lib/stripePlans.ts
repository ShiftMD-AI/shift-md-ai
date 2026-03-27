export const stripePaymentLinks: Record<string, string> = {
  small: "https://buy.stripe.com/bJe8wO7slcIR3jd7o6d3i0c",
  growing: "https://buy.stripe.com/8x28wOaEx8sB4nh6k2d3i0d",
  mid: "https://buy.stripe.com/fZu14mdQJ8sB7zt5fYd3i0e",
  large: "https://buy.stripe.com/9B66oG5kd4cl071fUCd3i0f",
  enterprise: "https://buy.stripe.com/eVqbJ0eUN38hdXRgYGd3i0g",
  add_user: "https://buy.stripe.com/7sYeVc9At38hf1VdMud3i0h",
  add_location: "https://buy.stripe.com/14AaEWeUN9wF071aAid3i0i",
};

export const stripeAnnualPaymentLinks: Record<string, string> = {
  small: "https://buy.stripe.com/6oU7sKcMF7ox8Dx4bUd3i07",
  growing: "https://buy.stripe.com/3cIaEW13XaAJ1b5fUCd3i08",
  mid: "https://buy.stripe.com/4gM3cu281bEN4nhcIqd3i09",
  large: "https://buy.stripe.com/00waEW5kd4cl7zt37Qd3i0a",
  enterprise: "https://buy.stripe.com/28E7sK281dMV7ztcIqd3i0b",
};

export const openStripeCheckout = (tier: string, annual = false) => {
  const links = annual ? stripeAnnualPaymentLinks : stripePaymentLinks;
  const url = links[tier];
  if (url) window.open(url, "_blank");
};
