import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import image1 from '../../../assets/images/image1.png';
import image2 from '../../../assets/images/image2.jpg';
import image3 from '../../../assets/images/image3.jpg';

interface Slide {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  bgColor: string;
}

const promotions: Slide[] = [
  {
    id: 'fallback-1',
    title: 'Donnez du sens à votre quotidien',
    subtitle: 'à travers une alimentation saine, simple et essentielle ',
    image: image1,
    bgColor: 'bg-teal-600',
  },
  {
    id: 'fallback-2',
    title: 'IKIGAÏ Market, bien plus qu’un achat ',
    subtitle: 'une expérience qui nourrit votre corps et votre équilibre',
    image: image2,
    bgColor: 'bg-green-600',
  },
  {
    id: 'fallback-3',
    title: 'Le meilleur du frais',
    subtitle: 'choisi avec intention, livré avec passion.',
    image: image3,
    bgColor: 'bg-orange-500',
  },
];

export default function PromotionCarousel() {
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    if (promotions.length <= 1) return;

    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % promotions.length);
    }, 5000);

    return () => clearInterval(timer);
  }, []);

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % promotions.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + promotions.length) % promotions.length);
  };

  return (
    <section className="relative w-full h-48 sm:h-64 md:h-80 lg:h-96 rounded-xl sm:rounded-2xl overflow-hidden shadow-lg mb-4 sm:mb-6">
      {promotions.map((promo, index) => (
        <div
          key={promo.id}
          className={`absolute inset-0 transition-opacity duration-500 ${
            index === currentSlide ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className={`absolute inset-0 ${promo.bgColor}`}>
            <div className="absolute inset-0 bg-black/20" />
          </div>

          <div className="relative w-full h-full">
            <img
              src={promo.image}
              alt={promo.title}
              loading="lazy"
              className="w-full h-full object-cover object-top opacity-40"
            />
          </div>

          <div className="absolute inset-0 flex items-center justify-center text-center px-4 sm:px-6">
            <div>
              <h2 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-2 sm:mb-4 drop-shadow-lg">
                {promo.title}
              </h2>
              <p className="text-sm sm:text-lg md:text-xl lg:text-2xl text-white/95 drop-shadow-md">
                {promo.subtitle}
              </p>
            </div>
          </div>
        </div>
      ))}

      <button
        onClick={prevSlide}
        className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 bg-white/80 hover:bg-white rounded-full flex items-center justify-center transition-colors cursor-pointer z-10"
      >
        <ChevronLeft className="text-gray-800 text-lg sm:text-2xl" />
      </button>

      <button
        onClick={nextSlide}
        className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 bg-white/80 hover:bg-white rounded-full flex items-center justify-center transition-colors cursor-pointer z-10"
      >
        <ChevronRight className="text-gray-800 text-lg sm:text-2xl" />
      </button>

      <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 sm:gap-2 z-10">
        {promotions.map((_, index) => (
          <button
            key={index}
            onClick={() => goToSlide(index)}
            className={`w-2 h-2 sm:w-3 sm:h-3 rounded-full transition-all cursor-pointer ${
              index === currentSlide ? 'bg-white w-6 sm:w-8' : 'bg-white/50'
            }`}
          />
        ))}
      </div>
    </section>
  );
}
