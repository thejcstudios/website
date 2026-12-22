import { useState } from "react";
import { useInView } from "./hooks/useInView"; // Adjust the path as needed
import GallerySlideItem from "./hooks/GallerySlideItem"; // Adjust the path as needed

function GallerySlider() {
  const slides = [
    {
      prev: "https://i.imgur.com/fCfqHxa.jpeg", // landscape
      next: "https://i.imgur.com/uNbh6Rr.jpeg", // square
      alt: "Gallery Slide - 1",
    },
    {
      prev: "https://i.imgur.com/QNvRcbN.jpeg",
      next: "https://i.imgur.com/Wrvxukx.jpeg",
      alt: "Gallery Slide - 2",
    },
    {
      prev: "https://i.imgur.com/8x37LDW.jpeg",
      next: "https://i.imgur.com/mpsr2Ke.jpeg",
      alt: "Gallery Slide - 3",
    },
    {
      prev: "https://i.imgur.com/XCYgD5A.jpeg",
      next: "https://i.imgur.com/7VePc2D.jpeg",
      alt: "Gallery Slide - 4",
    },
    {
      prev: "https://i.imgur.com/KjgIJVy.jpeg",
      next: "https://i.imgur.com/murjth9.jpeg",
      alt: "Gallery Slide - 5",
    },
  ];

  const [activeIndex, setActiveIndex] = useState(0);

  const { ref: titleRef, isVisible: isTitleVisible } = useInView(0.2, "0px", true);
  const { ref: textRef, isVisible: isTextVisible } = useInView(0.2, "0px", true);
  const { ref: wrapperRef, isVisible: isWrapperVisible } = useInView(0.2, "0px", true);

  return (
    <section id="photo" className="base-template">
      <div className="wrapper base-template__wrapper">
      <h1
  ref={titleRef}
  className={`base-template__title ${isTitleVisible ? "visible" : ""}`}
>
  Elevating <span className="gs-outline">stylish</span> <span className="gs-gold">photography</span>
</h1>

<div
  ref={textRef}
  className={`base-template__text ${isTextVisible ? "visible" : ""}`}
>
  We turn weddings, milestones and editorial shoots into timeless visual stories, with a
  stylish touch and real emotion in every frame.
</div>

        <div
          ref={wrapperRef}
          className={`base-template__content ${isWrapperVisible ? "visible" : ""}`}
        >
          <div className="gallery-slider">
            <div className="gallery-slider__slider">
              <div className="gallery-slider__wrapper">
                {slides.map((slide, index) => (
                  <GallerySlideItem
                    key={index}
                    slide={slide}
                    index={index}
                    isActive={index === activeIndex}
                    onClick={() => setActiveIndex(index)}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default GallerySlider;
