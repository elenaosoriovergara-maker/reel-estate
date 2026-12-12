export const DEALBREAKERS = [
  { id: "car", label: "Car", icon: "Car", tags: ["parking_resident", "parking_visitor", "traffic", "ev_charging"] },
  { id: "pet", label: "Pet", icon: "PawPrint", tags: ["pets", "pet_area"] },
  { id: "wheelchair", label: "Wheelchair", icon: "Accessibility", tags: ["wheelchair", "lifts", "metro"] },
  { id: "kids", label: "Kids", icon: "Baby", tags: ["kids_area", "pool", "security"] },
  { id: "wfh", label: "Work from home", icon: "Laptop", tags: ["noise", "construction", "ac", "bills"] },
  { id: "quiet", label: "Quiet", icon: "Moon", tags: ["noise", "construction", "crowding", "traffic"] },
] as const;
