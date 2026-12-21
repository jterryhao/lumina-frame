import { useState } from 'react';
import { Send, X } from 'lucide-react';
import { SIMULATED_SHARED_POOL } from '../data/samplePhotos';
import type { FramePhoto } from '../types';

interface ShareModalProps {
  onClose: () => void;
  onReceivePhoto: (photo: FramePhoto) => void;
}

export function ShareModal({ onClose, onReceivePhoto }: ShareModalProps) {
  const randomTemplate =
    SIMULATED_SHARED_POOL[Math.floor(Math.random() * SIMULATED_SHARED_POOL.length)];
  const [sender, setSender] = useState(randomTemplate.sender ?? 'Maya');
  const [title, setTitle] = useState(randomTemplate.title);
  const [caption, setCaption] = useState(randomTemplate.caption ?? '');
  const [selectedIdx, setSelectedIdx] = useState(0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const base = SIMULATED_SHARED_POOL[selectedIdx] ?? randomTemplate;
    const newPhoto: FramePhoto = {
      id: `shared-${Date.now()}`,
      src: base.src,
      title: title.trim() || base.title,
      caption: caption.trim() || undefined,
      dateTaken: new Date().toLocaleDateString([], {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }),
      location: base.location,
      sender: sender.trim() || 'Family Member',
      album: base.album,
      favorite: false,
      orientation: base.orientation,
      isUserUpload: true,
    };
    onReceivePhoto(newPhoto);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Simulate Family Share</h3>
          <button className="icon-close-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>
        <p className="modal-desc">
          Real digital frames (like Aura or Skylight) let friends and family send photos remotely.
          Preview how a newly received photo arrives on your frame.
        </p>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="field-group">
            <label>Choose sample photo</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
              {SIMULATED_SHARED_POOL.map((item, idx) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => {
                    setSelectedIdx(idx);
                    setTitle(item.title);
                    setCaption(item.caption ?? '');
                    setSender(item.sender ?? 'Maya');
                  }}
                  style={{
                    padding: 0,
                    borderRadius: 6,
                    overflow: 'hidden',
                    aspectRatio: '1 / 1',
                    border:
                      selectedIdx === idx
                        ? '2px solid var(--accent)'
                        : '2px solid transparent',
                  }}
                >
                  <img
                    src={item.src}
                    alt={item.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </button>
              ))}
            </div>
          </div>
          <div className="field-group">
            <label htmlFor="share-sender">Sender name</label>
            <input
              id="share-sender"
              className="text-input"
              value={sender}
              onChange={(e) => setSender(e.target.value)}
              placeholder="e.g., Maya"
            />
          </div>
          <div className="field-group">
            <label htmlFor="share-title">Title</label>
            <input
              id="share-title"
              className="text-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give the photo a title"
            />
          </div>
          <div className="field-group">
            <label htmlFor="share-caption">Caption note</label>
            <input
              id="share-caption"
              className="text-input"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Add a short message..."
            />
          </div>
          <div className="modal-actions">
            <button type="button" className="secondary-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="primary-btn">
              <Send size={15} />
              Send to Frame
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
