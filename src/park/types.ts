export type PersonaId = 'winter-ranger' | 'snowflake-scout' | 'holiday-keeper' | 'custom';

export type SkyAmbience = 'auto' | 'starry' | 'dusk' | 'aurora' | 'storm';

export type ResolvedSkyMood = 'starry' | 'dusk' | 'aurora' | 'storm';

export function resolveAutoSkyMood(hour: number = new Date().getHours()): ResolvedSkyMood {
  if (hour >= 16 && hour < 19) return 'dusk';
  if (hour >= 19 && hour < 22) return 'aurora';
  if (hour >= 5 && hour < 16) return 'storm';
  return 'starry';
}

export const SKY_MOOD_OPTIONS: {
  id: SkyAmbience;
  label: string;
  shortLabel: string;
  accent: string;
}[] = [
  { id: 'auto', label: 'Auto (Time Sync)', shortLabel: 'Auto', accent: '#67e8f9' },
  { id: 'starry', label: 'Night Starlit', shortLabel: 'Starlit', accent: '#93c5fd' },
  { id: 'dusk', label: 'Golden Dusk Snow', shortLabel: 'Dusk', accent: '#fbbf24' },
  { id: 'aurora', label: 'Aurora Borealis', shortLabel: 'Aurora', accent: '#34d399' },
  { id: 'storm', label: 'Crystal Ice Storm', shortLabel: 'Ice Storm', accent: '#e0f2fe' },
];

export type ParkAmbiencePreset = 'cozy' | 'festive' | 'quiet';

export type GraphicsQualityMode = 'auto' | 'smooth' | 'high' | 'ultra';

export type ResolvedQualityTier = 'smooth' | 'high' | 'ultra';

export type CameraHeightMode = 'walk' | 'float';

export type ScreenVignetteTint = 'auto' | 'gel' | 'frost' | 'amber' | 'aurora' | 'off';

export const VIGNETTE_TINT_OPTIONS: {
  id: ScreenVignetteTint;
  label: string;
  shortLabel: string;
  color: string;
}[] = [
  { id: 'auto', label: 'Auto Sync', shortLabel: 'Auto', color: '#7dd3fc' },
  { id: 'gel', label: 'Gel Cyan', shortLabel: 'Gel', color: '#38bdf8' },
  { id: 'frost', label: 'Ice Frost', shortLabel: 'Frost', color: '#e0f2fe' },
  { id: 'amber', label: 'Warm Hearth', shortLabel: 'Amber', color: '#fbbf24' },
  { id: 'aurora', label: 'Aurora Mint', shortLabel: 'Aurora', color: '#34d399' },
  { id: 'off', label: 'Vignette Off', shortLabel: 'Off', color: '#94a3b8' },
];

export type ParkWeatherMode = 'light_snow' | 'blizzard' | 'calm_night';

export const WEATHER_MODE_OPTIONS: {
  id: ParkWeatherMode;
  label: string;
  shortLabel: string;
  accent: string;
}[] = [
  { id: 'light_snow', label: 'Light Snowfall', shortLabel: 'Light', accent: '#7dd3fc' },
  { id: 'blizzard', label: 'Heavy Blizzard', shortLabel: 'Blizzard', accent: '#bae6fd' },
  { id: 'calm_night', label: 'Calm Night', shortLabel: 'Calm', accent: '#c4b5fd' },
];

export interface HatScarfSwatch {
  id: string;
  label: string;
  color: string;
  hex: number;
}

export const HAT_SCARF_SWATCHES: HatScarfSwatch[] = [
  { id: 'holly-red', label: 'Holly Red', color: '#ff5a5f', hex: 0xff5a5f },
  { id: 'ice-blue', label: 'Ice Blue', color: '#7dd3fc', hex: 0x7dd3fc },
  { id: 'pine-emerald', label: 'Pine Emerald', color: '#34d399', hex: 0x34d399 },
  { id: 'warm-gold', label: 'Warm Gold', color: '#fbbf24', hex: 0xfbbf24 },
];

export interface CharacterPersona {
  id: PersonaId;
  roleTitle: string;
  displayName: string;
  description: string;
  eyeHeight: number;
  walkSpeed: number;
  lanternColor: string;
  accentHex: number;
  hatScarfColor: string;
  hatScarfHex: number;
}

