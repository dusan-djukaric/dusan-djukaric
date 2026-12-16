import React, { useRef, useEffect, useState } from "react";
import Slider from "react-slick";
import styled from "styled-components";
import SliderBar from "./SliderBar";
import ImageSliderOne from "../assets/sliderArt1.jpeg";
import ImageSliderTwo from "../assets/sliderArt2.jpeg";
import ImageSliderThree from "../assets/sliderArt3.jpeg";
import ImageSliderFour from "../assets/sliderArt4.jpeg";
import ImageSliderFive from "../assets/sliderArt5.jpeg";
import ImageSliderSix from "../assets/sliderArt6.jpeg";
import ImageSliderSeven from "../assets/sliderArt7.jpeg";
import ImageSliderEight from "../assets/sliderArt8.jpeg";
import ImageSliderNine from "../assets/sliderArt9.jpeg";
import ImageSliderTen from "../assets/sliderArt10.jpeg";
import { useTranslation } from "react-i18next";
import apiClient from "../../services/apiClient";
import { isSerbian } from "../../services/i18next";
import { SLIDES_TO_SHOW } from "./sliderConfig";

// Shown until the admin picks paintings in the "Home Slider" tab
const DEFAULT_SLIDES = [
  { url: ImageSliderOne },
  { url: ImageSliderThree },
  { url: ImageSliderTwo },
  { url: ImageSliderFive },
  { url: ImageSliderFour },
  { url: ImageSliderSix },
  { url: ImageSliderEight },
  { url: ImageSliderSeven },
  { url: ImageSliderTen },
  { url: ImageSliderNine },
];

var settings = {
  autoplay: true,
  autoplaySpeed: 1500,
  className: "center",
  centerMode: true,
  dots: false,
  infinite: true,
  speed: 500,
  slidesToShow: SLIDES_TO_SHOW,
  slidesToScroll: 1,
  initialSlide: 0,
  arrows: false,
  responsive: [
    {
      breakpoint: 990,
      settings: {
        slidesToShow: 3,
        slidesToScroll: 1,
        infinite: true,
        dots: false,
        centerMode: false,
      },
    },
    {
      breakpoint: 600,
      settings: {
        slidesToShow: 2,
        slidesToScroll: 2,
        initialSlide: 2,
        centerMode: false,
      },
    },
    {
      breakpoint: 480,
      settings: {
        slidesToShow: 1,
        slidesToScroll: 1,
        centerMode: false,
      },
    },
  ],
};

function SliderComp({ title }) {
  const { i18n } = useTranslation();
  const sliderRef = useRef();
  const [slides, setSlides] = useState(null); // chosen paintings or DEFAULT_SLIDES; null while loading
  const isSr = isSerbian(i18n.language);

  useEffect(() => {
    let active = true;
    apiClient
      .getHomeSlider()
      .then(({ customized, paintings }) => {
        if (active) setSlides(customized && paintings.length ? paintings : DEFAULT_SLIDES);
      })
      .catch((err) => {
        console.error("Failed to load slider paintings:", err);
        if (active) setSlides(DEFAULT_SLIDES);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    sliderRef.current?.slickPlay(); // Pokretanje automatskog pomeranja pri učitavanju komponente
  }, [slides]);

  return (
    <Container>
      <h1 className="flex justify-center text-[20px] md:text-2xl lg:text-2xl text-gray-700 mb-10 border-b border-gray-700 pb-6 w-[280px] md:w-[400px] lg:w-[400px] mx-auto text-center">
        {title}
      </h1>
      {/* Reserve the slider's height so the page doesn't jump while loading */}
      {slides === null ? (
        <div className="h-80" aria-busy="true" />
      ) : (
        <a href="/gallery">
          <Slider ref={sliderRef} {...settings}>
            {slides.map((item, i) => (
              <SliderBar key={i} img={item.url} alt={(isSr && item.titlesrb) || item.title} />
            ))}
          </Slider>
        </a>
      )}
    </Container>
  );
}

export default SliderComp;

const Container = styled.div`
  position: relative;
`;
