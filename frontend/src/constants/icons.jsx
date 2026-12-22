import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  GripVertical,
  Hash,
  Info,
  LayoutDashboard,
  Lightbulb,
  Loader2,
  LogOut,
  Megaphone,
  Menu,
  MessageCircle,
  MessageSquare,
  MousePointerClick,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  ScrollText,
  Send,
  Server,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';

export const ICONS = {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  GripVertical,
  Hash,
  Info,
  LayoutDashboard,
  Lightbulb,
  Loader2,
  LogOut,
  Megaphone,
  Menu,
  MessageCircle,
  MessageSquare,
  MousePointerClick,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  ScrollText,
  Send,
  Server,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
  X,
};

export function Icon({ name, ...props }) {
  const Component = ICONS[name] || Sparkles;
  return <Component aria-hidden="true" {...props} />;
}

export function LogoMark({ size = 36 }) {
  return (
    <span className="logo-mark" style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 64 64" width={size * 0.72} height={size * 0.72} fill="none">
        <path
          d="M20 16h15.5c6.2 0 10.5 3.2 10.5 8.2 0 3.3-2 5.9-5.2 7.1 4.1 1.1 6.4 4.1 6.4 8.3 0 6.1-4.5 9.4-11.6 9.4H20V16zm8 7.2v7h6.2c2.4 0 4-1.2 4-3.5s-1.6-3.5-4-3.5H28zm0 13.3v8h7.2c2.9 0 4.7-1.3 4.7-4s-1.8-4-4.7-4H28z"
          fill="currentColor"
        />
      </svg>
    </span>
  );
}
