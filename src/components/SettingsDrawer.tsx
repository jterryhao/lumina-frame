import { Moon, SlidersHorizontal, Sun, X } from 'lucide-react';
import type { FitMode, FrameBezel, FrameSettings, TransitionStyle } from '../types';

interface SettingsDrawerProps {
  settings: FrameSettings;
  wakeLockSupported: boolean;
  wakeLockActive: boolean;
  onUpdate: <K extends keyof FrameSettings>(key: K, value: FrameSettings[K]) => void;
  onTriggerSleepPreview: () => void;
  onClose: () => void;
}

const INTERVALS = [
  { label: '4s', value: 4 },
  { label: '8s', value: 8 },
  { label: '15s', value: 15 },
  { label: '30s', value: 30 },
  { label: '1m', value: 60 },
  { label: '5m', value: 300 },
];

const TRANSITIONS: { label: string; value: TransitionStyle }[] = [
  { label: 'Ken Burns', value: 'ken-burns' },
  { label: 'Crossfade', value: 'crossfade' },
  { label: 'Slide', value: 'slide' },
  { label: 'None', value: 'none' },
];

const FIT_MODES: { label: string; value: FitMode }[] = [
  { label: 'Smart Fill', value: 'smart-fill' },
  { label: 'Cover', value: 'cover' },
  { label: 'Contain', value: 'contain' },
];

const BEZELS: { label: string; value: FrameBezel; swatch: string }[] = [
  { label: 'None', value: 'borderless', swatch: '#09090b' },
  { label: 'Walnut', value: 'walnut', swatch: 'linear-gradient(135deg, #6a462b, #361f10)' },
  { label: 'Black', value: 'matte-black', swatch: 'linear-gradient(135deg, #2d2d34, #121216)' },
  { label: 'White', value: 'gallery-white', swatch: 'linear-gradient(135deg, #faf8f4, #ded8cd)' },
  { label: 'Silver', value: 'aluminum', swatch: 'linear-gradient(135deg, #e1e4ea, #8a909a)' },
];

function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`toggle-switch ${on ? 'on' : ''}`}
      onClick={onClick}
    >
      <span className="toggle-knob" />
    </button>
  );
}

