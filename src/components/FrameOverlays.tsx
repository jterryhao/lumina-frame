import { useEffect, useState } from 'react';
import { CloudSun, MapPin, Send } from 'lucide-react';
import type { FramePhoto, FrameSettings } from '../types';

interface FrameOverlaysProps {
  photo: FramePhoto | undefined;
  settings: FrameSettings;
  isSleeping: boolean;
  onWake: () => void;
}

function formatTime(date: Date, use24Hour: boolean) {
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: !use24Hour,
  });
}

function formatDate(date: Date) {
  return date.toLocaleDateString([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export function FrameOverlays({ photo, settings, isSleeping, onWake }: FrameOverlaysProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000 * 15);
    return () => window.clearInterval(timer);
  }, []);

  if (isSleeping) {
    return (
      <div className="sleep-overlay" onClick={onWake} role="button" aria-label="Wake digital frame">
        <div className="sleep-clock">{formatTime(now, settings.use24HourClock)}</div>
        <div>{formatDate(now)}</div>
        <div className="sleep-hint">Sleep schedule active · Tap anywhere to wake</div>
      </div>
    );
  }

  return (
    <>
      <div className="screen-vignette" />

      {(settings.showClock || settings.showDate) && (
        <div className="overlay-clock">
          {settings.showClock && (
            <div className="clock-time">{formatTime(now, settings.use24HourClock)}</div>
          )}
          {settings.showDate && <div className="clock-date">{formatDate(now)}</div>}
        </div>
      )}

      {settings.showWeather && (
        <div className="overlay-weather" title="Simulated ambient weather">
          <CloudSun size={18} color="#f0b96e" />
          <span>68°F · Partly Sunny</span>
        </div>
      )}

      {settings.showCaption && photo && (
        <div className="overlay-caption">
          <div className="caption-title">{photo.title}</div>
          {photo.caption && <div className="caption-text">{photo.caption}</div>}
          <div className="caption-meta">
            <span>{photo.dateTaken}</span>
            {photo.location && (
              <span className="meta-pill">
                <MapPin size={11} />
                {photo.location}
              </span>
            )}
            {photo.sender && (
              <span className="meta-pill">
                <Send size={10} />
                From {photo.sender}
              </span>
            )}
          </div>
        </div>
      )}
    </>
  );
}
