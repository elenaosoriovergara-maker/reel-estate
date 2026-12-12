export type Platform = "tiktok" | "instagram" | "youtube";
export type TagState = "good" | "mixed" | "watch" | "once" | "none";
export type Sentiment = "good" | "problem";
export type EvidenceType = "seen" | "said";
export type SpeakerType = "resident" | "visitor" | "agent" | "advert";

export interface Video {
  id: string;
  url: string;
  platform: Platform;
  platformId: string;
  creatorHandle: string;
  creatorName: string | null;
  views: number;
  publishedAt: string;
  thumbnailUrl: string | null;
  caption: string;
  speakerType: SpeakerType;
}

export interface Evidence {
  tagId: string;
  videoId: string;
  sentiment: Sentiment;
  evidenceType: EvidenceType;
  quote: string;
  confidence: number;
}

export interface TagSummary {
  tagId: string;
  state: TagState;
  videoCount: number;
  goodCount: number;
  problemCount: number;
  latestDate: string | null;
  summaryLine: string;
  evidence: Evidence[];
}

export interface Building {
  slug: string;
  name: string;
  area: string;
  kind: "area" | "building";
  videoCount: number;
  latestVideoDate: string | null;
  lowData: boolean;
  listingSays: string[];
  tags: TagSummary[];
  videos: Video[];
  coverThumbnail: string | null;
  note?: string;
  searchStats?: { checked: number; adsOrAgents: number; unrelated: number };
}
