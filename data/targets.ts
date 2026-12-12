import type { Target } from "../lib/pipeline";

export const TARGETS: Target[] = [
  { slug: "dubai-marina", name: "Dubai Marina", area: "Dubai Marina", kind: "area", aliases: ["dubai marina"], listingSays: ["pool", "gym", "parking_resident"] },
  { slug: "jlt", name: "JLT", area: "Jumeirah Lake Towers", kind: "area", aliases: ["jlt", "jumeirah lake towers", "jumeirah lakes towers"], listingSays: ["metro", "pool", "parking_resident"] },
  { slug: "jvc", name: "JVC", area: "Jumeirah Village Circle", kind: "area", aliases: ["jvc", "jumeirah village circle"], listingSays: ["pool", "gym", "parking_resident"] },
  { slug: "business-bay", name: "Business Bay", area: "Business Bay", kind: "area", aliases: ["business bay"], listingSays: ["view", "pool", "gym"] },
  { slug: "downtown-dubai", name: "Downtown Dubai", area: "Downtown", kind: "area", aliases: ["downtown dubai"], listingSays: ["view", "metro", "pool"] },
  { slug: "international-city", name: "International City", area: "International City", kind: "area", aliases: ["international city"], listingSays: ["parking_resident", "shops", "security"] },
  { slug: "al-barsha", name: "Al Barsha", area: "Al Barsha", kind: "area", aliases: ["al barsha"], listingSays: ["metro", "shops", "parking_resident"] },
  { slug: "discovery-gardens", name: "Discovery Gardens", area: "Discovery Gardens", kind: "area", aliases: ["discovery gardens"], listingSays: ["metro", "parking_resident", "pool"] },
  { slug: "palm-jumeirah", name: "Palm Jumeirah", area: "Palm Jumeirah", kind: "area", aliases: ["palm jumeirah"], listingSays: ["view", "pool", "gym"] },
  { slug: "dubai-hills", name: "Dubai Hills", area: "Dubai Hills Estate", kind: "area", aliases: ["dubai hills"], listingSays: ["kids_area", "pool", "gym"] },
  { slug: "dip", name: "Dubai Investments Park", area: "DIP", kind: "area", aliases: ["dip", "dubai investments park", "dubai investment park"], listingSays: ["parking_resident", "shops", "metro"] },
  { slug: "ritaj", name: "Ritaj", area: "Dubai Investments Park", kind: "building", aliases: ["ritaj", "ritaj dip", "al ritaj", "ritaj tower", "ritaj dubai investments park"], listingSays: ["pool", "gym", "parking_resident"] },
];
