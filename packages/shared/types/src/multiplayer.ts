import { MatchType, MatchStatus, TournamentStatus } from './enums';

export interface MultiplayerMatch {
  id: string;
  type: MatchType;
  status: MatchStatus;
  players: MatchPlayer[];
  text: string;
  duration: number;
  startedAt?: Date;
  finishedAt?: Date;
  maxPlayers: number;
  minWpm?: number;
  maxWpm?: number;
  roomCode?: string;
  title?: string;
}

export interface MatchPlayer {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  wpm: number;
  accuracy: number;
  progress: number;
  isReady: boolean;
  isSpectator: boolean;
  finishedAt?: Date;
  rank?: number;
  score: number;
}

export interface LiveMatchState {
  matchId: string;
  status: MatchStatus;
  countdown?: number;
  players: MatchPlayer[];
  elapsed: number;
  duration: number;
  text: string;
}

export interface MatchInvite {
  matchId: string;
  inviterId: string;
  inviterName: string;
  type: MatchType;
  roomCode?: string;
}

export interface Tournament {
  id: string;
  name: string;
  description: string;
  status: TournamentStatus;
  maxPlayers: number;
  minWpm?: number;
  prize: TournamentPrize;
  startDate: Date;
  endDate: Date;
  registrationEndDate: Date;
  bracket: TournamentBracket;
  rules: TournamentRule[];
}

export interface TournamentPrize {
  xp: number;
  coins: number;
  badgeId?: string;
  titleId?: string;
  cashPrize?: number;
}

export interface TournamentBracket {
  rounds: TournamentRound[];
}

export interface TournamentRound {
  number: number;
  name: string;
  matches: TournamentMatch[];
}

export interface TournamentMatch {
  id: string;
  round: number;
  player1Id: string;
  player2Id: string;
  winnerId?: string;
  player1Score?: number;
  player2Score?: number;
  status: string;
}

export interface TournamentRule {
  key: string;
  value: string;
  description: string;
}

export interface LeaderboardEntry {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  rank: number;
  score: number;
  wpm: number;
  accuracy: number;
  level: number;
  title?: string;
}

export interface Leaderboard {
  id: string;
  name: string;
  type: 'global' | 'weekly' | 'monthly' | 'friends' | 'country';
  entries: LeaderboardEntry[];
  updatedAt: Date;
}
