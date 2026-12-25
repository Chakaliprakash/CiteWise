import { useEffect, useState } from "react";

const SLIDES = [
  {
    id: "botanical",
    src: "/slides/slide-botanical.jpg",
    alt: "Classical dark botanical still-life floral painting",
    eyebrow: "Bring your documents",
    line2: "To clarity with",
    highlight: "CiteWise AI"
  },
  {
    id: "archive",
    src: "/slides/slide-archive.jpg",
    alt: "Antique gilded books, brass magnifying glass and inkwell still life",
    eyebrow: "Every answer grounded",
    line2: "In verifiable",
    highlight: "Source Citations"
  },
  {
    id: "compass",
    src: "/slides/slide-compass.jpg",
    alt: "Brass astrolabe, rolled parchment scrolls, and deep emerald ferns",
    eyebrow: "Navigate complex files",
    line2: "With precision",
    highlight: "BM25 Retrieval"
  }
];

export default function MediaCarousel({ documentCount = 0, readyCount = 0, apiOnline = false }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SLIDES.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [paused]);

  const activeSlide = SLIDES[activeIndex];

  return (
    <aside
      className="split-media-panel"
      aria-label="CiteWise highlights"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="carousel-frame">
        {SLIDES.map((slide, idx) => (
          <img
            key={slide.id}
            src={slide.src}
            alt={slide.alt}
            className={`carousel-image ${idx === activeIndex ? "is-active" : ""}`}
            loading={idx === 0 ? "eager" : "lazy"}
          />
        ))}

        <div className="carousel-scrim" aria-hidden="true" />

        {/* Subtle live status pill top-left */}
        <div className="carousel-status-chip" title={apiOnline ? "Spring Boot API connected" : "Backend offline"}>
          <span className={`carousel-status-dot ${apiOnline ? "online" : "offline"}`} />
          <span>{apiOnline ? `${readyCount}/${documentCount} Ready` : "API Offline"}</span>
        </div>

        {/* Bottom editorial caption */}
        <div className="carousel-caption">
          <p className="carousel-eyebrow">
            {activeSlide.eyebrow}
            <br />
            {activeSlide.line2}
          </p>
          <p className="carousel-highlight">{activeSlide.highlight}</p>
        </div>

        {/* Pill indicator dots */}
        <div className="carousel-dots" role="tablist" aria-label="Carousel slides">
          {SLIDES.map((slide, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Show slide ${idx + 1}: ${slide.highlight}`}
                className={`carousel-dot ${isActive ? "is-active" : ""}`}
                onClick={() => setActiveIndex(idx)}
              />
            );
          })}
        </div>
      </div>
    </aside>
  );
}
