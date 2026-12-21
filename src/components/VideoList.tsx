import React, { useEffect, useState } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Pagination } from 'swiper/modules';
import type { Swiper as SwiperType } from 'swiper';
import 'swiper/css';
import 'swiper/css/pagination';
import '../assets/styles/VideoList.css';

type GoogleDriveVideo = {
  id: string;
  googleDriveId: string;
  title: string;
  category: 'Wedding' | 'Prenup' | 'Event' | 'Corporate' | 'Ads' | 'Other';
};

const VIDEO_FOLDER_ID = import.meta.env.VITE_MAIN_VIDEO_FOLDER_ID;
const API_KEY = import.meta.env.VITE_GOOGLE_API;

const inferCategory = (name: string): GoogleDriveVideo['category'] => {
  const n = name.toLowerCase();
  if (n.includes('wedding')) return 'Wedding';
  if (n.includes('prenup') || n.includes('engagement')) return 'Prenup';
  if (n.includes('event') || n.includes('party')) return 'Event';
  if (n.includes('corporate') || n.includes('business')) return 'Corporate';
  if (n.includes('ad') || n.includes('commercial')) return 'Ads';
  return 'Other';
};

/* The Drive player loads only after a click, so we never mount
   several Drive players at once (avoids throttling / 403s). */
const VideoCard: React.FC<{ video: GoogleDriveVideo }> = ({ video }) => {
  const [play, setPlay] = useState(false);

  return (
    <article className="video-item">
      <div className="video-iframe-wrapper">
        {play ? (
          <iframe
            src={`https://drive.google.com/file/d/${video.googleDriveId}/preview`}
            title={video.title}
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            className="video-thumb"
            onClick={() => setPlay(true)}
            aria-label={`Play ${video.title}`}
          >
            <img
              src={`https://drive.google.com/thumbnail?id=${video.googleDriveId}&sz=w640`}
              alt=""
              loading="lazy"
            />
            {video.category !== 'Other' && (
              <span className="video-category">{video.category}</span>
            )}
            <span className="play-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
          </button>
        )}
      </div>
      <p className="video-item-title" title={video.title}>
        {video.title}
      </p>
    </article>
  );
};

const VideoList: React.FC = () => {
  const [videos, setVideos] = useState<GoogleDriveVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [swiper, setSwiper] = useState<SwiperType | null>(null);
  const [isBeginning, setIsBeginning] = useState(true);
  const [isEnd, setIsEnd] = useState(false);

  const sync = (s: SwiperType) => {
    setIsBeginning(s.isBeginning);
    setIsEnd(s.isEnd);
  };

  useEffect(() => {
    const fetchVideos = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          q: `'${VIDEO_FOLDER_ID}' in parents and mimeType contains 'video/' and trashed = false`,
          key: API_KEY,
          fields: 'files(id,name,mimeType)',
          pageSize: '100',
        });

        const response = await fetch(`https://www.googleapis.com/drive/v3/files?${params}`);
        if (!response.ok) {
          throw new Error(`HTTP error! Status: ${response.status}.`);
        }

        const data = await response.json();
        if (!data.files) {
          throw new Error('No video files found or invalid response from Google Drive API.');
        }

        const fetched: GoogleDriveVideo[] = data.files.map(
          (file: { id: string; name: string; mimeType: string }) => ({
            id: file.id,
            googleDriveId: file.id,
            title: file.name.replace(/\.(mp4|mov|avi|webm|mkv)$/i, ''),
            category: inferCategory(file.name),
          })
        );

        setVideos(fetched);
      } catch (err: any) {
        setError(
          `Failed to load videos: ${err.message}. Please ensure the Google Drive folder and its video contents are publicly accessible ('Anyone with the link can view') and your API key is correct.`
        );
        console.error('Google Drive API fetch error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchVideos();
  }, []);

  // Only the first 6 videos on the landing page
  const videosToDisplay = videos.slice(0, 6);

  return (
    <section id="video">
      <div className="gallery-container2">
        <div className="fbtitle2">
          <h1>Where Raw Footage Becomes Cinematic Magic</h1>
          <p>
            Bring your vision to life with professional video editing that captivates, engages, and
            inspires. Whether it’s for social media, business, events, or personal projects, we
            transform raw footage into polished, story-driven content that resonates. From seamless
            cuts to cinematic transitions, every frame is crafted with precision and creativity. Let
            your videos do more than just play—let them speak.
          </p>
        </div>

        <div className="fbcontent2">
          {loading ? (
            <div className="video-skeleton-row" aria-label="Loading videos">
              {[0, 1, 2].map((i) => (
                <div key={i} className="video-skeleton" />
              ))}
            </div>
          ) : error ? (
            <p className="status-message error-message">{error}</p>
          ) : videosToDisplay.length === 0 ? (
            <p className="status-message">
              No videos found. Please ensure Google Drive folder is accessible and contains videos.
            </p>
          ) : (
            <div className="video-slider">
              <Swiper
                modules={[Pagination]}
                pagination={{ clickable: true }}
                spaceBetween={24}
                slidesPerView={1}
                watchOverflow
                breakpoints={{
                  700: { slidesPerView: 2 },
                  1100: { slidesPerView: 3 },
                }}
                onSwiper={(s) => {
                  setSwiper(s);
                  sync(s);
                }}
                onSlideChange={sync}
                onResize={sync}
                onBreakpoint={sync}
                className="video-swiper"
              >
                {videosToDisplay.map((video) => (
                  <SwiperSlide key={video.id}>
                    <VideoCard video={video} />
                  </SwiperSlide>
                ))}
              </Swiper>

              {/* Arrows live OUTSIDE <Swiper> */}
              <button
                type="button"
                aria-label="Previous video"
                className="slider-btn slider-btn-prev"
                disabled={isBeginning}
                onClick={() => swiper?.slidePrev()}
              >
                ‹
              </button>
              <button
                type="button"
                aria-label="Next video"
                className="slider-btn slider-btn-next"
                disabled={isEnd}
                onClick={() => swiper?.slideNext()}
              >
                ›
              </button>
            </div>
          )}
        </div>

        <a href="/videos" className="my-app-button">
          Explore More Videos
        </a>
      </div>
    </section>
  );
};

export default VideoList;