export const CHARACTER_PRESETS: CharacterPersona[] = [
  {
    id: 'winter-ranger',
    roleTitle: 'Winter Ranger',
    displayName: 'Winter Ranger',
    description: 'Balanced eye level and steady lantern stride across snowy park avenues.',
    eyeHeight: 1.72,
    walkSpeed: 4.6,
    lanternColor: '#ff5a5f',
    accentHex: 0xff5a5f,
    hatScarfColor: '#ff5a5f',
    hatScarfHex: 0xff5a5f,
  },
  {
    id: 'snowflake-scout',
    roleTitle: 'Snowflake Scout',
    displayName: 'Snowflake Scout',
    description: 'Crisp ice-blue lantern glow with a lighter, nimble pace for exploring fast.',
    eyeHeight: 1.56,
    walkSpeed: 5.5,
    lanternColor: '#7dd3fc',
    accentHex: 0x7dd3fc,
    hatScarfColor: '#7dd3fc',
    hatScarfHex: 0x7dd3fc,
  },
  {
    id: 'holiday-keeper',
    roleTitle: 'Holiday Keeper',
    displayName: 'Holiday Keeper',
    description: 'Warm golden fairy-light lantern and unhurried stroll beneath the pines.',
    eyeHeight: 1.66,
    walkSpeed: 3.9,
    lanternColor: '#fbbf24',
    accentHex: 0xfbbf24,
    hatScarfColor: '#fbbf24',
    hatScarfHex: 0xfbbf24,
  },
];

export interface TeleportSpot {
  id: string;
  label: string;
  shortLabel: string;
  x: number;
  z: number;
  lookX: number;
  lookZ: number;
  accentColor: string;
}

export const TELEPORT_SPOTS: TeleportSpot[] = [
  {
    id: 'tree-plaza',
    label: 'Tree Plaza',
    shortLabel: 'Tree',
    x: 0,
    z: 14.5,
    lookX: 0,
    lookZ: 0,
    accentColor: '#fbbf24',
  },
  {
    id: 'campfire',
    label: 'Campfire & Snowman',
    shortLabel: 'Campfire',
    x: -6.3,
    z: -3.6,
    lookX: -9.5,
    lookZ: -5.5,
    accentColor: '#ff5a5f',
  },
  {
    id: 'pond-bridge',
    label: 'Ice Skating Rink',
    shortLabel: 'Skating',
    x: -11.3,
    z: 5.5,
    lookX: -14.5,
    lookZ: 5.5,
    accentColor: '#7dd3fc',
  },
  {
    id: 'snowball-station',
    label: 'Snowball Toss',
    shortLabel: 'Snowball',
    x: -13.4,
    z: -8.6,
    lookX: -17.8,
    lookZ: -13.8,
    accentColor: '#93c5fd',
  },
  {
    id: 'cocoa-stall',
    label: 'Cocoa & Ferris',
    shortLabel: 'Cocoa',
    x: 11.8,
    z: -5.4,
    lookX: 15.6,
    lookZ: -5.4,
    accentColor: '#fbbf24',
  },
  {
    id: 'carol-arch',
    label: 'Carol Corner',
    shortLabel: 'Carol',
    x: -5.6,
    z: 12.6,
    lookX: -9.2,
    lookZ: 15.2,
    accentColor: '#34d399',
  },
  {
    id: 'clock-tower',
    label: 'Countdown Clock',
    shortLabel: 'Clock',
    x: 5.2,
    z: -8.6,
    lookX: 7.6,
    lookZ: -10.8,
    accentColor: '#fde047',
  },
  {
    id: 'post-office',
    label: 'North Pole Post Office',
    shortLabel: 'Post Office',
    x: -1.9,
    z: -21.5,
    lookX: -4.85,
    lookZ: -21.5,
    accentColor: '#ff5a5f',
  },
  {
    id: 'wish-wall',
    label: '3D Glass Wish Wall',
    shortLabel: 'Wish Wall',
    x: 1.9,
    z: -21.5,
    lookX: 4.85,
    lookZ: -21.5,
    accentColor: '#a78bfa',
  },
  {
    id: 'castle-courtyard',
    label: 'Winter Castle',
    shortLabel: 'Castle',
    x: 0,
    z: -24.2,
    lookX: 0,
    lookZ: -35.2,
    accentColor: '#7dd3fc',
  },
  {
    id: 'fireplace-lounge',
    label: 'Royal Fireplace',
    shortLabel: 'Fireplace',
    x: -5.8,
    z: -35.8,
    lookX: -8.8,
    lookZ: -35.8,
    accentColor: '#fb923c',
  },
  {
    id: 'secret-door',
    label: 'Secret Castle Door',
    shortLabel: 'Secret Door',
    x: 0,
    z: -39.6,
    lookX: 0,
    lookZ: -42.65,
    accentColor: '#34d399',
  },
  {
    id: 'bakery-cottage',
    label: 'Gingerbread Bakery',
    shortLabel: 'Bakery',
    x: 15.8,
    z: 10.6,
    lookX: 19.5,
    lookZ: 12.5,
    accentColor: '#fb923c',
  },
  {
    id: 'crystal-igloo',
    label: 'Crystal Igloo Lounge',
    shortLabel: 'Igloo',
    x: -20.5,
    z: 12.2,
    lookX: -24.5,
    lookZ: 14.5,
    accentColor: '#67e8f9',
  },
  {
    id: 'frozen-waterfall',
    label: 'Frozen Waterfall',
    shortLabel: 'Waterfall',
    x: -23.8,
    z: -3.2,
    lookX: -28.5,
    lookZ: -4.5,
    accentColor: '#38bdf8',
  },
  {
    id: 'santas-workshop',
    label: "Santa's Toy Workshop",
    shortLabel: 'Workshop',
    x: 19.2,
    z: -12.0,
    lookX: 23.5,
    lookZ: -14.5,
    accentColor: '#ff5a5f',
  },
  {
    id: 'lookout-tower',
    label: 'Scenic Lookout Tower',
    shortLabel: 'Lookout',
    x: 22.4,
    z: 2.5,
    lookX: 26.5,
    lookZ: 2.5,
    accentColor: '#fbbf24',
  },
  {
    id: 'winter-gazebo',
    label: 'Winter Gazebo',
    shortLabel: 'Gazebo',
    x: -14.2,
    z: 15.6,
    lookX: -17.5,
    lookZ: 17.8,
    accentColor: '#34d399',
  },
];

