import React, { useState, useEffect } from 'react';
import '../assets/styles/Footer1.css';

type Modal = 'privacy' | 'faq' | 'terms' | null;

const Footer: React.FC = () => {
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [modal, setModal] = useState<Modal>(null);

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 300);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // close the pop-up with Escape and stop the page from scrolling behind it
  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setModal(null);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [modal]);

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <footer id="footer" className="ft">
      <div className="ft-inner">
        {/* Big call to action */}
        <div className="ft-top">
          <h2 className="ft-cta">
            Let’s tell
            <br />
            your story.
          </h2>
          <a className="ft-mail" href="mailto:corderojervine@gmail.com">
            <span>corderojervine@gmail.com</span>
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" aria-hidden="true">
              <path d="M5 19L19 5M8 5h11v11" />
            </svg>
          </a>
        </div>

        <div className="ft-cols">
          <div className="ft-col ft-about">
            <h3>The JC Studios</h3>
            <p>
              Full-service photo and video studio specializing in events, corporate shoots and creative
              content. We capture your most important moments with clarity, style and emotion.
            </p>
            <div className="ft-social">
              <a href="https://www.facebook.com/thejcstudios" aria-label="Facebook"><i className="fab fa-facebook-f"></i></a>
              <a href="https://www.instagram.com/thejcstudios/?hl=en" aria-label="Instagram"><i className="fab fa-instagram"></i></a>
              <a href="https://ph.linkedin.com/in/the-jcstudios" aria-label="LinkedIn"><i className="fab fa-linkedin-in"></i></a>
              <a href="#" aria-label="Twitter"><i className="fab fa-twitter"></i></a>
              <a href="#" aria-label="YouTube"><i className="fab fa-youtube"></i></a>
            </div>
          </div>

          <div className="ft-col">
            <h3>Navigation</h3>
            <ul>
              <li><a href="/#">Home</a></li>
              <li><a href="/#about">About</a></li>
              <li><a href="/images">Image Gallery</a></li>
              <li><a href="/videos">Video Gallery</a></li>
              <li><a href="/invitation">Website Invitations</a></li>
              <li><a href="/#services">Services</a></li>
            </ul>
          </div>

          <div className="ft-col">
            <h3>Contact</h3>
            <ul className="ft-contact">
              <li>
                <small>Studio</small>
                Silang, Cavite
                <br />
                4118 Philippines
              </li>
              <li>
                <small>Mobile</small>
                <a href="tel:09523921025">09523921025</a>
              </li>
              <li>
                <small>Email</small>
                <a href="mailto:corderojervine@gmail.com">corderojervine@gmail.com</a>
              </li>
            </ul>
          </div>

          <div className="ft-col">
            <h3>Website by</h3>
            <ul>
              <li>
                <a href="https://ronnelsantos.vercel.app" target="_blank" rel="noopener noreferrer">Webworks ↗</a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Giant wordmark */}
      <div className="ft-word" aria-hidden="true">THE JC STUDIOS</div>

      <div className="ft-bottom">
        <span>&copy; {new Date().getFullYear()} The JC Studios. All rights reserved.</span>
        <span className="ft-legal">
          <button type="button" onClick={() => setModal('privacy')}>Privacy Policy</button>
          <button type="button" onClick={() => setModal('faq')}>FAQ</button>
          <button type="button" onClick={() => setModal('terms')}>Terms of Service</button>
        </span>
      </div>

      {/* Back to top */}
      <button
        type="button"
        className={`ft-top-btn${showBackToTop ? ' is-on' : ''}`}
        aria-label="Back to top"
        onClick={scrollToTop}
      >
        <i className="fas fa-arrow-up"></i>
      </button>

      {/* Pop-ups */}
      {modal && (
        <div className="ft-overlay" onClick={() => setModal(null)}>
          <div className="ft-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="ft-close" aria-label="Close" onClick={() => setModal(null)}>×</button>

            {modal === 'privacy' && (
              <>
                <h3>Privacy Policy</h3>
                <p>We respect your privacy and are committed to protecting it. Any personal data submitted through our site will never be shared without your permission. Your information is used solely for communication and service delivery purposes.</p>
                <p><strong>Information Collection:</strong> We collect only necessary information you provide such as your name, email, and any messages or content you submit.</p>
                <p><strong>Cookies:</strong> Our website may use cookies to enhance your browsing experience. Cookies are small data files stored on your device. You can control cookie preferences through your browser settings.</p>
                <p><strong>Data Security:</strong> We implement appropriate security measures to protect your data from unauthorized access or disclosure.</p>
                <p><strong>Third Parties:</strong> We do not sell or rent your personal information. However, we may share data with trusted service providers to help operate our website and services, all under strict confidentiality agreements.</p>
                <p><strong>Your Rights:</strong> You have the right to access, update, or delete your personal information by contacting us directly.</p>
              </>
            )}

            {modal === 'faq' && (
              <>
                <h3>Frequently Asked Questions</h3>
                <p><strong>Q: How do I book a session?</strong><br />Contact us through Facebook, Messenger, or email. We'll confirm your preferred date and send booking instructions.</p>
                <p><strong>Q: What services do you offer?</strong><br />We offer event photography, video production, corporate shoots, and creative content creation.</p>
                <p><strong>Q: Where is your studio located?</strong><br />Silang, Cavite, Philippines. We also offer on-location coverage.</p>
                <p><strong>Q: What is your cancellation policy?</strong><br />Please notify us at least 48 hours before your session to reschedule or cancel without penalty.</p>
                <p><strong>Q: How long does it take to receive my photos/videos?</strong><br />Typically, we deliver the final edited content within 2-3 weeks after the session.</p>
                <p><strong>Q: Can I request specific shots or styles?</strong><br />Absolutely! We encourage you to share your vision so we can tailor the session to your preferences.</p>
              </>
            )}

            {modal === 'terms' && (
              <>
                <h3>Terms of Service</h3>
                <p>Welcome to thejcstudios.com. By accessing or using our website, you agree to comply with and be bound by the following terms and conditions. Please read them carefully.</p>
                <p><strong>Use of the Website</strong><br />You agree to use the website only for lawful purposes and in a way that does not infringe the rights of, restrict, or inhibit anyone else’s use and enjoyment of the site.</p>
                <p><strong>Intellectual Property</strong><br />All content on this website, including text, images, logos, and videos, is the property of The JC Studios or its licensors and is protected by copyright and other intellectual property laws. You may not reproduce, distribute, or use any content without prior written permission.</p>
                <p><strong>User Content</strong><br />If you submit any content (such as comments, photos, or messages) to the site, you grant us a non-exclusive, royalty-free, worldwide license to use, reproduce, and display that content on the website and related marketing materials.</p>
                <p><strong>Limitation of Liability</strong><br />The JC Studios is not responsible for any damages arising from your use of the website or any content therein. The website is provided "as is" without warranties of any kind.</p>
                <p><strong>Changes to Terms</strong><br />We may update these Terms of Service at any time without prior notice. Your continued use of the site after changes implies your acceptance of the new terms.</p>
                <p><strong>Governing Law</strong><br />These terms are governed by the laws of the Philippines. Any disputes will be resolved under the jurisdiction of the courts in the Philippines.</p>
              </>
            )}
          </div>
        </div>
      )}
    </footer>
  );
};

export default Footer;