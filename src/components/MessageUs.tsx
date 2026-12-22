
import React, { useState } from 'react';
import '../assets/styles/MessageUs.css';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const WEB3FORMS_ACCESS_KEY = 'd8107e14-df4d-47ec-8ffd-c74e283b716d';

function MessageUs() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phoneNumber: '',
    subject: '',
    message: '',
    company: ''
  });

  const [loading, setLoading] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Honeypot protection
    if (formData.company.trim() !== '') {
      toast.warn('Suspicious submission detected.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          from_name: 'JC Studios Website',
          subject: `New Website Inquiry: ${formData.subject}`,
          name: formData.name,
          email: formData.email,
          phoneNumber: formData.phoneNumber,
          message: formData.message
        })
      });

      const result = await response.json();

      if (response.ok && result.success) {
        toast.success(
          'Thank you for your message. We’ll get back to you shortly.'
        );

        setFormData({
          name: '',
          email: '',
          phoneNumber: '',
          subject: '',
          message: '',
          company: ''
        });
      } else {
        toast.error(
          result.message || 'Failed to send message. Please try again.'
        );
      }
    } catch (error) {
      toast.error(
        'Network error. Please check your connection and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="message" className="mu">
      <div className="mu-inner">
        <div className="mu-intro">
          <h2 className="mu-big">
            Let’s <span className="mu-o">make</span>{' '}
            <span className="mu-gold">something</span>
          </h2>

          <p className="mu-lead">
            Tell us about your wedding, event or project. We read every
            message and reply as soon as we can.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mu-slate">
          <div className="mu-clapper" aria-hidden="true">
            <span>SCENE 01</span>
            <span>TAKE 01</span>
            <span>JC STUDIOS</span>
          </div>

          <div className="mu-body">
            <div className="mu-row">
              <label htmlFor="name">Name</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                autoComplete="name"
                required
              />
            </div>

            <div className="mu-row">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                autoComplete="email"
                required
              />
            </div>

            <div className="mu-row">
              <label htmlFor="phoneNumber">
                Phone <i>optional</i>
              </label>
              <input
                type="tel"
                id="phoneNumber"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handleChange}
                autoComplete="tel"
              />
            </div>

            <div className="mu-row">
              <label htmlFor="subject">Subject</label>
              <input
                type="text"
                id="subject"
                name="subject"
                value={formData.subject}
                onChange={handleChange}
                required
              />
            </div>

            <div className="mu-row mu-row-msg">
              <label htmlFor="message">Message</label>
              <textarea
                id="message"
                name="message"
                value={formData.message}
                onChange={handleChange}
                rows={4}
                required
              />
            </div>

            {/* Honeypot field */}
            <div className="mu-hp" aria-hidden="true">
              <label htmlFor="company">Company</label>
              <input
                type="text"
                id="company"
                name="company"
                value={formData.company}
                onChange={handleChange}
                autoComplete="off"
                tabIndex={-1}
              />
            </div>

            <button
              type="submit"
              className="mu-send"
              disabled={loading}
            >
              <span>{loading ? 'Sending…' : 'Send message'}</span>

              <svg
                viewBox="0 0 24 24"
                width="26"
                height="26"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="square"
                aria-hidden="true"
              >
                <path d="M4 12h16M13 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </form>
      </div>

      <ToastContainer
        position="top-center"
        autoClose={5000}
        hideProgressBar={false}
        closeOnClick
      />
    </section>
  );
}

export default MessageUs;