export type SantaFlightPhase = 'circling' | 'descending' | 'landed' | 'takeoff';

export type SleighRideStage =
  | 'idle'
  | 'pickup'
  | 'park_tour'
  | 'ascending'
  | 'aurora_2027'
  | 'ascending_upper'
  | 'upper_greeting'
  | 'ascending_star'
  | 'star_summit'
  | 'descending';

export type TrainPalaceStage =
  | 'inactive'
  | 'ticket_choice'
  | 'train_arriving'
  | 'train_waiting'
  | 'train_ride'
  | 'movie_hall_stop'
  | 'movie_hall_docked'
  | 'train_return_ride'
  | 'park_return_stop'
  | 'park_docked';

export type TrainWindowLookMode = 'ahead' | 'left' | 'right' | 'free';

export const PARK_CREATOR_INFO = {
  creatorName: 'Chamidu Harshana',
  studioName: 'xCHAMi STUDIO',
  experienceTitle: 'Christmas Park VR · RainyFocus Edition',
  year: '2027',
} as const;

export const SANTA_WORD = ['S', 'A', 'N', 'T', 'A'] as const;

export interface LetterSlotState {
  index: number;
  letter: string;
  collected: boolean;
}

export interface RadarLetterMarker {
  id: string;
  letter: string;
  x: number;
  z: number;
  landed: boolean;
}

export interface RadarGiftMarker {
  id: string;
  x: number;
  z: number;
  collected: boolean;
}

export interface ParkRadarSnapshot {
  playerX: number;
  playerZ: number;
  headingDeg: number;
  gifts: RadarGiftMarker[];
  letterDrops: RadarLetterMarker[];
  secretDoorUnlocked: boolean;
  inGiftRoom: boolean;
  santaDrop: {
    active: boolean;
    x: number;
    z: number;
  };
  santa: {
    x: number;
    z: number;
    phase: SantaFlightPhase;
  };
}

