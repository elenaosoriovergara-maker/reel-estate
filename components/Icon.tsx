import {
  Car, SquareParking, Zap, TrafficCone, Snowflake, ShowerHead, Volume2, Construction, Droplets, CloudFog, Bug, ArrowUpDown,
  Wrench, Waves, Dumbbell, Trophy, Baby, Accessibility, TrainFront, Package, PawPrint, Trees, Receipt, Banknote, Users,
  ShieldCheck, Eye, ShoppingCart, Laptop, Moon, type LucideProps,
} from "lucide-react";

const MAP = {
  Car, SquareParking, Zap, TrafficCone, Snowflake, ShowerHead, Volume2, Construction, Droplets, CloudFog, Bug, ArrowUpDown,
  Wrench, Waves, Dumbbell, Trophy, Baby, Accessibility, TrainFront, Package, PawPrint, Trees, Receipt, Banknote, Users,
  ShieldCheck, Eye, ShoppingCart, Laptop, Moon,
};

export function Icon({ name, ...props }: { name: string } & LucideProps) {
  const C = MAP[name as keyof typeof MAP] ?? Eye;
  return <C aria-hidden {...props} />;
}
