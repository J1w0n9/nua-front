import { request } from './client';
import type { PlayGame } from './plays';

export type ReportStatus = 'good' | 'check' | 'stuck';

export type GameOverview = {
  game: PlayGame;
  title: string;
  played: boolean;
  progress: { cleared: number; total: number };
  last_played_at: string | null;
  first_try_rate: number | null;
};

export type ReportStage = {
  stage_key: string;
  title: string;
  result: string;
  first_try_rate: number | null;
  attempts: number;
  duration_seconds: number;
  comment: string;
  status: ReportStatus | null;
};

export type ReportChart = {
  key: string;
  title: string;
  kind: string;
  unit: string;
  points: { label: string; value: number; status: ReportStatus | null }[];
  threshold: number | null;
  insufficient_data: boolean;
};

export type GameReport = {
  game: PlayGame;
  title: string;
  generated_at: string;
  summary: {
    progress: { cleared: number; total: number };
    total_play_seconds: number;
    last_played_at: string | null;
    first_try_rate: number | null;
  };
  ladder: { key: string; title: string; state: string }[] | null;
  corners: { corner: string; title: string; recovered: number; total: number }[] | null;
  stages: ReportStage[];
  stuck: Record<string, unknown> & { game: PlayGame };
  charts: ReportChart[];
  strengths: string[];
  cause: string | null;
  activities: string[];
};

export function getReports() {
  return request<{ games: GameOverview[] }>('/reports');
}

export function getGameReport(game: PlayGame) {
  return request<GameReport>(`/reports/${game}`);
}