export interface ColliderCircle {
  x: number;
  z: number;
  radius: number;
}

export interface WalkInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  moveX: number;
  moveY: number;
}

export type AcousticZoneType = 'plaza' | 'castle' | 'cozy' | 'pine';

export type MoodLightingState = 'default' | 'energetic' | 'calm';

export interface GhostWaypoint {
  x: number;
  y: number;
  z: number;
}

export type PassportStampId =
  | 'ice-rink'
  | 'snowball-toss'
  | 'wish-wall'
  | 'post-office'
  | 'clock-tower'
  | 'grand-castle'
  | 'secret-gift-room'
  | 'sleigh-ride';

export interface PassportStampInfo {
  id: PassportStampId;
  title: string;
  subtitle: string;
  accent: string;
}

export const PASSPORT_STAMPS: PassportStampInfo[] = [
  {
    id: 'ice-rink',
    title: 'Frozen Pond Rink',
    subtitle: 'Glided across moonlit ice',
    accent: '#7dd3fc',
  },
  {
    id: 'snowball-toss',
    title: 'Snowball Toss',
    subtitle: 'Tested winter aim at the targets',
    accent: '#93c5fd',
  },
  {
    id: 'wish-wall',
    title: '3D Glass Wish Wall',
    subtitle: 'Visited the glowing sky-lantern wall',
    accent: '#c4b5fd',
  },
  {
    id: 'post-office',
    title: 'North Pole Post',
    subtitle: 'Stopped by the stamped mail counter',
    accent: '#ff5a5f',
  },
  {
    id: 'clock-tower',
    title: '2027 Clock Tower',
    subtitle: 'Admirer of the golden midnight chimes',
    accent: '#fde047',
  },
  {
    id: 'grand-castle',
    title: 'Grand Winter Castle',
    subtitle: 'Crossed into the royal courtyard',
    accent: '#38bdf8',
  },
  {
    id: 'secret-gift-room',
    title: 'Secret Gift Room',
    subtitle: 'Stepped inside the S-A-N-T-A vault',
    accent: '#34d399',
  },
  {
    id: 'sleigh-ride',
    title: "Santa's Sleigh",
    subtitle: 'Soared toward the 2027 Aurora',
    accent: '#fbbf24',
  },
];

export interface PassportState {
  stamps: Partial<Record<PassportStampId, number>>;
}

export interface ParkTelemetry {
  headingDeg: number;
  distanceFromTree: number;
  santaVisibleOverhead: boolean;
  santaPhase: SantaFlightPhase;
  sleighRideStage: SleighRideStage;
  inGiftRoom: boolean;
  nearSecretDoor: boolean;
  secretDoorOpen: boolean;
  nearGiantGift: boolean;
  giantGiftOpened: boolean;
  onIceRink?: boolean;
  nearMysteryGift?: boolean;
  mysteryGiftOpenedToday?: boolean;
  mysteryPerkActive?: boolean;
  nearSnowballGame?: boolean;
  nearWishWall?: boolean;
  nearReindeerFeed?: boolean;
  treatsFedCount?: number;
  nearGoldenGiftLabel?: string;
  nearTreeBell?: boolean;
  nearPostOffice?: boolean;
  nearTelescope?: boolean;
  nearFireplace?: boolean;
  telescopeActive?: boolean;
  snowGlobeActive?: boolean;
  niceCertified?: boolean;
  candyCanesCollected?: number;
  totalCandyCanes?: number;
  candyMastered?: boolean;
  nearClockTower?: boolean;
  clockCelebrating?: boolean;
  nearCocoaStall?: boolean;
  cocoaWarmthActive?: boolean;
  nearSleighPortal?: boolean;
  sleighPortalUnlocked?: boolean;
  nearWorkshopTerminal?: boolean;
  coldFrostLevel?: number;
  acousticZone?: AcousticZoneType;
  moodState?: MoodLightingState;
  constellationProgress?: number;
  constellationComplete?: boolean;
  trainPalaceStage?: TrainPalaceStage;
  nearTrainBoard?: boolean;
  nearTrainReturn?: boolean;
  nearMovieHallPlatform?: boolean;
  starCollected?: boolean;
  treeStarPlaced?: boolean;
  giftRoomRoofOpen?: boolean;
  nearSecretClue?: boolean;
  nearTimeCapsule?: boolean;
  timeCapsuleSealed?: boolean;
  timeCapsuleUnlocked?: boolean;
  sleighDropActive?: boolean;
  sleighDropHits?: number;
  sleighDropGoal?: number;
  masterSantaHelper?: boolean;
  carillonMatchedCount?: number;
  resolvedSkyMood?: ResolvedSkyMood;
  nearCinemaTicketKiosk?: boolean;
  cinemaStage?: CinemaExperienceStage;
  nearCinemaGate?: boolean;
  cinemaDoorOpen?: boolean;
  nearAssignedSeat?: boolean;
  activeCinemaSeatIndex?: number;
  activeCinemaSeatLabel?: string;
  nearLuckyChest?: boolean;
  luckyChestReady?: boolean;
  cameraHeightMode?: CameraHeightMode;
}

