import React, { useEffect, useRef } from "react";
import Image from "../assets/homeimage.jpeg";
import Sliders from "../slider/Sliders";
import styled from "styled-components";
import Layout from "../layout/Layout";
import { useTranslation } from "react-i18next";
import i18next, { isSerbian } from "../../services/i18next";
import apiClient from "../../services/apiClient";
import { resolveHomeText } from "../../utils/homeText";
import { HOME_HERO_CACHE, HOME_TEXT_CACHE, useHomeSetting } from "../../utils/homeSettings";
import { FaAngleDown } from "react-icons/fa";

const SliderBar = styled.div``;

const loadHero = () => apiClient.getHomeHero().then(({ painting }) => painting);
const loadText = () => apiClient.getHomeText().then(({ text }) => text);

function HomeImage() {
  const { i18n } = useTranslation();
  const sliderRef = useRef(null);
  // Painting for the main image: null → bundled image
  const hero = useHomeSetting(HOME_HERO_CACHE, loadHero, null);
  // Saved text: null → original translations, also shown if the server takes over 1.5s
  const storedText = useHomeSetting(HOME_TEXT_CACHE, loadText, null, 1500);
  const lang = isSerbian(i18n.language) ? "sr" : "en";
  // Until the saved text is known, lay out the original text invisibly so nothing jumps
  const text = resolveHomeText(storedText, lang);
  const textLoading = storedText === undefined;

  useEffect(() => {
    const storedLanguage = localStorage.getItem("selectedLanguage");
    if (storedLanguage) {
      i18next.changeLanguage(storedLanguage);
    }
  }, []);

  const heroAlt = (lang === "sr" && hero?.titlesrb) || hero?.title || "Home";

  const handleScroll = () => {
    sliderRef.current.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <Layout>
      <div className="relative h-screen w-full">
        {/* Rendered once known (or cached), so the default image doesn't flash before the chosen one */}
        {hero !== undefined && (
          <img
            src={hero?.url || Image}
            alt={heroAlt}
            fetchpriority="high"
            className="w-full h-screen object-cover object-leftgit "
          />
        )}
        <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-75 object-cover position-right">
          <div
            className={`p-4 mb-64 md:p-12 lg:p-24 lg:mb-0 md:mb-24 sm:mb-48 text-gray-600 ${
              textLoading ? "invisible" : ""
            }`}
          >
            <h1 className="text-sm md:text-5xl lg:text-4xl font-bold relative">
              <p className="text-[17px] sm:text-lg md:text-base lg:text-2xl leading-snug">
                {text.welcome}
                <br />
                <span className="text-[25px] sm:text-2xl lg:text-4xl leading-snug">
                  {text.welcome_name}
                </span>
              </p>
            </h1>

            <h2 className="text-[17px] sm:text-sm md:text-xl lg:text-2xl font-light mt-4 md:mt-5">
              {text.about1}
              <br className="hidden md:block" /> {text.about2}
            </h2>
          </div>
        </div>
        <div
          className="flex justify-center items-center absolute bottom-14 lg:bottom-5 inset-x-0 cursor-pointer animate-bounce"
          onClick={handleScroll}
        >
          <FaAngleDown className="text-2xl text-gray-600" />
        </div>
      </div>

      <div ref={sliderRef} className="pt-4">
        <SliderBar>
          {/* Non-breaking space holds the title's height until the saved text is known */}
          <Sliders title={textLoading ? "\u00a0" : text.slider} />
        </SliderBar>
      </div>
    </Layout>
  );
}

export default HomeImage;
