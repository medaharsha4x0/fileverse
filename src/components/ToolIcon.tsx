import {
  ArrowLeftRight,
  AudioLines,
  Binary,
  Braces,
  Clapperboard,
  FileCode2,
  FileDiff,
  FileImage,
  Files,
  FileSpreadsheet,
  FileText,
  FileType2,
  Film,
  FolderArchive,
  Gauge,
  Image,
  ImageDown,
  Maximize2,
  Minimize2,
  Music,
  PackageOpen,
  QrCode,
  ScanText,
  Scissors,
  SearchCode,
  SlidersHorizontal,
  Wrench,
} from 'lucide-react';
import type { LucideProps } from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<LucideProps>> = {
  ArrowLeftRight,
  AudioLines,
  Binary,
  Braces,
  Clapperboard,
  FileCode2,
  FileDiff,
  FileImage,
  Files,
  FileSpreadsheet,
  FileText,
  FileType2,
  Film,
  FolderArchive,
  Gauge,
  Image,
  ImageDown,
  Maximize2,
  Minimize2,
  Music,
  PackageOpen,
  QrCode,
  ScanText,
  Scissors,
  SearchCode,
  SlidersHorizontal,
};

interface ToolIconProps extends LucideProps {
  name: string;
}

export function ToolIcon({ name, ...props }: ToolIconProps) {
  const Icon = ICON_MAP[name] ?? Wrench;
  return <Icon {...props} />;
}
