export interface PresetBrief {
  id: string;
  label: string;
  text: string;
}

export const PRESET_BRIEFS: PresetBrief[] = [
  {
    id: "vague",
    label: "Vague Bakery",
    text: "We run a small neighborhood bakery and want a nice modern website soon. It should show our pastries and make it easier for people to order cakes. We don't have a huge budget but want it to look professional, maybe like other bakeries in town.",
  },
  {
    id: "clear",
    label: "Maple Street Spec",
    text: "Create a responsive ordering website for Maple Street Bakery, launching by September 15, 2026. The $8,000 budget covers a menu catalog, cart, stripe checkout, and admin dashboard. Target audience is local residents within 5 miles on mobile and web. Copy and branding provided by client. Final sign-off by owner Clara Miller on staging review.",
  },
  {
    id: "contradictory",
    label: "Contradictory Scope",
    text: "Build a custom bakery ordering app for iOS and Android with loyalty points and delivery tracking. We need to launch tomorrow, budget is $1,500. We don't have any copy or branding assets ready, and we haven't decided who will deliver or sign off yet, but it must be fully featured.",
  },
  {
    id: "edge",
    label: "Montréal Edge",
    text: "Please refresh Café Étoile's landing page for our Montréal shop. Launch by 2026年7月1日; budget is €4,500. Show the seasonal menu. Must be accessible, multilingual (FR/EN), and optimized for mobile browsers.",
  },
];
