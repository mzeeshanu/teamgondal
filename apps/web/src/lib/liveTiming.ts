// Shape of the hosting panel's public live timing feed (Server Manager's /public/live.json),
// as served to the browser by /api/live. Only the fields the live page reads are typed.

export type LiveState = "session" | "personal" | "cut" | "";

export type LivePlayer = {
  id: number;
  name: string;
  nation?: string;
  model: string;
  modelName?: string;
  position?: number;
  posChange?: number;
  laps?: number;
  bestLap?: string;
  bestState?: LiveState;
  lastLap?: string;
  lastState?: LiveState;
  gap?: string;
  interval?: string;
  sectors?: string[];
  sectorStates?: LiveState[];
  speed?: number;
  gear?: string | number;
  collisions?: number;
  status?: "track" | "out" | "stopped" | "gone" | string;
  progress?: number;
  onMap?: boolean;
  x: number;
  y: number;
};

export type LiveEvent = {
  at: string;
  ago: number;
  kind: "best" | "personal" | "contact" | "wall" | "cut" | "join" | "leave" | "session" | string;
  name: string;
  lap?: string;
  where?: string;
  speed?: number;
  other?: string;
  cuts?: number;
  carName?: string;
};

export type LiveCollision = { x: number; y: number; car?: boolean; ago: number };

export type LiveFeed = {
  running: boolean;
  online: boolean;
  session: {
    name: string;
    type: "Practice" | "Qualifying" | "Race" | "Booking" | string;
    trackName: string;
    weatherName?: string;
    timeLeftSec: number;
    laps: number;
    timeOfDay?: string;
    ambient: number;
    road: number;
    grip: number;
    clients: number;
    slots: number;
  } | null;
  players: LivePlayer[] | null;
  collisions: LiveCollision[] | null;
  events: LiveEvent[] | null;
  map: { width: number; height: number } | null;
  speedUnit?: string;
  race: boolean;
  bestLap: string;
  bestBy: string;
  bestSectors: string[];
  leaderLaps: number;
  trackLength?: string;
  trackKey?: string;
  trackName?: string;
  countdown?: { left: number; total: number } | null;
};
