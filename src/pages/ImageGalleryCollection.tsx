import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import '../assets/styles/ImageGalleryCollection.css';

type Category = 'Wedding' | 'Prenup' | 'Events' | 'Corporate' | 'Ads' | 'Other';

type DriveGalleryImage = {
  id: string;
  title: string;
  category: Category;
};

const FOLDER_ID = import.meta.env.VITE_GOOGLE_DRIVE_FOLDER_ID;
const API_KEY = import.meta.env.VITE_GOOGLE_API;

const PAGE_SIZE = 24; // cards rendered per batch
const CACHE_KEY = 'image-gallery-cache-v1';
const CATEGORY_ORDER: Category[] = ['Wedding', 'Prenup', 'Events', 'Corporate', 'Ads', 'Other'];

/* ---------- helpers ---------- */

// Grid cards load a SMALL version; the big one is only fetched in the lightbox.
// (Before: every card downloaded the full-resolution original.)
const thumbUrl = (id: string) => `https://lh3.googleusercontent.com/d/${id}=w500`;
const fullUrl = (id: string) => `https://lh3.googleusercontent.com/d/${id}=w1800`;
const driveThumbFallback = (id: string) => `https://drive.google.com/thumbnail?id=${id}&sz=w500`;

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

async function fetchAllImages(signal: AbortSignal): Promise<DriveGalleryImage[]> {
  const files: { id: string; name: string }[] = [];
  let pageToken: string | undefined;

  do {
    const params = new URLSearchParams({
      q: `'${FOLDER_ID}' in parents and mimeType contains 'image/' and trashed = false`,
      key: API_KEY,
      fields: 'nextPageToken,files(id,name)',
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
    title: f.name.replace(/\.(jpe?g|png|webp|gif|heic)$/i, '').replace(/_+/g, ' ').trim(),
    category: inferCategory(f.name),
  }));
}

/* ---------- card (memoized so filtering / loading more doesn't re-render everything) ---------- */

const ImageCard = memo(function ImageCard({
  image,
  index,
  onOpen,
}: {
  image: DriveGalleryImage;
  index: number;
  onOpen: (index: number) => void;
}) {
  const [loaded, setLoaded] = useState(false);

  // Cached images can finish loading before React attaches onLoad
  const imgRef = useCallback((el: HTMLImageElement | null) => {
    if (el && el.complete && el.naturalWidth > 0) setLoaded(true);
  }, []);

  return (
    <button
      type="button"
      className="ig-item"
      onClick={() => onOpen(index)}
      aria-label={`View ${image.title || 'image'}`}
    >
      <img
        ref={imgRef}
        className={loaded ? 'loaded' : ''}
        src={thumbUrl(image.id)}
        alt={image.title}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={(e) => {
          const img = e.currentTarget;
          const fallback = driveThumbFallback(image.id);
          if (img.src !== fallback) img.src = fallback; // one retry, then give up
        }}
      />
      <span className="ig-no" aria-hidden="true">{String(index + 1).padStart(3, '0')}</span>
    </button>
  );
});

/* ---------- lightbox with prev / next, keyboard and swipe ---------- */

function Lightbox({
  images,
  index,
  onClose,
  onNavigate,
}: {
  images: DriveGalleryImage[];
  index: number;
  onClose: () => void;
  onNavigate: (delta: number) => void;
}) {
  const image = images[index];
  const [loaded, setLoaded] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => setLoaded(false), [image.id]);

  // Lock page scroll while open (restore whatever it was before)
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') onNavigate(-1);
      else if (e.key === 'ArrowRight') onNavigate(1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, onNavigate]);

  // Preload the neighbours so next/prev feels instant
  useEffect(() => {
    if (images.length < 2) return;
    [-1, 1].forEach((d) => {
      const n = images[(index + d + images.length) % images.length];
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.src = fullUrl(n.id);
    });
  }, [index, images]);

  return (
    <div
      className="ig-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={image.title || 'Image viewer'}
      onClick={onClose}
      onTouchStart={(e) => (touchStartX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchStartX.current == null) return;
        const dx = e.changedTouches[0].clientX - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(dx) > 50) onNavigate(dx < 0 ? 1 : -1);
      }}
    >
      <button type="button" className="ig-lightbox-close" onClick={onClose} aria-label="Close">
        ×
      </button>

      {images.length > 1 && (
        <>
          <button
            type="button"
            className="ig-lightbox-nav ig-prev"
            aria-label="Previous image"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate(-1);
            }}
          >
            ‹
          </button>
          <button
            type="button"
            className="ig-lightbox-nav ig-next"
            aria-label="Next image"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate(1);
            }}
          >
            ›
          </button>
        </>
      )}

      <figure className="ig-lightbox-figure" onClick={(e) => e.stopPropagation()}>
        {!loaded && <div className="ig-spinner" aria-hidden="true" />}
        <img
          key={image.id}
          className={loaded ? 'loaded' : ''}
          src={fullUrl(image.id)}
          alt={image.title}
          referrerPolicy="no-referrer"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={(e) => {
            const img = e.currentTarget;
            const fallback = thumbUrl(image.id);
            if (img.src !== fallback) img.src = fallback;
            else setLoaded(true);
          }}
        />
        <figcaption>
          {image.title && <span className="ig-caption-title">{image.title}</span>}
          <span className="ig-caption-count">
            {index + 1} / {images.length}
          </span>
        </figcaption>
      </figure>
    </div>
  );
}

