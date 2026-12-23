import { useEffect, useState } from 'react';
import '../assets/styles/Invitation.css';

type Category = 'Desktop' | 'Mobile' | 'Other';

type InvitationVideo = {
  id: string;
  title: string;
  category: Category;
  siteUrl?: string;
};

const VIDEO_FOLDER_ID = import.meta.env.VITE_INVITATION_VIDEO_FOLDER_ID;
const API_KEY = import.meta.env.VITE_GOOGLE_API;

const thumb = (id: string) => `https://drive.google.com/thumbnail?id=${id}&sz=w640`;

/* The Drive player loads only after a click, so several players never mount at once. */
function InvitationCard({ video, index }: { video: InvitationVideo; index: number }) {
  const [play, setPlay] = useState(false);
  const host = video.siteUrl ? video.siteUrl.replace('https://', '') : 'thejcstudios.com';

  return (
    <article className={`inv-card${video.category === 'Mobile' ? ' is-mobile' : ''}`}>
      <div className="inv-bar" aria-hidden="true">
        <span className="inv-dots"><i /><i /><i /></span>
        <span className="inv-url">{host}</span>
      </div>

      <div className="inv-media">
        {play ? (
          <iframe
            src={`https://drive.google.com/file/d/${video.id}/preview`}
            title={video.title}
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <button type="button" className="inv-thumb" onClick={() => setPlay(true)} aria-label={`Play ${video.title}`}>
            <img src={thumb(video.id)} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
            <span className="inv-play" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
            </span>
          </button>
        )}
      </div>

      <div className="inv-meta">
        <span className="inv-no" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
        <p className="inv-name" title={video.title}>{video.title}</p>
        {video.siteUrl && (
          <a href={video.siteUrl} target="_blank" rel="noopener noreferrer" className="inv-link">
            View website <span aria-hidden="true">↗</span>
          </a>
        )}
      </div>
    </article>
  );
}

function Invitation() {
  const [videos, setVideos] = useState<InvitationVideo[]>([]);
  const [activeCategory, setActiveCategory] = useState<'All' | Category>('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    const fetchVideos = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          q: `'${VIDEO_FOLDER_ID}' in parents and mimeType contains 'video/' and trashed = false`,
          key: API_KEY,
          fields: 'files(id,name,mimeType)',
          pageSize: '1000',
        });

        const response = await fetch(`https://www.googleapis.com/drive/v3/files?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}.`);

        const data = await response.json();
        if (!data.files) throw new Error('No video files found or invalid response from Google Drive API.');

        const fetched: InvitationVideo[] = data.files.map((file: { id: string; name: string }) => {
          const lower = file.name.toLowerCase();
          let category: Category = 'Other';
          if (lower.includes('desktop')) category = 'Desktop';
          else if (lower.includes('mobile') || lower.includes('phone')) category = 'Mobile';

          // Slug = the part of the file name just before the extension
          const match = lower.match(/([a-z0-9-]+)\.(mp4|webm|mov)$/);
          const slug = match ? match[1] : '';

          return {
            id: file.id,
            title: file.name.replace(/\.(mp4|mov|avi|webm|mkv)$/i, '').replace(/_+/g, ' ').trim(),
            category,
            siteUrl: slug ? `https://${slug}.thejcstudios.com` : undefined,
          };
        });

        setVideos(fetched);
      } catch (err: any) {
        if (err.name === 'AbortError') return;
        setError(`Failed to load videos: ${err.message}. Please ensure the Google Drive folder and its video contents are publicly accessible ('Anyone with the link can view') and your API key is correct.`);
        console.error('Google Drive API fetch error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchVideos();
    return () => controller.abort();
  }, []);

  const tabs: ('All' | Category)[] = ['All', 'Desktop', 'Mobile'];
  const count = (c: 'All' | Category) => (c === 'All' ? videos.length : videos.filter((v) => v.category === c).length);
  const filtered = videos.filter((v) => activeCategory === 'All' || v.category === activeCategory);

  return (
    <div className="inv">
      <header className="inv-header">
     
        <h1 className="inv-title">
          Our <span className="inv-o">website</span> <span className="inv-gold">invitations</span>
        </h1>
        <p className="inv-sub">Watch a preview, then open the live invitation.</p>
      </header>

      <div className="inv-tabs-bar">
        <div className="inv-tabs" role="tablist" aria-label="Filter by device">
          {tabs.map((c) => (
            <button
              key={c}
              role="tab"
              aria-selected={activeCategory === c}
              className={`inv-tab${activeCategory === c ? ' active' : ''}`}
              onClick={() => setActiveCategory(c)}
            >
              {c}
              <span className="inv-count">{count(c)}</span>
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="inv-grid" aria-label="Loading videos">
          {[0, 1, 2].map((i) => <div key={i} className="inv-skeleton" />)}
        </div>
      ) : error ? (
        <p className="inv-status inv-error">{error}</p>
      ) : filtered.length === 0 ? (
        <p className="inv-status">No videos found for this category.</p>
      ) : (
        <div className={`inv-grid${activeCategory === 'Mobile' ? ' is-narrow' : ''}`}>
          {filtered.map((video, i) => (
            <InvitationCard key={video.id} video={video} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}

export default Invitation;