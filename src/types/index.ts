export type ThemeMode = 'light' | 'dark' | 'system';

export type ToolCategoryId =
  | 'pdf'
  | 'image'
  | 'video'
  | 'audio'
  | 'archive'
  | 'ocr'
  | 'utilities';

export type ToolAvailability = 'live' | 'upcoming';

export interface ToolDefinition {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  description: string;
  category: ToolCategoryId;
  route: string;
  iconName: string;
  acceptedExtensions: string[];
  acceptedMimePrefixes: string[];
  outputFormats: string[];
  keywords: string[];
  popular?: boolean;
  availability: ToolAvailability;
  engineHint: string;
}

export interface CategoryInfo {
  id: ToolCategoryId;
  name: string;
  shortName: string;
  description: string;
  route: string;
  iconName: string;
  accentBg: string;
  accentText: string;
  acceptedFormatsLabel: string;
  acceptedExtensions: string[];
  acceptedMimePrefixes: string[];
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

export interface DetectedFileEntry {
  id: string;
  file: File;
  name: string;
  extension: string;
  mimeType: string;
  size: number;
  category: ToolCategoryId;
  suggestedToolId: string;
  suggestedRoute: string;
}
