import { useState, useRef, useEffect } from 'react';

interface ImageOptimizationOptions {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  loading?: 'lazy' | 'eager';
  placeholder?: string;
  onLoad?: () => void;
  onError?: () => void;
}

interface OptimizedImageState {
  src: string;
  isLoaded: boolean;
  hasError: boolean;
  isInView: boolean;
}

export function useImageOptimization(options: ImageOptimizationOptions) {
  const {
    src,
    alt,
    className = '',
    sizes,
    loading = 'lazy',
    placeholder,
    onLoad,
    onError,
  } = options;

  const [state, setState] = useState<OptimizedImageState>({
    src: loading === 'eager' ? src : placeholder || '',
    isLoaded: loading === 'eager' ? false : true,
    hasError: false,
    isInView: loading === 'eager',
  });

  const imgRef = useRef<HTMLImageElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  // Intersection Observer pour lazy loading
  useEffect(() => {
    if (loading === 'eager' || !imgRef.current) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setState(prev => ({
              ...prev,
              src,
              isInView: true,
            }));
            observerRef.current?.disconnect();
          }
        });
      },
      {
        rootMargin: '50px', // Commencer le chargement 50px avant que l'image soit visible
        threshold: 0.1,
      }
    );

    if (imgRef.current) {
      observerRef.current.observe(imgRef.current);
    }

    return () => {
      observerRef.current?.disconnect();
    };
  }, [src, loading]);

  const handleLoad = () => {
    setState(prev => ({ ...prev, isLoaded: true }));
    onLoad?.();
  };

  const handleError = () => {
    setState(prev => ({ ...prev, hasError: true }));
    onError?.();
  };

  // Générer les attributs srcset pour les images responsives
  const generateSrcSet = (baseSrc: string) => {
    if (!baseSrc.includes('http')) return undefined;

    const widths = [320, 640, 768, 1024, 1280, 1920];
    return widths
      .map(width => `${baseSrc}?w=${width} ${width}w`)
      .join(', ');
  };

  const imgProps = {
    ref: imgRef,
    src: state.src,
    srcSet: state.isInView ? generateSrcSet(src) : undefined,
    sizes: sizes || '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw',
    alt,
    className: `${className} ${state.isLoaded ? 'loaded' : 'loading'} ${state.hasError ? 'error' : ''}`,
    loading,
    onLoad: handleLoad,
    onError: handleError,
    decoding: 'async' as const,
    // Optimisations supplémentaires
    fetchPriority: loading === 'eager' ? ('high' as const) : ('auto' as const),
  };

  return {
    imgProps,
    isLoaded: state.isLoaded,
    hasError: state.hasError,
    isInView: state.isInView,
  };
}

// Hook pour précharger des images critiques
export function useImagePreload(src: string | string[]) {
  useEffect(() => {
    const sources = Array.isArray(src) ? src : [src];

    sources.forEach(source => {
      if (!source) return;

      const img = new Image();
      img.src = source;

      // Précharger différentes tailles pour les images responsives
      if (source.includes('http')) {
        [320, 640, 1024].forEach(width => {
          const responsiveImg = new Image();
          responsiveImg.src = `${source}?w=${width}`;
        });
      }
    });
  }, [src]);
}

// Hook pour optimiser le chargement des composants lourds
export function useLazyComponent<T extends React.ComponentType<any>>(
  importFunc: () => Promise<{ default: T }>
) {
  const [Component, setComponent] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadComponent = async () => {
    if (Component || isLoading) return;

    setIsLoading(true);
    try {
      const module = await importFunc();
      setComponent(() => module.default);
    } catch (error) {
      console.error('Error loading component:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return {
    Component,
    isLoading,
    loadComponent,
  };
}