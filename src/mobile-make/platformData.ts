export type SolveLog = {
  title: string;
  platform: number;
  detail: string;
  time: string;
  minutes?: number;
  language?: string;
  solution?: string;
  url?: string;
  verdict?: string;
  tags?: string[];
};

export type Problem = SolveLog & {
  id: string;
  ref?: string;
  topic?: string;
  summary?: string;
  approach?: string;
  cost?: string;
  runtime?: number;
  attempts?: number;
  example?: boolean;
};

export type RepoSummary = {
  name: string;
  url: string;
  description: string;
  language: string;
  stars: number;
  forks: number;
  updated_at: string;
};
