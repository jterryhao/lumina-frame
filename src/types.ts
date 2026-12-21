export type TransitionStyle = 'crossfade' | 'ken-burns' | 'slide' | 'none';
export type FitMode = 'smart-fill' | 'cover' | 'contain';
export type FrameBezel = 'borderless' | 'walnut' | 'matte-black' | 'gallery-white' | 'aluminum';
export type AlbumId = 'all' | 'favorites' | 'travel' | 'nature' | 'moments';

export interface FramePhoto {
  id: string;
  src: string;
  title: string;
  caption?: string;
  dateTaken: string;
  location?: string;
  sender?: string;
  album: Exclude<AlbumId, 'all' | 'favorites'>;
  favorite: boolean;
  hidden?: boolean;
  orientation: 'landscape' | 'portrait';
  isUserUpload?: boolean;
}

export interface FrameSettings {
  intervalSeconds: number;
  transition: TransitionStyle;
  fitMode: FitMode;
  shuffle: boolean;
  autoPlay: boolean;
  showClock: boolean;
  use24HourClock: boolean;
  showDate: boolean;
  showWeather: boolean;
  showCaption: boolean;
  showProgressBar: boolean;
  frameBezel: FrameBezel;
  showMatte: boolean;
  brightness: number; // 15 to 100
  nightMode: boolean;
  sleepScheduleEnabled: boolean;
  sleepStart: string; // HH:MM
  sleepEnd: string;   // HH:MM
  keepScreenAwake: boolean;
  selectedAlbum: AlbumId;
}

export const DEFAULT_SETTINGS: FrameSettings = {
  intervalSeconds: 8,
  transition: 'ken-burns',
  fitMode: 'smart-fill',
  shuffle: false,
  autoPlay: true,
  showClock: true,
  use24HourClock: false,
  showDate: true,
  showWeather: true,
  showCaption: true,
  showProgressBar: true,
  frameBezel: 'walnut',
  showMatte: false,
  brightness: 100,
  nightMode: false,
  sleepScheduleEnabled: false,
  sleepStart: '23:00',
  sleepEnd: '07:00',
  keepScreenAwake: true,
  selectedAlbum: 'all',
};

export const ALBUMS: { id: AlbumId; label: string }[] = [
  { id: 'all', label: 'All Photos' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'nature', label: 'Nature' },
  { id: 'travel', label: 'Travel' },
  { id: 'moments', label: 'Moments' },
];
