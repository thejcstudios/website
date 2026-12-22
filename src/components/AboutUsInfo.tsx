import { useEffect, useRef } from 'react';
import '../assets/styles/AboutUsInfo.css';

type TeamMember = { id: string; name: string; title: string; imageUrl: string; bio: string };

const TEAM: TeamMember[] = [
  {
    id: 'member1', name: 'JC', title: 'Creative Director / Editor',
    imageUrl: 'https://i.imgur.com/YLJPbD9.jpeg',
    bio: 'I lead the vision and style of our photo and video projects, capturing emotion, detail and cinematic quality in every frame.',
  },
  {
    id: 'member2', name: 'REYN', title: 'Senior Film Maker',
    imageUrl: 'https://i.imgur.com/BtPFJmS.jpeg',
    bio: 'Reyn manages the team while spotting the important moments in a candid shooting style.',
  },
  {
    id: 'member3', name: 'MJ', title: 'Senior Cinematographer',
    imageUrl: 'https://i.imgur.com/8nF8zC4.jpeg',
    bio: 'MJ brings power shots and strong direction, making every film more thrilling to watch.',
  },
  {
    id: 'member4', name: 'KYLE', title: 'Senior Lensman',
    imageUrl: 'https://i.imgur.com/MxCMw1d.jpeg',
    bio: 'Kyle preserves every second and every feeling of your special day through his lens.',
  },
];



const TeamSection = () => {
  const gridRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          grid.classList.add('is-in');
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(grid);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="tm" id="team" aria-labelledby="tm-title">
      <header className="tm-head">
      
        <h2 id="tm-title" className="tm-big">
          Meet the <span className="tm-o">crew</span>
        </h2>
        <p className="tm-intro">
          The photographers, filmmakers and editors who turn your moments into timeless memories.
        </p>
      </header>

      <ul ref={gridRef} className="tm-grid">
        {TEAM.map((m, i) => (
          <li key={m.id} className="tm-card" style={{ '--i': i } as React.CSSProperties} tabIndex={0}>
            <div className="tm-photo">
              <img
                src={m.imageUrl}
                alt={m.name}
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = 'https://placehold.co/600x800/222228/ffd700?text=' + encodeURIComponent(m.name);
                }}
              />
             
              <div className="tm-info">
                <h3 className="tm-name">{m.name}</h3>
                <p className="tm-role">{m.title}</p>
                <p className="tm-bio">{m.bio}</p>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default TeamSection;