export function SettingsDrawer({
  settings,
  wakeLockSupported,
  wakeLockActive,
  onUpdate,
  onTriggerSleepPreview,
  onClose,
}: SettingsDrawerProps) {
  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()} aria-label="Frame settings">
        <div className="drawer-header">
          <h2>
            <SlidersHorizontal size={18} color="#f0b96e" />
            Frame Settings
          </h2>
          <button className="icon-close-btn" onClick={onClose} aria-label="Close settings">
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {/* Slideshow */}
          <div className="settings-group">
            <div className="settings-group-title">Slideshow</div>

            <div className="setting-label">
              <span>Slide Interval</span>
              <small>How long each photo stays on screen</small>
            </div>
            <div className="segmented-grid">
              {INTERVALS.map((opt) => (
                <button
                  key={opt.value}
                  className={`seg-btn ${settings.intervalSeconds === opt.value ? 'active' : ''}`}
                  onClick={() => onUpdate('intervalSeconds', opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="setting-label" style={{ marginTop: 4 }}>
              <span>Transition Style</span>
            </div>
            <div className="segmented-grid cols-4">
              {TRANSITIONS.map((opt) => (
                <button
                  key={opt.value}
                  className={`seg-btn ${settings.transition === opt.value ? 'active' : ''}`}
                  onClick={() => onUpdate('transition', opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="setting-label" style={{ marginTop: 4 }}>
              <span>Photo Framing</span>
              <small>Smart Fill adds a soft blurred background behind portrait shots</small>
            </div>
            <div className="segmented-grid">
              {FIT_MODES.map((opt) => (
                <button
                  key={opt.value}
                  className={`seg-btn ${settings.fitMode === opt.value ? 'active' : ''}`}
                  onClick={() => onUpdate('fitMode', opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="setting-row" style={{ marginTop: 4 }}>
              <div className="setting-label">
                <span>Shuffle Order</span>
                <small>Randomize playback across the album</small>
              </div>
              <Toggle
                on={settings.shuffle}
                onClick={() => onUpdate('shuffle', !settings.shuffle)}
                label="Toggle shuffle order"
              />
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Progress Bar</span>
                <small>Subtle timer line along the top edge</small>
              </div>
              <Toggle
                on={settings.showProgressBar}
                onClick={() => onUpdate('showProgressBar', !settings.showProgressBar)}
                label="Toggle progress bar"
              />
            </div>
          </div>

          {/* Ambient Overlays */}
          <div className="settings-group">
            <div className="settings-group-title">Ambient Overlays</div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Clock</span>
              </div>
              <Toggle
                on={settings.showClock}
                onClick={() => onUpdate('showClock', !settings.showClock)}
                label="Toggle clock"
              />
            </div>

            {settings.showClock && (
              <div className="setting-row">
                <div className="setting-label">
                  <span>24-Hour Time</span>
                </div>
                <Toggle
                  on={settings.use24HourClock}
                  onClick={() => onUpdate('use24HourClock', !settings.use24HourClock)}
                  label="Toggle 24-hour clock"
                />
              </div>
            )}

            <div className="setting-row">
              <div className="setting-label">
                <span>Date</span>
              </div>
              <Toggle
                on={settings.showDate}
                onClick={() => onUpdate('showDate', !settings.showDate)}
                label="Toggle date"
              />
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Weather Pill</span>
                <small>Simulated ambient weather readout</small>
              </div>
              <Toggle
                on={settings.showWeather}
                onClick={() => onUpdate('showWeather', !settings.showWeather)}
                label="Toggle weather"
              />
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Photo Captions &amp; Metadata</span>
                <small>Title, date, location, and sender</small>
              </div>
              <Toggle
                on={settings.showCaption}
                onClick={() => onUpdate('showCaption', !settings.showCaption)}
                label="Toggle captions"
              />
            </div>
          </div>

          {/* Frame Appearance */}
          <div className="settings-group">
            <div className="settings-group-title">Frame Appearance</div>

            <div className="bezel-swatches">
              {BEZELS.map((b) => (
                <button
                  key={b.value}
                  className={`swatch-btn ${settings.frameBezel === b.value ? 'active' : ''}`}
                  onClick={() => onUpdate('frameBezel', b.value)}
                >
                  <span className="swatch-circle" style={{ background: b.swatch }} />
                  <span>{b.label}</span>
                </button>
              ))}
            </div>

            <div className="setting-row" style={{ marginTop: 4 }}>
              <div className="setting-label">
                <span>Gallery Matte Border</span>
                <small>Museum-style white mat around the screen</small>
              </div>
              <Toggle
                on={settings.showMatte}
                onClick={() => onUpdate('showMatte', !settings.showMatte)}
                label="Toggle gallery matte border"
              />
            </div>
          </div>

          {/* Display & Sleep */}
          <div className="settings-group">
            <div className="settings-group-title">Display &amp; Power</div>

            <div className="setting-label">
              <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Sun size={14} /> Brightness
                </span>
                <span style={{ color: 'var(--text-secondary)', fontWeight: 400 }}>
                  {settings.brightness}%
                </span>
              </span>
            </div>
            <input
              type="range"
              min={20}
              max={100}
              value={settings.brightness}
              className="range-input"
              onChange={(e) => onUpdate('brightness', Number(e.target.value))}
            />

            <div className="setting-row">
              <div className="setting-label">
                <span>Night Mode Tint</span>
                <small>Warmer, softer tones for evening viewing</small>
              </div>
              <Toggle
                on={settings.nightMode}
                onClick={() => onUpdate('nightMode', !settings.nightMode)}
                label="Toggle night mode"
              />
            </div>

            <div className="setting-row">
              <div className="setting-label">
                <span>Sleep Schedule</span>
                <small>Dims into a quiet clock at night</small>
              </div>
              <Toggle
                on={settings.sleepScheduleEnabled}
                onClick={() => onUpdate('sleepScheduleEnabled', !settings.sleepScheduleEnabled)}
                label="Toggle sleep schedule"
              />
            </div>

            {settings.sleepScheduleEnabled && (
              <div className="time-row">
                <div className="field-group">
                  <label htmlFor="sleep-start">Sleep at</label>
                  <input
                    id="sleep-start"
                    type="time"
                    className="text-input"
                    value={settings.sleepStart}
                    onChange={(e) => onUpdate('sleepStart', e.target.value)}
                  />
                </div>
                <div className="field-group">
                  <label htmlFor="sleep-end">Wake at</label>
                  <input
                    id="sleep-end"
                    type="time"
                    className="text-input"
                    value={settings.sleepEnd}
                    onChange={(e) => onUpdate('sleepEnd', e.target.value)}
                  />
                </div>
              </div>
            )}

            <button className="secondary-btn" onClick={onTriggerSleepPreview}>
              <Moon size={15} />
              Preview Sleep Screen
            </button>

            <div className="setting-row">
              <div className="setting-label">
                <span>Keep Screen Awake</span>
                <small>Prevents iPad auto-lock via Wake Lock API</small>
              </div>
              <Toggle
                on={settings.keepScreenAwake}
                onClick={() => onUpdate('keepScreenAwake', !settings.keepScreenAwake)}
                label="Toggle keep screen awake"
              />
            </div>

            <div className="wake-status">
              <span className={`wake-dot ${wakeLockActive ? '' : 'off'}`} />
              <span>
                {!wakeLockSupported
                  ? 'Wake Lock API not supported in this browser'
                  : wakeLockActive
                    ? 'Screen wake lock active'
                    : 'Screen wake lock inactive'}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
