import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import '../assets/styles/VideoGalleryCollection.css';

type Category = 'Wedding' | 'Prenup' | 'Events' | 'Corporate' | 'Ads' | 'Other';

type GoogleDriveVideo = {
  id: string;
  title: string;
  category: Category;
  thumb: string;
};

const VIDEO_FOLDER_ID = import.meta.env.VITE_VIDEO_FOLDER_ID;
const API_KEY = import.meta.env.VITE_GOOGLE_API;

const PAGE_SIZE = 12; // cards rendered per batch
const CACHE_KEY = 'video-gallery-cache-v1';
const CATEGORY_ORDER: Category[] = ['Wedding', 'Prenup', 'Events', 'Corporate', 'Ads', 'Other'];

/* ---------- helpers ---------- */

// Whole-word matching so "ad" doesn't match "headshot", "made", etc.
const RULES: [Category, RegExp][] = [
  ['Wedding', /wedding/],
  ['Prenup', /prenup|engagement/],
  ['Events', /event|party/],
  ['Corporate', /corporate|business/],
  ['Ads', /(^|[^a-z])(ads?|commercial)([^a-z]|$)/],
];

const inferCategory = (name: string): Category => {
  const n = name.toLowerCase();
  for (const [cat, re] of RULES) if (re.test(n)) return cat;
  return 'Other';
};

const driveThumb = (id: string) => `https://drive.google.com/thumbnail?id=${id}&sz=w480`;

// Drive's thumbnailLink ends in "=s220"; swap in a bigger size
const sizedThumb = (link: string | undefined, id: string) =>
  link ? link.replace(/=s\d+$/, '=w480') : driveThumb(id);

async function fetchAllVideos(signal: AbortSignal): Promise<GoogleDriveVideo[]> {
  const files: { id: string; name: string; thumbnailLink?: string }[] = [];
  let pageToken: string | undefined;

  do {
    const params = new URLSearchParams({
      q: `'${VIDEO_FOLDER_ID}' in parents and mimeType contains 'video/' and trashed = false`,
      key: API_KEY,
      fields: 'nextPageToken,files(id,name,thumbnailLink)',
      pageSize: '1000', // far fewer round trips than the default of 100
      orderBy: 'createdTime desc', // newest first
    });
    if (pageToken) params.set('pageToken', pageToken);

    const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params}`, { signal });
    if (!res.ok) throw new Error(`HTTP error! Status: ${res.status}.`);

    const data = await res.json();
    if (!data.files) throw new Error('Invalid response from Google Drive API.');

    files.push(...data.files);
    pageToken = data.nextPageToken;
  } while (pageToken);

  return files.map((f) => ({
    id: f.id,
    title: f.name.replace(/\.(mp4|mov|avi|webm|mkv)$/i, '').replace(/_+/g, ' ').trim(),
    category: inferCategory(f.name),
    thumb: sizedThumb(f.thumbnailLink, f.id),
  }));
}

/* ---------- card (memoized so filtering/loading more doesn't re-render all) ---------- */

const VideoCard = memo(function VideoCard({
  video,
  index,
  onPlay,
}: {
  video: GoogleDriveVideo;
  index: number;
  onPlay: (v: GoogleDriveVideo) => void;
}) {
  return (
    <article className="video-item">
      <button
        type="button"
        className="video-thumb"
        onClick={() => onPlay(video)}
        aria-label={`Play ${video.title}`}
      >
        <img
          src={video.thumb}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={(e) => {
            const img = e.currentTarget;
            const fallback = driveThumb(video.id);
            if (img.src !== fallback) img.src = fallback; // one retry, then give up
          }}
        />
        <span className="play-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor">
            <path d="M8 5v14l11-7z" />
          </svg>
        </span>
      </button>
      <div className="video-meta">
        <span className="video-no" aria-hidden="true">{String(index + 1).padStart(3, '0')}</span>
        <p className="video-item-title" title={video.title}>{video.title}</p>
        {video.category !== 'Other' && <span className="video-cat">{video.category}</span>}
      </div>
    </article>
  );
});

/* ---------- lightbox: the ONLY Drive player on the page ---------- */
/* Rendered in a portal on <body> so no parent (transform, overflow, etc.) can clip or mis-size it */

// Drive's player UI has a minimum usable size. Below this width we render the iframe at this
// size and scale it down, so the WHOLE player (controls included) shrinks with the screen.
const PLAYER_BASE_W = 640;
const PLAYER_BASE_H = 360;

function Lightbox({ video, onClose }: { video: GoogleDriveVideo; onClose: () => void }) {
  const playerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const [useFallback, setUseFallback] = useState(false); // true -> Drive iframe instead of native video

  useLayoutEffect(() => {
    const el = playerRef.current;
    if (!el) return;
    const update = () => setScale(Math.min(1, el.clientWidth / PLAYER_BASE_W));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const prevOverflow = document.body.style.overflow;
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  return createPortal(
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={video.title} onClick={onClose}>
      <div className="lightbox-inner" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="lightbox-close" onClick={onClose} aria-label="Close video">
          ×
        </button>
        <div className="lightbox-player" ref={playerRef}>
          {useFallback ? (
            <iframe
              src={`https://drive.google.com/file/d/${video.id}/preview?rm=minimal`}
              title={video.title}
              allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
              style={
                scale < 1
                  ? {
                      width: PLAYER_BASE_W,
                      height: PLAYER_BASE_H,
                      transform: `scale(${scale})`,
                      transformOrigin: '0 0',
                    }
                  : undefined
              }
            />
          ) : (
            <video
              className="lightbox-video"
              src={`https://www.googleapis.com/drive/v3/files/${video.id}?alt=media&key=${API_KEY}`}
              poster={video.thumb}
              controls
              autoPlay
              playsInline
              preload="metadata"
              onError={() => setUseFallback(true)} // unsupported codec / quota / not public -> Drive player
            />
          )}
        </div>
        <p className="lightbox-title">{video.title}</p>
      </div>
    </div>,
    document.body
  );
}

