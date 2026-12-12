export interface TagDef {
  id: string;
  label: string;
  category: string;
  icon: string;
  keywords: string[];
  defaultProblem?: boolean;
}

export const CATEGORIES = [
  "Car",
  "Comfort",
  "Building quality",
  "Amenities",
  "Access",
  "Pets",
  "Costs",
  "Daily life",
] as const;

export const TAGS: TagDef[] = [
  { id: "parking_resident", label: "Parking", category: "Car", icon: "Car", keywords: ["parking", "car park", "parking spot", "parking space"] },
  { id: "parking_visitor", label: "Visitor parking", category: "Car", icon: "SquareParking", keywords: ["visitor parking", "guest parking", "visitors parking"] },
  { id: "ev_charging", label: "EV charging", category: "Car", icon: "Zap", keywords: ["ev charging", "ev charger", "charging station", "tesla charger"] },
  { id: "traffic", label: "Traffic", category: "Car", icon: "TrafficCone", keywords: ["traffic", "traffic jam", "congestion", "rush hour"], defaultProblem: true },
  { id: "ac", label: "AC", category: "Comfort", icon: "Snowflake", keywords: ["air conditioning", "aircon", "air con", "the ac", "a/c"] },
  { id: "water", label: "Water pressure", category: "Comfort", icon: "ShowerHead", keywords: ["water pressure", "hot water", "shower pressure"] },
  { id: "noise", label: "Noise", category: "Comfort", icon: "Volume2", keywords: ["noise", "noisy", "loud", "quiet", "peaceful"] },
  { id: "construction", label: "Construction nearby", category: "Comfort", icon: "Construction", keywords: ["construction", "drilling", "building site", "under construction"], defaultProblem: true },
  { id: "leaks", label: "Leaks", category: "Building quality", icon: "Droplets", keywords: ["leak", "leaks", "leaking", "water damage", "flooded", "flooding"], defaultProblem: true },
  { id: "mould", label: "Mould", category: "Building quality", icon: "CloudFog", keywords: ["mould", "mold", "damp", "humidity inside"], defaultProblem: true },
  { id: "pests", label: "Pests", category: "Building quality", icon: "Bug", keywords: ["cockroach", "cockroaches", "bed bugs", "bedbugs", "pests", "rats", "mice", "termites"], defaultProblem: true },
  { id: "lifts", label: "Lift waits", category: "Building quality", icon: "ArrowUpDown", keywords: ["lift", "lifts", "elevator", "elevators"] },
  { id: "maintenance", label: "Maintenance", category: "Building quality", icon: "Wrench", keywords: ["maintenance", "landlord", "repair", "repairs", "broken", "facility management"] },
  { id: "pool", label: "Pool", category: "Amenities", icon: "Waves", keywords: ["pool", "swimming pool", "infinity pool"] },
  { id: "gym", label: "Gym", category: "Amenities", icon: "Dumbbell", keywords: ["gym", "fitness centre", "fitness center"] },
  { id: "sports", label: "Sports courts", category: "Amenities", icon: "Trophy", keywords: ["tennis", "padel", "basketball court", "football pitch", "running track", "jogging track", "cycling track"] },
  { id: "kids_area", label: "Kids area", category: "Amenities", icon: "Baby", keywords: ["playground", "kids area", "play area", "kids play", "children's play", "nursery"] },
  { id: "wheelchair", label: "Step-free access", category: "Access", icon: "Accessibility", keywords: ["wheelchair", "step-free", "step free", "stroller", "pram", "ramp"] },
  { id: "metro", label: "Metro walk", category: "Access", icon: "TrainFront", keywords: ["metro", "metro station", "tram", "public transport"] },
  { id: "delivery", label: "Delivery access", category: "Access", icon: "Package", keywords: ["delivery", "deliveries", "talabat", "deliveroo", "careem food", "noon delivery"] },
  { id: "pets", label: "Pets seen", category: "Pets", icon: "PawPrint", keywords: ["my dog", "dogs", "puppy", "my cat", "pet friendly", "pet-friendly", "pets"] },
  { id: "pet_area", label: "Pet area", category: "Pets", icon: "Trees", keywords: ["dog park", "pet park", "dog run", "dog walking"] },
  { id: "chiller", label: "Chiller fees", category: "Costs", icon: "Receipt", keywords: ["chiller", "empower", "district cooling", "cooling fee"], defaultProblem: true },
  { id: "bills", label: "Utility bills", category: "Costs", icon: "Banknote", keywords: ["dewa", "electricity bill", "utility bill", "utilities", "bills"] },
  { id: "crowding", label: "Crowding", category: "Daily life", icon: "Users", keywords: ["crowded", "overcrowded", "packed", "so busy", "too many people"], defaultProblem: true },
  { id: "security", label: "Security", category: "Daily life", icon: "ShieldCheck", keywords: ["security", "safe", "safety", "security guard", "concierge"] },
  { id: "view", label: "View", category: "Daily life", icon: "Eye", keywords: ["view", "sea view", "marina view", "skyline", "burj view", "sunset"] },
  { id: "shops", label: "Shops nearby", category: "Daily life", icon: "ShoppingCart", keywords: ["supermarket", "carrefour", "spinneys", "waitrose", "grocery", "mall", "restaurants", "cafes", "walking distance"] },
];

export const TAG_BY_ID: Record<string, TagDef> = Object.fromEntries(TAGS.map((t) => [t.id, t]));

export const ALL_KEYWORDS: string[] = Array.from(new Set(TAGS.flatMap((t) => t.keywords)));
