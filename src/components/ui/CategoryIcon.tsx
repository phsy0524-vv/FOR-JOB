import {
  BarChart3,
  Briefcase,
  ClipboardList,
  FileText,
  FlaskConical,
  GraduationCap,
  Leaf,
  Map,
  Plane,
  Route,
  ScanLine,
  Sprout,
  TreePine,
  type LucideIcon,
} from 'lucide-react'

/** 직무 카테고리 데이터의 icon 문자열 → 아이콘 컴포넌트. 새 아이콘은 여기에 추가합니다. */
const ICONS: Record<string, LucideIcon> = {
  TreePine,
  ClipboardList,
  FileText,
  Map,
  Plane,
  Route,
  ScanLine,
  BarChart3,
  Leaf,
  Sprout,
  FlaskConical,
  Briefcase,
  GraduationCap,
}

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Briefcase
  return <Icon className={className} aria-hidden />
}