export type CinemaReactionKind = '👏' | '✨' | '❤️' | '🎉';

export type CinemaExperienceStage =
  | 'inactive'
  | 'outside_gate'
  | 'foyer_open'
  | 'seated_loading'
  | 'watching';

export const TOTAL_CANDY_CANES = 7;

export const TIME_CAPSULE_UNLOCK_ISO = '2027-01-01T00:00:00';

export interface TimeCapsuleEntry {
  letter: string;
  author: string;
  sealedAt: string;
  unlockAt: string;
}

export interface ActivityToast {
  id: number;
  message: string;
}

export interface ParkGreeting {
  recipient: string;
  sender: string;
  note?: string;
  wish?: string;
  accent?: string;
}

export interface ParkWish {
  id: string;
  text: string;
  author?: string;
  createdAt: number;
}

export interface CreatorGreetingConfig {
  creatorName: string;
  studioName: string;
  christmasTitle: string;
  newYearMessage: string;
  footerNote: string;
}

export const DEFAULT_CREATOR_GREETING: CreatorGreetingConfig = {
  creatorName: PARK_CREATOR_INFO.creatorName,
  studioName: PARK_CREATOR_INFO.studioName,
  christmasTitle: 'Merry Christmas',
  newYearMessage: `& Happy New Year ${PARK_CREATOR_INFO.year}!`,
  footerNote: 'Thank you for exploring Christmas Park VR',
};

export type VrGiftTheme = 'golden-star' | 'aurora-cyan' | 'holly-ruby';

export type VrGiftType =
  | 'golden-star'
  | 'aurora-crystal'
  | 'vip-train-pass'
  | 'secret-scroll';

export type VrGiftClaimMode = 'one-time' | 'unlimited';

export interface VrGiftConfig {
  secretWord: string;
  giftTitle: string;
  giftMessage: string;
  theme: VrGiftTheme;
  giftType: VrGiftType;
  claimMode: VrGiftClaimMode;
  clueChainEnabled: boolean;
  clueHints: [string, string, string];
}

export const DEFAULT_VR_GIFT_CLUES: [string, string, string] = [
  'Clock Tower Clue: Ring the 2027 Midnight Clock Tower — starry whispers point northwest toward the quiet pine grove.',
  'Forest Cabin Track: Look past the glowing wooden cabin chimneys along the North Pole Express — the archive rests beside golden cedar.',
  'Castle Courtyard & Book: Inside the NW Pine Grove beside the Grand Castle plaza, open the glowing Archive Book to read the exact secret word.',
];

export const DEFAULT_VR_GIFT_CONFIG: VrGiftConfig = {
  secretWord: 'STARLIGHT',
  giftTitle: 'Golden 2027 Snow Crystal',
  giftMessage:
    'You found the secret word inside Christmas Park VR! Wishing you wonder, warmth, and bright starlight in 2027.',
  theme: 'golden-star',
  giftType: 'golden-star',
  claimMode: 'one-time',
  clueChainEnabled: true,
  clueHints: [...DEFAULT_VR_GIFT_CLUES],
};

export interface ParkDiagnostics {
  fps: number;
  qualityTier: ResolvedQualityTier;
  pixelRatio: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  jsHeapMB: number | null;
}

