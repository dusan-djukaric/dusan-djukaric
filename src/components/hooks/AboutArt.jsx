import React from "react";
import { useTranslation } from "react-i18next";
import { useBiographyText } from "../../utils/biography";

function AboutArt() {
  const { t } = useTranslation();
  const [bio, text] = useBiographyText("watercolor");

  return (
    <div className="bg-gray-100">
      <div>
        <h1 className="flex justify-center text-3xl pt-8 pb-4 text-gray-700 w-1/2 mx-auto text-center">
          {t("aboutWatercolor")}
        </h1>
        <hr className="w-[110px] mx-auto mt-2 border-gray-700" />
      </div>

      {/* Wait for the stored content so the original text/photos don't flash first */}
      {bio === null ? (
        <div className="min-h-[60vh]" aria-busy="true" />
      ) : (
        <>
          {/* First section */}
          <div className="flex flex-wrap items-center justify-around sm:mx-10 text-gray-700 leading-7 tracking-wider pt-20">
            <img
              src={bio.image1}
              alt="About Art"
              className="lg:mb-0 md:mb-8 sm:mb-8 lg:hidden lg:w-1/3 md:w-3/4 w-full shadow-2xl object-cover"
            />
            <div className="w-full lg:w-2/5 text-justify">
              <h1 className="text-3xl text-gray-700 text-left">
                {text.title} <br /> {text.subtitle}
              </h1>
              <hr className="w-[80px] mt-2 border-gray-700" /> <br />
              <p className="whitespace-pre-line">
                {text.section1}
                <br />
                <br />
                {t("artistDDj")}
              </p>
            </div>
            <img
              src={bio.image1}
              alt="About Art"
              className="hidden lg:block lg:w-1/3 md:w-3/4 w-full shadow-2xl object-cover"
            />
          </div>

          {/* Second section */}
          <div className="sm:mx-10 text-gray-700 leading-7 tracking-wider pb-20">
            <div className="flex flex-wrap items-center justify-around my-20">
              <img
                src={bio.image2}
                alt="About Art"
                className="lg:mb-0 md:mb-8 sm:mb-8 lg:w-1/3 md:w-3/4 w-full shadow-2xl"
              />
              <p className="w-full lg:w-2/5 text-justify whitespace-pre-line">
                {text.section2}
                <br />
                <br />
                {t("artistDDj")}
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default AboutArt;
