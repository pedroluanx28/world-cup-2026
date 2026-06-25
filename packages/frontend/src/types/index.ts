export interface Team {
  id: string;
  displayName: string;
  abbreviation: string;
  logo: string;
  score?: string;
}

export interface MatchStatus {
  clock?: string; // displayClock – e.g. "67'" or "90'+3'"
  period?: number;
  type: {
    id: string;
    name: string;
    state: 'pre' | 'in' | 'post';
    completed: boolean;
    description: string;
    detail: string;
    shortDetail: string;
  };
}

export interface Match {
  id: string;
  date: string;
  name: string;
  shortName: string;
  competitors: [Team, Team];
  status: MatchStatus;
  groups?: string;
}

export interface GoalEvent {
  athleteName: string;
  teamName: string;
  clock: string;
  type: 'goal' | 'ownGoal' | 'penalty';
}

export interface CardEvent {
  athleteName: string;
  teamName: string;
  clock: string;
  type: 'redCard' | 'yellowRedCard';
}

export interface SubstitutionEvent {
  playerOn: string;
  playerOff: string;
  teamName: string;
  clock: string;
}

export interface MatchDetail {
  id: string;
  date?: string;
  homeTeam: Team;
  awayTeam: Team;
  groupName?: string;
  status: MatchStatus;
  goals: GoalEvent[];
  cards: CardEvent[];
  subs: SubstitutionEvent[];
}

export interface GroupEntry {
  team: Team;
  points: number;
  gamesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  status: 'advancing' | 'maybe' | 'eliminated' | 'unknown';
}

export interface Group {
  name: string;
  entries: GroupEntry[];
}

export interface GroupMatch {
  id: string;
  group: string;        // "Group A"
  homeTeamId: string;
  homeTeamName: string;
  awayTeamId: string;
  awayTeamName: string;
  homeScore: number;
  awayScore: number;
}

export interface BracketMatchDef {
  matchCode: string;    // e.g. "M73"
  seed1: string;        // e.g. "2A", "1F", "3rd"
  seed2: string;
  thirdSlot?: string;   // e.g. "M74" — if this match has a 3rd-place slot
  r16Code: string;      // which R16 match this feeds into
}
