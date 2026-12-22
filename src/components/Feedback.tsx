import type { FC } from "react";
import { useFacebookSDK } from "./hooks/useFacebookSDK";
import { useInView } from "./hooks/useInView";
import "../assets/styles/Feedback.css";

type FacebookPost = { id: number; href: string; type: "post" | "video" };

const posts: FacebookPost[] = [
  { id: 6, type: "post", href: "https://www.facebook.com/thejcstudios/posts/pfbid0B7cJPvPjteP2s2wbZXacyjEk6V2jKwZ7sTGtYttch4PY8KU2fFBWkPo7ErQsfbEel" },
  { id: 1, type: "post", href: "https://www.facebook.com/thejcstudios/posts/pfbid02JeKiEENV7Ct1Py8J8LQr1REhKn2Kc5jPvfYJPiZE2tyPJh6NGAxxvGYXGZaPZFh4l" },
  { id: 2, type: "video", href: "https://www.facebook.com/thejcstudios/videos/603929162627156/" },
  { id: 4, type: "video", href: "https://www.facebook.com/thejcstudios/videos/1347114696517539/" },
  { id: 5, type: "video", href: "https://www.facebook.com/thejcstudios/videos/1887870024879986" },
];

const Feedback: FC = () => {
  useFacebookSDK();
  const { ref, isVisible } = useInView<HTMLDivElement>(0.1, "0px", true);

  return (
    <section id="feedback" className="fb">
      <div ref={ref} className={`fb-inner${isVisible ? " is-in" : ""}`}>
        <header className="fb-head">
          <h2 className="fb-big">
            Client <span className="fb-o">feedback</span> &amp; <span className="fb-gold">highlights</span>
          </h2>
          <p className="fb-intro">
            Every post tells a story, and every story reflects the trust, happiness and memories
            we've built with our amazing clients.
          </p>
        </header>

        <div className="fb-grid">
          {posts.map((post) => (
            <div key={post.id} className="fb-item">
              {post.type === "post" ? (
                <div className="fb-post" data-href={post.href} data-width="500"></div>
              ) : (
                <div className="fb-video" data-href={post.href} data-width="500" data-show-text="true"></div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Feedback;