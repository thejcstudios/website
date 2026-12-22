// Services.tsx
import { useEffect, useRef } from 'react';
import '../assets/styles/Services.css';

type Word = [text: string, outline?: boolean];

const SERVICES: {
  no: string;
  title: Word[];
  text: string;
  tags: string[];
  img: string;
  alt: string;
}[] = [
  {
    no: '01',
    title: [['Creative'], ['Photography', true], ['& Videography']],
    text: "Your wedding day goes by fast. We capture every look, laugh and tear in photo and video, and deliver Same Day Edits so you can relive it that evening.",
    tags: ['Photo & Video', 'Same Day Edit', 'E-Invitations', 'Editing'],
    img: 'https://i.imgur.com/7XUgvLC.jpeg',
    alt: 'Creative Photography',
  },
  {
    no: '02',
    title: [['Professional'], ['Event', true], ['Coverage']],
    text: "From product launches to company milestones, we document your event with a clean, professional look that shows off your brand.",
    tags: ['Product launches', 'Milestones', 'Annual gatherings'],
    img: 'https://i.imgur.com/qXHiuj8.jpeg',
    alt: 'Professional Event Coverage',
  },
];

function Services() {
  const itemRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.25 }
    );
    itemRefs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <section className="sv" id="services" aria-labelledby="sv-title">
      <header className="sv-head">
        <h2 id="sv-title" className="sv-big">
        Here's the <span className="sv-o">Deal</span>
        </h2>
      </header>

      {SERVICES.map((s, i) => (
        <article
          key={s.no}
          ref={(el) => { itemRefs.current[i] = el; }}
          className={`sv-item${i % 2 ? ' is-rev' : ''}`}
        >
      

          <div className="sv-text">
            <h3 className="sv-title">
              {s.title.map(([word, outline]) => (
                <span key={word} className={`sv-line${outline ? ' sv-o' : ''}`}>{word}</span>
              ))}
            </h3>
            <p className="sv-p">{s.text}</p>
            <ul className="sv-tags">
              {s.tags.map((t) => <li key={t}>{t}</li>)}
            </ul>
            <a className="sv-link" href="#projects">See our work <span aria-hidden="true">→</span></a>
          </div>

          <figure className="sv-media">
            <div className="sv-img">
              <img
                src={s.img}
                alt={s.alt}
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = 'https://placehold.co/600x750/e5e1d6/111827?text=Image+Load+Error';
                }}
              />
            </div>
            <figcaption className="sv-rec"><i /> REC {s.no}</figcaption>
          </figure>
        </article>
      ))}
    </section>
  );
}

export default Services;