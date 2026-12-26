import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import YouTube from "./YouTube";
import BrowseGallery from "../hooks/BrowseGallery";
import { useSwipeable } from "react-swipeable";
import { IoChevronBack, IoChevronForward, IoCopyOutline } from "react-icons/io5";
import Layout from "../layout/Layout";
import Handlers from "../hooks/Handlers";
import i18next, { isSerbian } from "../../services/i18next";
import apiClient from "../../services/apiClient";

function Press() {
  const { t, i18n } = useTranslation();
  const [pressData, setPressData] = useState(null);

  const [currentImageIndex, setCurrentImageIndex] = useState(null);
  const [currentImageArray, setCurrentImageArray] = useState([]);

  useEffect(() => {
    const storedLanguage = localStorage.getItem("selectedLanguage");
    if (storedLanguage) i18next.changeLanguage(storedLanguage);
  }, []);

  useEffect(() => {
    apiClient.getPress()
      .then(data => setPressData(data))
      .catch(err => console.error('Failed to load press data:', err));
  }, []);

  // TV remotes navigate by focus: the viewer focuses its Next arrow so OK turns
  // the page, and closing returns focus to the cover that opened it.
  const openerRef = useRef(null);
  const nextButtonRef = useRef(null);

  const openPopup = (imageIndex, imageArray) => {
    openerRef.current = document.activeElement;
    setCurrentImageIndex(imageIndex);
    setCurrentImageArray(imageArray);
  };

  const closePopup = () => {
    setCurrentImageIndex(null);
    openerRef.current?.focus?.();
  };

  const popupOpen = currentImageIndex !== null;
  useEffect(() => {
    if (popupOpen) nextButtonRef.current?.focus();
  }, [popupOpen]);

  const pageCount = currentImageArray.length;
  const hasPrev = currentImageIndex > 0;
  const hasNext = currentImageIndex < pageCount - 1;

  const prevImage = () => {
    if (hasPrev) setCurrentImageIndex(i => i - 1);
  };

  const nextImage = () => {
    if (hasNext) setCurrentImageIndex(i => i + 1);
  };

  // Touch swipes only: mouse users have the arrows and click-to-advance, and a
  // mouse drag would also fire a click.
  const handlers = useSwipeable({
    onSwipedLeft: nextImage,
    onSwipedRight: prevImage,
    preventScrollOnSwipe: true,
  });

  const isSr = isSerbian(i18n.language);

  if (!pressData) return <Layout><div className="py-40 text-center text-gray-400">{t("loading")}</div></Layout>;

  const { articles, moreArticles, videoIds } = pressData;

  return (
    <Layout>
      <div>
        {articles.map((article, index) => {
          const title = isSr ? article.titleSr : article.titleEn;
          const text = isSr ? article.textSr : article.textEn;
          const open = () => openPopup(0, article.images);
          const isEven = index % 2 === 0;
          const bg = isEven ? 'bg-neutral-100' : '';

          return (
            <div
              key={article.id}
              className={`py-10 px-10 lg:px-20 md:px-20 xl:px-40 p-10 items-center pt-28 ${bg}`}
            >
              <div className="grid grid-cols-1 lg:grid-cols-2 justify-around items-center text-gray-700">

                {/* Text left on even, right on odd */}
                {isEven ? (
                  <>
                    <div>
                      <h1 className="xl:text-7xl md:text-5xl text-3xl lg:pb-10 pb-5">{title}</h1>
                      {text && text.split('\n').map((line, i) => (
                        <span key={i} className="text-lg">{line}<br /></span>
                      ))}
                      {text && <><br /><br /></>}
                      <button
                        type="button"
                        className="text-lg hover:text-gray-500"
                        onClick={open}
                      >
                        {t("readMore")} <ion-icon name="arrow-forward-outline"></ion-icon>
                      </button>
                    </div>
                    <div className="flex justify-center lg:justify-end">
                      <CoverImage images={article.images} alt={title} className="mt-4 lg:mt-0" onClick={open} />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="md:flex justify-start">
                      <CoverImage images={article.images} alt={title} className="mt-4 lg:mt-0 hidden lg:block" onClick={open} />
                    </div>
                    <div>
                      <h1 className="xl:text-7xl md:text-5xl text-3xl lg:pb-10 pb-5">{title}</h1>
                      {text && text.split('\n').map((line, i) => (
                        <span key={i} className="text-lg">{line}<br /></span>
                      ))}
                      {text && <><br /><br /></>}
                      <button
                        type="button"
                        className="text-lg hover:text-gray-500"
                        onClick={open}
                      >
                        <ion-icon name="arrow-back-outline"></ion-icon> {t("readMore")}
                      </button>
                      {/* Mobile image */}
                      <div className="flex justify-center">
                        <CoverImage images={article.images} alt={title} className="mt-4 lg:hidden" onClick={open} />
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })}

        {/* More Articles */}
        {moreArticles?.images?.length > 0 && (
          <div className="py-10 px-10 lg:px-20 md:px-20 xl:px-40 p-10 items-center pt-28 bg-neutral-100">
            <div className="flex justify-start pr-10 pb-4 text-gray-700 pt-10">
              <p className="text-sm md:text-xl border-b-[0.5px] border-gray-600">
                {t("moreArticles1")}{" "}
                <button
                  type="button"
                  className="font-semibold hover:text-gray-500"
                  onClick={() => openPopup(0, moreArticles.images)}
                >
                  {t("moreArticles2")}
                </button>
                .
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="lg:px-10 md:px-4 px-4 py-20 text-gray-700">
        <p className="text-center text-3xl pb-14">{t("ytInterviews")}</p>
        <YouTube videoIds={videoIds} />
      </div>

      <div className="bg-neutral-100">
        <BrowseGallery />
      </div>

      {popupOpen && (
        <div
          className="fixed inset-0 flex flex-col items-center justify-center bg-black bg-opacity-80 z-50 select-none"
          onClick={closePopup}
          {...handlers}
        >
          <img
            src={currentImageArray[currentImageIndex]}
            alt=""
            draggable={false}
            className={`object-contain max-h-[82vh] max-w-[92vw] md:max-w-[calc(100vw-12rem)] ${hasNext ? "cursor-pointer" : ""}`}
            onClick={(e) => { e.stopPropagation(); nextImage(); }}
          />
          {pageCount > 1 && (
            <>
              <p className="mt-3 text-white text-lg tracking-wide">
                {currentImageIndex + 1} / {pageCount}
              </p>
              <PopupArrow side="left" disabled={!hasPrev} onClick={prevImage} />
              <PopupArrow side="right" disabled={!hasNext} onClick={nextImage} buttonRef={nextButtonRef} />
            </>
          )}
          <button
            className="absolute top-4 right-4 md:top-6 md:right-8 text-white text-5xl leading-none hover:text-gray-300"
            onClick={closePopup}
            aria-label="Close"
          >
            &times;
          </button>
          <Handlers handleClosePopup={closePopup} prevImage={prevImage} nextImage={nextImage} />
        </div>
      )}
    </Layout>
  );
}

// The article's first page; multi-page articles get a page-count badge so it's
// clear there is more to read.
function CoverImage({ images, alt, className, onClick }) {
  const pages = images.length;
  return (
    <button type="button" className={`relative block w-fit ${className}`} onClick={onClick}>
      <img src={images[0]} alt={alt} className="object-contain xl:h-[600px] md:h-[400px] h-[400px]" />
      {pages > 1 && (
        <span className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-black bg-opacity-75 text-white text-base px-3 py-1 shadow">
          <IoCopyOutline aria-hidden="true" />
          1 / {pages}
        </span>
      )}
    </button>
  );
}

// Large, high-contrast page arrows at the screen edges, so multi-page articles
// clearly invite paging.
function PopupArrow({ side, disabled, onClick, buttonRef }) {
  const left = side === "left";
  return (
    <button
      className={`absolute top-1/2 -translate-y-1/2 ${left ? "left-2 md:left-8" : "right-2 md:right-8"} flex items-center justify-center w-12 h-12 md:w-16 md:h-16 rounded-full bg-white text-gray-800 text-3xl md:text-4xl shadow-lg hover:bg-gray-200 disabled:opacity-25 disabled:cursor-default`}
      ref={buttonRef}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      disabled={disabled}
      aria-label={left ? "Previous page" : "Next page"}
    >
      {left ? <IoChevronBack aria-hidden="true" /> : <IoChevronForward aria-hidden="true" />}
    </button>
  );
}

export default Press;