export interface ParkAudioZoneLevels {
  fireProximity: number;
  castleProximity: number;
  trainProximity: number;
  iceGlideSpeed: number;
}

export type ExperienceMode = 'park' | 'cinema';

export type AdminSceneJumpTarget =
  | 'park-start'
  | 'cinema-booth'
  | 'grand-castle'
  | 'secret-gift-room'
  | 'sleigh-finale'
  | 'aurora-2027'
  | 'upper-wishes'
  | 'star-summit'
  | 'north-pole-train-palace'
  | 'movie-theater';

export type TheaterCrowdLevel = 'full' | 'cozy' | 'private';

export type TheaterHallAmbience = 'classic' | 'candlelight' | 'starlight';

export type CinemaMovieSlotId = 'movie-1' | 'movie-2' | 'movie-3';

export interface CinemaMovieSlot {
  id: CinemaMovieSlotId;
  movieTitle: string;
  showtimeDate: string;
  hallSeatLabel: string;
  specialNote: string;
  editionBadge: string;
  durationLabel?: string;
  videoSource: string;
  posterImage: string;
}

export const DEFAULT_CINEMA_MOVIES: [CinemaMovieSlot, CinemaMovieSlot, CinemaMovieSlot] = [
  {
    id: 'movie-1',
    movieTitle: 'A Starlight Winter Evening',
    showtimeDate: 'Dec 24 · 8:30 PM',
    hallSeatLabel: 'Royal Box · Row A, Seat 07',
    specialNote: 'Complimentary Holiday Screening · Warm cocoa welcome',
    editionBadge: '2027 HOLIDAY EDITION',
    durationLabel: '12m · Short',
    videoSource: '',
    posterImage: '',
  },
  {
    id: 'movie-2',
    movieTitle: 'Midnight Aurora Express',
    showtimeDate: 'Dec 25 · 7:15 PM',
    hallSeatLabel: 'Aurora Balcony · Row B, Seat 12',
    specialNote: 'Feature 02 · Scenic winter rail & northern lights showcase',
    editionBadge: 'FEATURE 02 · AURORA',
    durationLabel: '15m · Feature',
    videoSource: '',
    posterImage: '',
  },
  {
    id: 'movie-3',
    movieTitle: 'Lanterns Over North Pole',
    showtimeDate: 'Dec 26 · 9:00 PM',
    hallSeatLabel: 'Starlight Lounge · Row C, Seat 04',
    specialNote: 'Feature 03 · Cozy fireside chimes & festive finale',
    editionBadge: 'FEATURE 03 · FINALE',
    durationLabel: '10m · Finale',
    videoSource: '',
    posterImage: '',
  },
];

export interface CinemaTheaterConfig {
  venueName: string;
  movieTitle: string;
  showtimeDate: string;
  hallSeatLabel: string;
  specialNote: string;
  editionBadge: string;
  ticketCoinCost: number;
  videoSource: string;
  posterImage: string;
  activeMovieIndex: 0 | 1 | 2;
  movies: [CinemaMovieSlot, CinemaMovieSlot, CinemaMovieSlot];
  ticketSerialPrefix: string;
  miniLoadingEnabled: boolean;
  miniLoadingDurationSec: number;
  theaterCrowdLevel: TheaterCrowdLevel;
  theaterHallAmbience: TheaterHallAmbience;
}

export function createDefaultCinemaConfig(): CinemaTheaterConfig {
  const movies: [CinemaMovieSlot, CinemaMovieSlot, CinemaMovieSlot] = [
    { ...DEFAULT_CINEMA_MOVIES[0] },
    { ...DEFAULT_CINEMA_MOVIES[1] },
    { ...DEFAULT_CINEMA_MOVIES[2] },
  ];
  return {
    venueName: 'North Pole Midnight Cinema',
    movieTitle: movies[0].movieTitle,
    showtimeDate: movies[0].showtimeDate,
    hallSeatLabel: movies[0].hallSeatLabel,
    specialNote: movies[0].specialNote,
    editionBadge: movies[0].editionBadge,
    ticketCoinCost: 5,
    videoSource: movies[0].videoSource,
    posterImage: movies[0].posterImage,
    activeMovieIndex: 0,
    movies,
    ticketSerialPrefix: 'XMAS-2027',
    miniLoadingEnabled: true,
    miniLoadingDurationSec: 1.5,
    theaterCrowdLevel: 'full',
    theaterHallAmbience: 'classic',
  };
}

