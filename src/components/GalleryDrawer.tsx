import { useRef } from 'react';
import { Heart, Images, RotateCcw, Send, Trash2, Upload, X } from 'lucide-react';
import { ALBUMS, type AlbumId, type FramePhoto } from '../types';

interface GalleryDrawerProps {
  photos: FramePhoto[];
  selectedAlbum: AlbumId;
  currentPhotoId: string | undefined;
  onSelectAlbum: (album: AlbumId) => void;
  onSelectPhoto: (photoId: string) => void;
  onToggleFavorite: (photoId: string) => void;
  onDeletePhoto: (photoId: string) => void;
  onUploadFiles: (files: FileList) => void;
  onOpenShareModal: () => void;
  onResetSamples: () => void;
  onClose: () => void;
}

export function GalleryDrawer({
  photos,
  selectedAlbum,
  currentPhotoId,
  onSelectAlbum,
  onSelectPhoto,
  onToggleFavorite,
  onDeletePhoto,
  onUploadFiles,
  onOpenShareModal,
  onResetSamples,
  onClose,
}: GalleryDrawerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const visiblePhotos = photos.filter((photo) => {
    if (selectedAlbum === 'all') return true;
    if (selectedAlbum === 'favorites') return photo.favorite;
    return photo.album === selectedAlbum;
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onUploadFiles(e.target.files);
      e.target.value = '';
    }
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()} aria-label="Photo gallery">
        <div className="drawer-header">
          <h2>
            <Images size={18} color="#f0b96e" />
            Photos &amp; Albums
          </h2>
          <button className="icon-close-btn" onClick={onClose} aria-label="Close gallery">
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          <div className="action-row">
            <button className="primary-btn" onClick={() => fileInputRef.current?.click()}>
              <Upload size={15} />
              Import Photos
            </button>
            <button className="secondary-btn" onClick={onOpenShareModal}>
              <Send size={15} />
              Family Share
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={handleFileChange}
            />
          </div>

          <div className="album-tabs" role="tablist" aria-label="Filter by album">
            {ALBUMS.map((album) => {
              const count = photos.filter((p) =>
                album.id === 'all'
                  ? true
                  : album.id === 'favorites'
                    ? p.favorite
                    : p.album === album.id
              ).length;
              return (
                <button
                  key={album.id}
                  role="tab"
                  aria-selected={selectedAlbum === album.id}
                  className={`album-chip ${selectedAlbum === album.id ? 'active' : ''}`}
                  onClick={() => onSelectAlbum(album.id)}
                >
                  {album.label} ({count})
                </button>
              );
            })}
          </div>

          {visiblePhotos.length === 0 ? (
            <div className="empty-state" style={{ padding: '40px 12px' }}>
              <Images size={32} opacity={0.45} />
              <p>No photos in this album yet.</p>
              <button className="secondary-btn" onClick={onResetSamples}>
                <RotateCcw size={14} />
                Restore Sample Photos
              </button>
            </div>
          ) : (
            <div className="photo-grid">
              {visiblePhotos.map((photo) => {
                const isCurrent = photo.id === currentPhotoId;
                return (
                  <div key={photo.id} className={`photo-card ${isCurrent ? 'current' : ''}`}>
                    <div
                      className="photo-card-img-wrap"
                      onClick={() => {
                        onSelectPhoto(photo.id);
                        onClose();
                      }}
                    >
                      <img src={photo.src} alt={photo.title} loading="lazy" />
                      <div className="photo-card-badges">
                        <button
                          className={`mini-icon-btn ${photo.favorite ? 'liked' : ''}`}
                          aria-label={photo.favorite ? 'Remove favorite' : 'Add favorite'}
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavorite(photo.id);
                          }}
                        >
                          <Heart size={13} fill={photo.favorite ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          className="mini-icon-btn delete"
                          aria-label="Remove photo"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeletePhoto(photo.id);
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                    <div className="photo-card-info">
                      <div className="photo-card-title">{photo.title}</div>
                      <div className="photo-card-sub">
                        {photo.sender ? `From ${photo.sender}` : photo.dateTaken}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textAlign: 'center' }}>
            Tip: You can also drag and drop images directly onto the frame.
          </p>
        </div>
      </aside>
    </div>
  );
}
