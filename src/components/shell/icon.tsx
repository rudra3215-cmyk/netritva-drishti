import {
  Clapperboard,
  FileCheck2,
  Gauge,
  Languages,
  LayoutDashboard,
  ListChecks,
  MapPinned,
  MonitorPlay,
  Presentation,
  Settings,
  Smartphone,
  Stamp,
  Vote,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  Clapperboard,
  FileCheck2,
  Gauge,
  Languages,
  LayoutDashboard,
  ListChecks,
  MapPinned,
  MonitorPlay,
  Presentation,
  Settings,
  Smartphone,
  Stamp,
  Vote,
};

export function NavIcon({ name, className }: { name: string; className?: string }) {
  const I = ICONS[name] ?? LayoutDashboard;
  return <I className={className} aria-hidden />;
}
