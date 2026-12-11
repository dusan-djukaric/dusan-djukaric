import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import i18next, { isSerbian } from "../../services/i18next";
import apiClient from "../../services/apiClient";
import { resolveBiography } from "../../utils/biography";

function AboutArtist() {
  const { t, i18n } = useTranslation();
  const [bio, setBio] = useState(null); // null until the fetch settles

  useEffect(() => {
    const storedLanguage = localStorage.getItem("selectedLanguage");
    if (storedLanguage) {
      i18next.changeLanguage(storedLanguage);
    }
  }, []);

  useEffect(() => {
    apiClient
      .getBiography()
      .then((data) => setBio(resolveBiography(data || {})))
      .catch((err) => {
        console.error("Failed to load biography:", err);
        setBio(resolveBiography());
      });
  }, []);

  const text = bio && (isSerbian(i18n.language) ? bio.sr : bio.en);

  return (
    <>
      <div>
        <h1 className="flex justify-center text-3xl pt-8 pb-4 text-gray-700 w-1/2 mx-auto text-center">
          {t("aboutArtist")}
        </h1>
        <hr className="w-[80px] mx-auto mt-2 border-gray-700" />

        {/* Wait for the stored biography so the original text/photos don't flash first */}
        {bio === null ? (
          <div className="min-h-[60vh]" aria-busy="true" />
        ) : (
          <div className="sm: mx-10 text-gray-700 leading-7">
            <div className="flex flex-wrap items-center justify-around my-20">
              <img
                src={bio.image1}
                alt="Dusan Djukaric"
                className="lg:mb-0 md:mb-8 sm:mb-8 lg:hidden lg:w-1/3 md:w-3/4 w-full shadow-2xl object-cover"
              />

              <div className="lg:w-1/2 text-justify">
                <h1 className="text-3xl text-gray-700 text-left">
                  {text.title} <br /> {text.subtitle}
                </h1>
                <hr className="w-[80px] mt-2 border-gray-700" /> <br />
                <p className="whitespace-pre-line">{text.section1}</p>
              </div>

              <img
                src={bio.image1}
                alt="Dusan Djukaric"
                className="hidden lg:block lg:w-1/3 md:w-3/4 w-full shadow-2xl object-cover"
              />
            </div>

            {/* Second paragraph */}
            <div className="flex flex-wrap items-center justify-around pb-20 pt-10">
              <img
                src={bio.image2}
                alt="Dusan Djukaric"
                className="lg:mb-0 md:mb-8 sm:mb-8 lg:w-1/3 md:w-3/4 sm:w-full shadow-2xl"
              />
              <div className="w-full lg:w-1/2 text-justify">
                <p className="whitespace-pre-line">{text.section2}</p>

                <br />
                <a href="/contact">
                  <div className="flex justify-end">
                    <button className="bg-gray-900 text-white px-5 py-2 hover:text-gray-900 hover:bg-white border border-gray-900">
                      {t("contactBtn")}
                    </button>
                  </div>
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export default AboutArtist;