/* ---------- page ---------- */

function VideoGalleryCollection() {
  const [videos, setVideos] = useState<GoogleDriveVideo[]>([]);
  const [activeCategory, setActiveCategory] = useState<'All' | Category>('All');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState<GoogleDriveVideo | null>(null);

  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Stale-while-revalidate: show cached list instantly, refresh in the background
  useEffect(() => {
    const controller = new AbortController();
    let hadCache = false;

    try {
      const cached = sessionStorage.getItem(CACHE_KEY);
      if (cached) {
        setVideos(JSON.parse(cached));
        setLoading(false);
        hadCache = true;
      }
    } catch {
      /* ignore broken cache */
    }

    fetchAllVideos(controller.signal)
      .then((list) => {
        setVideos(list);
        setError(null);
        try {
          sessionStorage.setItem(CACHE_KEY, JSON.stringify(list));
        } catch {
          /* storage full / blocked */
        }
      })
      .catch((err: any) => {
        if (err.name === 'AbortError') return;
        console.error('Google Drive API fetch error:', err);
        if (!hadCache) {
          setError(
            `Failed to load videos: ${err.message} Please make sure the Google Drive folder and its videos are shared as 'Anyone with the link can view' and your API key is correct.`
          );
        }
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, []);

  const counts = useMemo(() => {
    const c: Record<string, number> = { All: videos.length };
    for (const v of videos) c[v.category] = (c[v.category] || 0) + 1;
    return c;
  }, [videos]);

  // Only show filter chips for categories that actually have videos
  const categories = useMemo(
    () => ['All', ...CATEGORY_ORDER.filter((c) => counts[c])] as ('All' | Category)[],
    [counts]
  );

  const filtered = useMemo(
    () => (activeCategory === 'All' ? videos : videos.filter((v) => v.category === activeCategory)),
    [videos, activeCategory]
  );

  const visible = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  const selectCategory = (c: 'All' | Category) => {
    setActiveCategory(c);
    setVisibleCount(PAGE_SIZE);
  };

  // Auto-load the next batch when the user nears the bottom
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) setVisibleCount((n) => n + PAGE_SIZE);
      },
      { rootMargin: '400px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, visibleCount]);

  const handlePlay = useCallback((v: GoogleDriveVideo) => setPlaying(v), []);
  const handleClose = useCallback(() => setPlaying(null), []);

  return (
    <div className="video-gallery-container">
     <header className="video-gallery-header">
  <h1 className="video-gallery-title">
    Our <span className="vg-o">video</span> <span className="vg-gold">gallery</span>
  </h1>
  <p className="video-gallery-subtitle">
    Weddings, prenups, events and more. Tap any video to watch.
  </p>
</header>

      {videos.length > 0 && (
        <div className="category-filter-bar">
          <div className="category-filter-container" role="tablist" aria-label="Filter by category">
            {categories.map((category) => (
              <button
                key={category}
                role="tab"
                aria-selected={activeCategory === category}
                className={`category-button ${activeCategory === category ? 'active' : ''}`}
                onClick={() => selectCategory(category)}
              >
                {category}
                <span className="category-count">{counts[category]}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="video-grid" aria-label="Loading videos">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="video-skeleton" />
          ))}
        </div>
      ) : error ? (
        <p className="status-message error-message">{error}</p>
      ) : filtered.length === 0 ? (
        <p className="status-message">No videos found for this category.</p>
      ) : (
        <>
          <div className="video-grid">
          {visible.map((video, i) => (
  <VideoCard key={video.id} video={video} index={i} onPlay={handlePlay} />
))}
          </div>

          {hasMore && (
            <div ref={sentinelRef} className="load-more-wrap">
              <button
                type="button"
                className="load-more-button"
                onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
              >
                Load more
              </button>
            </div>
          )}
        </>
      )}

      {playing && <Lightbox video={playing} onClose={handleClose} />}
    </div>
  );
}

export default VideoGalleryCollection;