/* ---------- page ---------- */

const DriveImageGallery = () => {
  const [images, setImages] = useState<DriveGalleryImage[]>([]);
  const [activeCategory, setActiveCategory] = useState<'All' | Category>('All');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Stale-while-revalidate: show cached list instantly, refresh in the background
  useEffect(() => {
    const controller = new AbortController();
    let hadCache = false;

    try {
      const cached = sessionStorage.getItem(CACHE_KEY);
      if (cached) {
        setImages(JSON.parse(cached));
        setLoading(false);
        hadCache = true;
      }
    } catch {
      /* ignore broken cache */
    }

    fetchAllImages(controller.signal)
      .then((list) => {
        setImages(list);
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
            `Failed to fetch images: ${err.message} Please make sure the Google Drive folder and its images are shared as 'Anyone with the link can view' and your API key is correct.`
          );
        }
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, []);

  const counts = useMemo(() => {
    const c: Record<string, number> = { All: images.length };
    for (const img of images) c[img.category] = (c[img.category] || 0) + 1;
    return c;
  }, [images]);

  // Only show filter chips for categories that actually have images
  const categories = useMemo(
    () => ['All', ...CATEGORY_ORDER.filter((c) => counts[c])] as ('All' | Category)[],
    [counts]
  );

  const filtered = useMemo(
    () => (activeCategory === 'All' ? images : images.filter((i) => i.category === activeCategory)),
    [images, activeCategory]
  );

  const visible = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  const selectCategory = (c: 'All' | Category) => {
    setActiveCategory(c);
    setVisibleCount(PAGE_SIZE);
    setLightboxIndex(null);
  };

  // Auto-load the next batch when the user nears the bottom
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) setVisibleCount((n) => n + PAGE_SIZE);
      },
      { rootMargin: '600px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, visibleCount]);

  const openLightbox = useCallback((i: number) => setLightboxIndex(i), []);
  const closeLightbox = useCallback(() => setLightboxIndex(null), []);
  const navigate = useCallback(
    (delta: number) =>
      setLightboxIndex((i) => (i == null ? i : (i + delta + filtered.length) % filtered.length)),
    [filtered.length]
  );

  return (
    <>
      <div className="ig-container">
      <header className="ig-header">

  <h1 className="ig-title">
    Our <span className="ig-o">image</span> <span className="ig-gold">gallery</span>
  </h1>
  <p className="ig-subtitle">A look at our favorite moments. Tap any photo to enlarge.</p>
</header>

        {images.length > 0 && (
          <div className="ig-filter-bar">
            <div className="ig-filters" role="tablist" aria-label="Filter by category">
              {categories.map((category) => (
                <button
                  key={category}
                  role="tab"
                  aria-selected={activeCategory === category}
                  className={`ig-filter-button ${activeCategory === category ? 'active' : ''}`}
                  onClick={() => selectCategory(category)}
                >
                  {category}
                  <span className="ig-filter-count">{counts[category]}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {loading ? (
          <div className="ig-grid" aria-label="Loading images">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="ig-skeleton" />
            ))}
          </div>
        ) : error ? (
          <p className="ig-status ig-error">{error}</p>
        ) : filtered.length === 0 ? (
          <p className="ig-status">No images found for this category.</p>
        ) : (
          <>
            <div className="ig-grid">
              {visible.map((image, i) => (
                <ImageCard key={image.id} image={image} index={i} onOpen={openLightbox} />
              ))}
            </div>

            {hasMore && (
              <div ref={sentinelRef} className="ig-load-more-wrap">
                <button
                  type="button"
                  className="ig-load-more"
                  onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                >
                  Load more
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {lightboxIndex !== null && filtered[lightboxIndex] && (
        <Lightbox
          images={filtered}
          index={lightboxIndex}
          onClose={closeLightbox}
          onNavigate={navigate}
        />
      )}
    </>
  );
};

export default DriveImageGallery;