export const DEFAULT_CINEMA_CONFIG: CinemaTheaterConfig = createDefaultCinemaConfig();

export type MovieTicketStatus = 'unused' | 'used';

export interface MovieTicketRecord {
  serialCode: string;
  issuedAt: string;
  holderName: string;
  grantedByAdmin?: boolean;
  movieId?: CinemaMovieSlotId;
  movieTitle?: string;
  status: MovieTicketStatus;
  usedAt?: string | null;
  usedForMovieId?: CinemaMovieSlotId;
  usedForMovieTitle?: string;
}

export type CountdownLockMode = 'auto' | 'force_locked' | 'force_unlocked';

export interface ParkCountdownConfig {
  mode: CountdownLockMode;
  customTargetIso: string;
  headline: string;
  subtext: string;
  vipAccessCode: string;
}

export const DEFAULT_VIP_ACCESS_CODE = 'best';
export const DEFAULT_ADMIN_ACCESS_CODE = '1975';

export const DEFAULT_COUNTDOWN_CONFIG: ParkCountdownConfig = {
  mode: 'auto',
  customTargetIso: '',
  headline: 'Christmas Park Opens December 23',
  subtext:
    'The glowing winter forest, Santa’s sleigh ride, and North Pole Express open on December 23 at midnight.',
  vipAccessCode: DEFAULT_VIP_ACCESS_CODE,
};

export interface AdminWorldOverrides {
  qualityMode: GraphicsQualityMode;
  skyAmbience: SkyAmbience;
  ambiencePreset: ParkAmbiencePreset;
  sfxEnabled: boolean;
  snowIntensity: number;
  festiveLightingBoost: boolean;
  luckyChestEnabled: boolean;
  coinDropMultiplier: number;
}

export const DEFAULT_ADMIN_WORLD_OVERRIDES: AdminWorldOverrides = {
  qualityMode: 'auto',
  skyAmbience: 'auto',
  ambiencePreset: 'cozy',
  sfxEnabled: true,
  snowIntensity: 1.0,
  festiveLightingBoost: false,
  luckyChestEnabled: true,
  coinDropMultiplier: 1,
};

export interface DirectLinkUnlockConfig {
  directLinkAdUrl: string;
  directLinkAdUrl2: string;
  directLinkAdUrl3: string;
  requireUnlockForPark: boolean;
  homeAdEnabled: boolean;
  homeAdBannerHtml: string;
  postalBoardEnabled: boolean;
  postalBoardImageUrl: string;
  postalBoardDirectLinkUrl: string;
}

export const DEFAULT_DIRECT_LINK_CONFIG: DirectLinkUnlockConfig = {
  directLinkAdUrl: '',
  directLinkAdUrl2: '',
  directLinkAdUrl3: '',
  requireUnlockForPark: true,
  homeAdEnabled: true,
  homeAdBannerHtml: '',
  postalBoardEnabled: true,
  postalBoardImageUrl: '',
  postalBoardDirectLinkUrl: '',
};

export interface DirectLinkUnlockProgress {
  adsCompleted: number;
  lifetimeParkUnlocked: boolean;
  pendingAdStep: boolean;
  pendingStartedAt: number | null;
  lastStepMessage: string | null;
  unlockedAt: string | null;
}

export const DEFAULT_DIRECT_LINK_PROGRESS: DirectLinkUnlockProgress = {
  adsCompleted: 0,
  lifetimeParkUnlocked: false,
  pendingAdStep: false,
  pendingStartedAt: null,
  lastStepMessage: null,
  unlockedAt: null,
};

export interface UnifiedAdminStore {
  version: 1;
  lastSavedAt: string | null;
  countdown: ParkCountdownConfig;
  cinema: CinemaTheaterConfig;
  creatorGreeting: CreatorGreetingConfig;
  vrGift: VrGiftConfig;
  world: AdminWorldOverrides;
  directLink: DirectLinkUnlockConfig;
  economy: {
    coinsBalance: number;
    movieTicket: MovieTicketRecord | null;
  };
}

