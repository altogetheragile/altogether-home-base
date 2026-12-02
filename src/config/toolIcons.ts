import { colors } from '@/theme/colors';
import {
  type LucideIcon,
  FileText,
  MessagesSquare,
  Target,
  UserCircle,
  Sparkles,
  FileSpreadsheet,
  LayoutTemplate,
  ClipboardList,
  Hexagon,
  FlaskConical,
  LineChart,
  RefreshCw,
  Map as MapIcon,
  Route,
  Network,
  LayoutGrid,
} from 'lucide-react';

export interface ToolVisual {
  icon: LucideIcon;
  color: string;
}

// Single source of truth for each tool / artifact type's icon and brand colour.
// Keyed by artifact_type where one exists, so the AI Tools Hub, the Project Tools
// menu, artifact cards and the artifact viewer all render the same icon in the
// same colour. Add a tool here once and every surface stays consistent.
export const TOOL_VISUALS: Record<string, ToolVisual> = {
  'coaching-session': { icon: MessagesSquare, color: colors.deepTeal },
  'impact-map': { icon: Target, color: colors.orange },
  persona: { icon: UserCircle, color: '#C2603A' },
  bmc: { icon: Sparkles, color: '#1A9090' },
  canvas: { icon: FileSpreadsheet, color: '#6B5FCC' },
  'business-case': { icon: FileSpreadsheet, color: '#6B5FCC' },
  'product-vision': { icon: FileSpreadsheet, color: '#6B5FCC' },
  user_story: { icon: LayoutTemplate, color: '#3F8080' },
  'product-backlog': { icon: ClipboardList, color: '#E08A4E' },
  'project-model': { icon: Hexagon, color: '#9C8A6A' },
  'probe-tracker': { icon: FlaskConical, color: colors.midTeal },
  'benefits-scorecard': { icon: LineChart, color: colors.orange },
  'ways-of-working': { icon: RefreshCw, color: '#1A9090' },
  'journey-map': { icon: MapIcon, color: '#3F8080' },
  'story-map': { icon: LayoutGrid, color: '#1A9090' },
  pattern: { icon: Route, color: '#6B5FCC' },
  'mind-map': { icon: Network, color: '#4B5563' },
};

const FALLBACK: ToolVisual = { icon: FileText, color: '#6B7280' };

export const getToolVisual = (key: string): ToolVisual => TOOL_VISUALS[key] ?? FALLBACK;
