import { useState, useEffect, useRef, Suspense } from 'react';
import TopBar from './components/TopBar';
import HotSaleBanner from './components/HotSaleBanner';
import Header from './components/Header';
import Hero from './components/Hero';
import SpecialistAreas from './components/SpecialistAreas';
import WhyChooseUs from './components/WhyChooseUs';
import Services from './components/Services';
import Treatments from './components/Treatments';
import TreatmentPricingShowcase from './components/TreatmentPricingShowcase';
import Process from './components/Process';
import FacilityInteriors from './components/FacilityInteriors';
import BeforeAfterGallery from './components/BeforeAfterGallery';
import Testimonials from './components/Testimonials';
import SpecialOffers from './components/SpecialOffers';
import TeamLeadership from './components/TeamLeadership';
import TrustBrands from './components/TrustBrands';
import Accreditations from './components/Accreditations';
import LatestNews from './components/LatestNews';
import AwardsShowcase from './components/AwardsShowcase';
import DoctorAppointment from './components/DoctorAppointment';
import LocationsAndConsultation from './components/LocationsAndConsultation';
import StayInformed from './components/StayInformed';
import SocialVideoShowcase from './components/SocialVideoShowcase';
import FloatingMenu from './components/FloatingMenu';
import Script from './components/Script';
import Footer from './components/Footer';
import ClinicalSEOHead from './components/ClinicalSEOHead';
import { UniversalCartDrawer } from './components/shop/ShopCartDrawer';
import { TreatmentCartDrawer } from './components/pricing/TreatmentCartDrawer';
import { Article, HeaderConfig, HeroConfig, SpecialistAreasConfig, TreatmentsConfig } from './types';
import { ShopProduct } from './types/shop';
import { getHeaderConfig, getHeroConfig, getSpecialistAreasConfig, getTreatmentsConfig, getTreatmentDetailsConfig } from './lib/adminStore';
import PageLoadingFallback from './components/common/PageLoadingFallback';
import ErrorBoundary from './ErrorBoundary';
import { lazyWithRetry } from './utils/lazyWithRetry';

// Task 2: Resilient Lazy Imports for Heavy Secondary Route Views
const ServicePageView = lazyWithRetry(() => import('./components/ServicePageView'), 'ServicePageView');
const ExploreTreatmentsView = lazyWithRetry(() => import('./components/ExploreTreatmentsView'), 'ExploreTreatmentsView');
const NewsArticleView = lazyWithRetry(() => import('./components/NewsArticleView'), 'NewsArticleView');
const ProfilePage = lazyWithRetry(() => import('./components/ProfilePage'), 'ProfilePage');
const AdminDashboard = lazyWithRetry(() => import('./components/AdminDashboard'), 'AdminDashboard');
const AboutAgeReversal = lazyWithRetry(() => import('./components/AboutAgeReversal'), 'AboutAgeReversal');
const ShopPageView = lazyWithRetry(() => import('./components/shop/ShopPageView'), 'ShopPageView');
const PricingPageView = lazyWithRetry(() => import('./components/pricing/PricingPageView'), 'PricingPageView');
const TransformationsPageView = lazyWithRetry(() => import('./components/transformations/TransformationsPageView'), 'TransformationsPageView');
const ReviewsPageView = lazyWithRetry(() => import('./components/reviews/ReviewsPageView'), 'ReviewsPageView');

type MainRouteView =
  | 'home'
  | 'admin'
  | 'about'
  | 'treatments'
  | 'pricing'
  | 'transformations'
  | 'reviews'
  | 'shop'
  | 'news'
  | 'contact';

function normalizePathname(rawPath: string): string {
  const cleaned = (rawPath || '/').toLowerCase().replace(/\/+$/, '');
  return cleaned || '/';
}

function resolveRouteFromLocation(): MainRouteView {
  if (typeof window === 'undefined') return 'home';
  const pathname = normalizePathname(window.location.pathname);
  const hash = (window.location.hash || '').toLowerCase();

  if (hash === '#admin' || pathname === '/admin' || pathname.startsWith('/admin/')) {
    return 'admin';
  }
  if (pathname === '/about') return 'about';
  if (pathname === '/treatments') return 'treatments';
  if (pathname === '/pricing') return 'pricing';
  if (pathname === '/transformations') return 'transformations';
  if (pathname === '/reviews' || hash === '#reviews') return 'reviews';
  if (pathname === '/shop') return 'shop';
  if (pathname === '/news' || hash === '#news' || hash === '#latest-news') return 'news';
  if (pathname === '/contact' || hash === '#contact' || hash === '#preferred-consultation') return 'contact';
  return 'home';
}

function getPathForRoute(route: MainRouteView): string {
  switch (route) {
    case 'admin':
      return '/admin';
    case 'about':
      return '/about';
    case 'treatments':
      return '/treatments';
    case 'pricing':
      return '/pricing';
    case 'transformations':
      return '/transformations';
    case 'reviews':
      return '/reviews';
    case 'shop':
      return '/shop';
    case 'news':
      return '/news';
    case 'contact':
      return '/contact';
    default:
      return '/';
  }
}

export default function App() {
  const initialRoute = resolveRouteFromLocation();

  const [isAdminOpen, setIsAdminOpen] = useState(initialRoute === 'admin');
  const [activeSection, setActiveSection] = useState(
    initialRoute === 'news'
      ? 'latest-news'
      : initialRoute === 'contact'
      ? 'preferred-consultation'
      : 'home'
  );
  const [preferredService, setPreferredService] = useState<string>('');
  const [selectedTreatment, setSelectedTreatment] = useState<string | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [selectedConsultant, setSelectedConsultant] = useState<string | null>(null);
  const [isExploreOpen, setIsExploreOpen] = useState(initialRoute === 'treatments');
  const [isAboutOpen, setIsAboutOpen] = useState(initialRoute === 'about');
  const [isPricingOpen, setIsPricingOpen] = useState(initialRoute === 'pricing');
  const [pricingCategoryFilter, setPricingCategoryFilter] = useState<string | undefined>(undefined);
  const [isTransformationsOpen, setIsTransformationsOpen] = useState(initialRoute === 'transformations');
  const [isReviewsOpen, setIsReviewsOpen] = useState(initialRoute === 'reviews');
  const [isShopOpen, setIsShopOpen] = useState(initialRoute === 'shop');
  const [shopRangeFilter, setShopRangeFilter] = useState<string | undefined>(undefined);
  const [selectedShopProduct, setSelectedShopProduct] = useState<ShopProduct | null>(null);
  const [returnArticle, setReturnArticle] = useState<Article | null>(null);
  const [returnToTransformations, setReturnToTransformations] = useState(false);
  const [scrollTrigger, setScrollTrigger] = useState(0);

  const isRestoringFromHistoryRef = useRef(false);
  const hasMountedRouteSyncRef = useRef(false);

  // Dynamic homepage configs
  const [headerConfig, setHeaderConfig] = useState<HeaderConfig>(() => getHeaderConfig());
  const [heroConfig, setHeroConfig] = useState<HeroConfig>(() => getHeroConfig());
  const [specialistAreasConfig, setSpecialistAreasConfig] = useState<SpecialistAreasConfig>(() => getSpecialistAreasConfig());
  const [treatmentsConfig, setTreatmentsConfig] = useState<TreatmentsConfig>(() => getTreatmentsConfig());

  // Sync view state when browser navigates via Back/Forward or legacy hash links
  useEffect(() => {
    const syncFromLocation = () => {
      const route = resolveRouteFromLocation();
      isRestoringFromHistoryRef.current = true;

      setIsAdminOpen(route === 'admin');
      setIsAboutOpen(route === 'about');
      setIsExploreOpen(route === 'treatments');
      setIsPricingOpen(route === 'pricing');
      setIsTransformationsOpen(route === 'transformations');
      setIsReviewsOpen(route === 'reviews');
      setIsShopOpen(route === 'shop');

      setSelectedTreatment(null);
      setSelectedArticle(null);
      setSelectedConsultant(null);
      setSelectedShopProduct(null);
      setReturnArticle(null);
      setReturnToTransformations(false);

      if (route === 'news') {
        setActiveSection('latest-news');
        setScrollTrigger((prev) => prev + 1);
      } else if (route === 'contact') {
        setActiveSection('preferred-consultation');
        setScrollTrigger((prev) => prev + 1);
      } else if (route === 'home') {
        setActiveSection('home');
      }

      if (route !== 'home' && route !== 'news' && route !== 'contact') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };

    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('hashchange', syncFromLocation);
    return () => {
      window.removeEventListener('popstate', syncFromLocation);
      window.removeEventListener('hashchange', syncFromLocation);
    };
  }, []);

  // Push clean crawlable URL paths when active main view changes
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Preserve URL while viewing detail overlays (handled in a later task)
    if (!isAdminOpen && (selectedTreatment || selectedArticle || selectedConsultant)) {
      isRestoringFromHistoryRef.current = false;
      hasMountedRouteSyncRef.current = true;
      return;
    }

    const currentRoute: MainRouteView = isAdminOpen
      ? 'admin'
      : isAboutOpen
      ? 'about'
      : isExploreOpen
      ? 'treatments'
      : isPricingOpen
      ? 'pricing'
      : isTransformationsOpen
      ? 'transformations'
      : isReviewsOpen
      ? 'reviews'
      : isShopOpen
      ? 'shop'
      : activeSection === 'latest-news' || activeSection === 'news'
      ? 'news'
      : activeSection === 'preferred-consultation' || activeSection === 'contact'
      ? 'contact'
      : 'home';

    const targetPath = getPathForRoute(currentRoute);

    if (isRestoringFromHistoryRef.current) {
      isRestoringFromHistoryRef.current = false;
      hasMountedRouteSyncRef.current = true;
      return;
    }

    const currentPath = normalizePathname(window.location.pathname);
    const hasLegacyHash =
      window.location.hash === '#admin' ||
      window.location.hash === '#reviews' ||
      window.location.hash === '#news' ||
      window.location.hash === '#latest-news' ||
      window.location.hash === '#contact' ||
      window.location.hash === '#preferred-consultation';

    if (currentPath !== targetPath || hasLegacyHash) {
      if (!hasMountedRouteSyncRef.current) {
        window.history.replaceState(null, '', targetPath);
      } else {
        window.history.pushState(null, '', targetPath);
      }
    }

    hasMountedRouteSyncRef.current = true;
  }, [
    isAdminOpen,
    isAboutOpen,
    isExploreOpen,
    isPricingOpen,
    isTransformationsOpen,
    isReviewsOpen,
    isShopOpen,
    activeSection,
    selectedTreatment,
    selectedArticle,
    selectedConsultant,
  ]);

  useEffect(() => {
    const syncConfigs = () => {
      setHeaderConfig(getHeaderConfig());
      setHeroConfig(getHeroConfig());
      setSpecialistAreasConfig(getSpecialistAreasConfig());
      setTreatmentsConfig(getTreatmentsConfig());
    };
    if (!isAdminOpen) {
      syncConfigs();
    }
    window.addEventListener('master_services_updated', syncConfigs);
    window.addEventListener('treatment_pricing_updated', syncConfigs);
    window.addEventListener('treatment_taxonomy_updated', syncConfigs);
    window.addEventListener('storage', syncConfigs);
    return () => {
      window.removeEventListener('master_services_updated', syncConfigs);
      window.removeEventListener('treatment_pricing_updated', syncConfigs);
      window.removeEventListener('treatment_taxonomy_updated', syncConfigs);
      window.removeEventListener('storage', syncConfigs);
    };
  }, [isAdminOpen]);

  const handleToggleAdmin = (open: boolean) => {
    setIsAdminOpen(open);
    if (open) {
      window.history.pushState(null, '', '/admin');
    } else {
      window.history.pushState(null, '', '/');
      // Return to main clinic site cleanly
      setActiveSection('home');
    }
  };

  const handleScrollToBooking = (serviceName?: string) => {
    setIsExploreOpen(false);
    setIsPricingOpen(false);
    setIsTransformationsOpen(false);
    setIsReviewsOpen(false);
    setIsAboutOpen(false);
    setIsShopOpen(false);
    setSelectedShopProduct(null);
    setReturnArticle(null);
    setReturnToTransformations(false);
    setSelectedArticle(null);
    setSelectedConsultant(null);
    setSelectedTreatment(null);
    if (serviceName) {
      setPreferredService(serviceName);
    }
    setActiveSection('preferred-consultation');
    setScrollTrigger(prev => prev + 1);
    const element = document.getElementById('preferred-consultation') || document.getElementById('contact');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleClaimOffer = (offerTitle: string) => {
    // Translate offer to a general booking topic
    const mappedService = offerTitle.includes('Beauty') 
      ? 'Anti-Aging' 
      : 'General Rejuvenation Consultation';
    handleScrollToBooking(mappedService);
  };

  const handleViewOffers = () => {
    setIsExploreOpen(false);
    setIsPricingOpen(false);
    setIsTransformationsOpen(false);
    setIsReviewsOpen(false);
    setSelectedArticle(null);
    setSelectedConsultant(null);
    setSelectedTreatment(null);
    setActiveSection('offers');
    setScrollTrigger(prev => prev + 1);
    setTimeout(() => {
      const el = document.getElementById('offers');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  const handleActiveSectionChange = (section: string) => {
    setActiveSection(section);
    setSelectedTreatment(null);
    setSelectedArticle(null);
    setSelectedConsultant(null);
    setSelectedShopProduct(null);
    setReturnArticle(null);
    setReturnToTransformations(false);
    setIsExploreOpen(false);
    setIsAboutOpen(false);
    setIsPricingOpen(false);
    setIsTransformationsOpen(false);
    setIsReviewsOpen(false);
    setIsShopOpen(false);
    setShopRangeFilter(undefined);
    setPricingCategoryFilter(undefined);
    setScrollTrigger(prev => prev + 1);
  };

  const handleOpenReviews = () => {
    setSelectedConsultant(null);
    setIsExploreOpen(false);
    setSelectedArticle(null);
    setSelectedTreatment(null);
    setIsAboutOpen(false);
    setIsShopOpen(false);
    setIsPricingOpen(false);
    setIsTransformationsOpen(false);
    setReturnArticle(null);
    setSelectedShopProduct(null);
    setIsReviewsOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenProduct = (product: ShopProduct, fromTransformations = false) => {
    if (fromTransformations) {
      setReturnToTransformations(true);
      setIsTransformationsOpen(false);
    }
    setReturnArticle(selectedArticle);
    setSelectedArticle(null);
    setSelectedConsultant(null);
    setSelectedTreatment(null);
    setIsAboutOpen(false);
    setIsExploreOpen(false);
    setIsPricingOpen(false);
    setShopRangeFilter(undefined);
    setSelectedShopProduct(product);
    setIsShopOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackFromProduct = () => {
    if (returnToTransformations) {
      setIsShopOpen(false);
      setSelectedShopProduct(null);
      setReturnToTransformations(false);
      setIsTransformationsOpen(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (returnArticle) {
      const articleToRestore = returnArticle;
      setIsShopOpen(false);
      setSelectedShopProduct(null);
      setReturnArticle(null);
      setSelectedArticle(articleToRestore);
      setTimeout(() => {
        const el = document.getElementById('article-recommended-products');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    } else {
      setSelectedShopProduct(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Robust scroll behavior when clicking navigation sections on the homepage
  useEffect(() => {
    const isSubPageOpen =
      isAdminOpen ||
      isAboutOpen ||
      isExploreOpen ||
      isPricingOpen ||
      isTransformationsOpen ||
      isReviewsOpen ||
      isShopOpen ||
      Boolean(selectedTreatment) ||
      Boolean(selectedArticle) ||
      Boolean(selectedConsultant);

    if (activeSection && !isSubPageOpen) {
      const scrollTimer = setTimeout(() => {
        const element = activeSection === 'home'
          ? document.getElementById('home') || document.body
          : document.getElementById(activeSection);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 150);
      return () => clearTimeout(scrollTimer);
    }
  }, [activeSection, scrollTrigger, isAdminOpen, selectedTreatment, selectedArticle, selectedConsultant, isExploreOpen, isShopOpen, isPricingOpen, isAboutOpen, isTransformationsOpen, isReviewsOpen]);


  // Dynamic SEO metadata based on current active view
  let seoTitle: string | undefined;
  let seoDescription: string | undefined;
  let seoImage: string | undefined;
  let seoPath = '/';

  if (selectedConsultant) {
    seoTitle = `${selectedConsultant} | Medical Consultant`;
    seoDescription = `Consultant profile, clinical qualifications, and medical specialties for ${selectedConsultant} at Age Reversal Clinics.`;
    seoPath = `/specialists/${selectedConsultant.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
  } else if (isTransformationsOpen) {
    seoTitle = 'Before & After Transformations | Clinical Case Results';
    seoDescription = 'Explore verified patient before and after results, clinical protocols, and recommended skincare regimens at Age Reversal Clinics.';
    seoPath = '/transformations';
  } else if (isReviewsOpen) {
    seoTitle = 'Patient Reviews & 5-Star Stories | Europe\'s Top Rated Clinic';
    seoDescription = 'Explore verified patient reviews, 5-star ratings, and transformation feedback for Age Reversal Clinics London Harley Street.';
    seoPath = '/reviews';
  } else if (isExploreOpen) {
    seoTitle = 'All Treatments & Clinical Categories';
    seoDescription = 'Browse all aesthetic injectables, regenerative medicine, dermatology, and body contouring treatments at our London Harley Street clinic.';
    seoPath = '/treatments';
  } else if (selectedArticle) {
    seoTitle = selectedArticle.seoTitle || `${selectedArticle.title} | Clinical Journal`;
    seoDescription = selectedArticle.metaDescription || selectedArticle.description || selectedArticle.title;
    seoImage = selectedArticle.image;
    seoPath = `/news/${selectedArticle.slug || selectedArticle.id}`;
  } else if (selectedTreatment) {
    const config = getTreatmentDetailsConfig();
    const cleaned = selectedTreatment.replace(/\s*\([£$€]\s*\d[^)]*\)\s*$/, '').trim();
    const lower = cleaned.toLowerCase();
    const slug = lower.replace(/@/g, '2').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const activeTreatment = config
      ? config[lower] ||
        config[slug] ||
        Object.values(config).find(
          (t: any) =>
            String(t?.title || '').toLowerCase() === lower ||
            String(t?.id || '').toLowerCase() === lower ||
            String(t?.id || '').toLowerCase() === slug
        )
      : null;
    seoTitle = activeTreatment?.seoMetaTitle || `${activeTreatment?.title || cleaned} | Treatment Details & Packages`;
    seoDescription = activeTreatment?.seoMetaDescription || activeTreatment?.description || `Discover clinical protocols, procedure times, downtime, expected benefits, and pricing packages for ${cleaned} at Age Reversal Clinics.`;
    seoPath = `/treatments/${slug}`;
    if (activeTreatment?.heroMedia?.url || activeTreatment?.imageUrl) {
      seoImage = activeTreatment.heroMedia?.url || activeTreatment.imageUrl;
    }
  } else if (isAboutOpen) {
    seoTitle = 'About Our Clinic | Medical Heritage & Philosophy';
    seoDescription = 'Learn about Age Reversal Clinics, our GMC-registered doctors, London Harley Street heritage, and clinical philosophy.';
    seoPath = '/about';
  } else if (isPricingOpen) {
    seoTitle = 'Pricing & Treatment Packages | Transparent Clinical Rates';
    seoDescription = 'Explore transparent single-session and multi-session package rates with savings badges at Age Reversal Clinics.';
    seoPath = '/pricing';
  } else if (isShopOpen) {
    if (selectedShopProduct) {
      seoTitle = `${selectedShopProduct.name} | Medical Skincare`;
      seoDescription = selectedShopProduct.description;
      seoImage = selectedShopProduct.image;
      seoPath = `/shop/${selectedShopProduct.id}`;
    } else {
      seoTitle = 'Medical Skincare Shop | Doctor-Formulated Formulations';
      seoDescription = 'Browse physician-curated medical-grade active skincare, barrier recovery creams, and post-procedure soothing serums.';
      seoPath = '/shop';
    }
  } else if (activeSection === 'latest-news' || activeSection === 'news') {
    seoTitle = 'Clinical Journal & Latest News';
    seoDescription = 'Read the latest medical aesthetics research, treatment guides, and clinic updates from Age Reversal Clinics London.';
    seoPath = '/news';
  } else if (activeSection === 'preferred-consultation' || activeSection === 'contact') {
    seoTitle = 'Book a Consultation & Clinic Locations';
    seoDescription = 'Schedule a private aesthetic dermatology consultation at Age Reversal Clinics London. View addresses, opening hours, and direct contact options.';
    seoPath = '/contact';
  }

  // Resolve matching treatment data if viewing a treatment
  let activeTreatmentData: any = null;
  if (selectedTreatment) {
    const config = getTreatmentDetailsConfig();
    if (config) {
      const cleaned = selectedTreatment.replace(/\s*\([£$€]\s*\d[^)]*\)\s*$/, '').trim();
      const lower = cleaned.toLowerCase();
      const slug = lower.replace(/@/g, '2').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      activeTreatmentData =
        config[lower] ||
        config[slug] ||
        Object.values(config).find(
          (t: any) =>
            String(t?.title || '').toLowerCase() === lower ||
            String(t?.id || '').toLowerCase() === lower ||
            String(t?.id || '').toLowerCase() === slug
        );
    }
  }

  const activeViewKey = isAdminOpen
    ? 'admin'
    : selectedConsultant
    ? `consultant:${selectedConsultant}`
    : isReviewsOpen
    ? 'reviews'
    : isTransformationsOpen
    ? 'transformations'
    : isExploreOpen
    ? 'explore'
    : selectedArticle
    ? `article:${selectedArticle.id}`
    : selectedTreatment
    ? `treatment:${selectedTreatment}`
    : isAboutOpen
    ? 'about'
    : isPricingOpen
    ? `pricing:${pricingCategoryFilter || 'all'}`
    : isShopOpen
    ? `shop:${selectedShopProduct?.id || shopRangeFilter || 'all'}`
    : `home:${activeSection}`;

  if (isAdminOpen) {
    return (
      <ErrorBoundary resetKey="admin-portal" onReset={() => handleToggleAdmin(false)}>
        <Suspense fallback={<PageLoadingFallback message="Opening Clinical Management Studio..." subMessage="Loading content editors, treatment media assets, and clinic settings" />}>
          <AdminDashboard onBackToClinic={() => handleToggleAdmin(false)} />
        </Suspense>
      </ErrorBoundary>
    );
  }

  return (
    <div className="bg-silver-100 text-silver-800 antialiased min-h-screen flex flex-col relative selection:bg-rose-gold selection:text-silver-900">
      {/* Dynamic Schema.org JSON-LD & OpenGraph Meta Injector */}
      <ClinicalSEOHead
        customTitle={seoTitle}
        customDescription={seoDescription}
        customImage={seoImage}
        canonicalPath={seoPath}
        customKeywords={selectedArticle?.focusKeywords || activeTreatmentData?.seoKeywords}
        articleData={selectedArticle}
        treatmentData={activeTreatmentData}
      />
      
      {/* 1. Top Informational Banner Ribbon */}
      <TopBar onBookClick={() => handleScrollToBooking()} />

      {/* Promotional Countdown Hot Sale Banner (Below Info Bar, Above Header) */}
      <HotSaleBanner onOffersClick={handleViewOffers} />

      {/* 2. Sticky Brand Header & Primary Nav */}
      <Header 
        onBookClick={(service) => handleScrollToBooking(service)} 
        onTreatmentClick={(name) => setSelectedTreatment(name)}
        activeSection={activeSection}
        setActiveSection={handleActiveSectionChange}
        headerConfig={headerConfig}
        onAboutClick={() => {
          setSelectedConsultant(null);
          setIsExploreOpen(false);
          setSelectedArticle(null);
          setSelectedTreatment(null);
          setIsPricingOpen(false);
          setIsTransformationsOpen(false);
          setIsReviewsOpen(false);
          setIsShopOpen(false);
          setReturnArticle(null);
          setSelectedShopProduct(null);
          setIsAboutOpen(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onShopClick={(rangeFilter) => {
          setSelectedConsultant(null);
          setIsExploreOpen(false);
          setSelectedArticle(null);
          setSelectedTreatment(null);
          setIsAboutOpen(false);
          setIsPricingOpen(false);
          setReturnArticle(null);
          setSelectedShopProduct(null);
          setShopRangeFilter(rangeFilter);
          setIsShopOpen(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onPricingClick={(categoryFilter) => {
          setSelectedConsultant(null);
          setIsExploreOpen(false);
          setSelectedArticle(null);
          setSelectedTreatment(null);
          setIsAboutOpen(false);
          setIsShopOpen(false);
          setIsTransformationsOpen(false);
          setReturnArticle(null);
          setSelectedShopProduct(null);
          setPricingCategoryFilter(categoryFilter);
          setIsPricingOpen(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onTransformationsClick={() => {
          setSelectedConsultant(null);
          setIsExploreOpen(false);
          setSelectedArticle(null);
          setSelectedTreatment(null);
          setIsAboutOpen(false);
          setIsShopOpen(false);
          setIsPricingOpen(false);
          setReturnArticle(null);
          setSelectedShopProduct(null);
          setIsTransformationsOpen(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onReviewsClick={handleOpenReviews}
      />

      <main className="flex-grow">
        <ErrorBoundary resetKey={activeViewKey} onReset={() => handleActiveSectionChange('home')}>
          <Suspense fallback={<PageLoadingFallback />}>
            {selectedConsultant ? (
          <ProfilePage
            authorName={selectedConsultant}
            onClose={() => setSelectedConsultant(null)}
            onBookClick={() => handleScrollToBooking()}
          />
        ) : isReviewsOpen ? (
          <ReviewsPageView
            onClose={() => setIsReviewsOpen(false)}
            onBookClick={handleScrollToBooking}
          />
        ) : isTransformationsOpen ? (
          <TransformationsPageView
            onClose={() => setIsTransformationsOpen(false)}
            onBookClick={handleScrollToBooking}
            onOpenProduct={(product) => handleOpenProduct(product, true)}
          />
        ) : isExploreOpen ? (
          <ExploreTreatmentsView
            onClose={() => setIsExploreOpen(false)}
            onBookClick={handleScrollToBooking}
            onTreatmentClick={(name) => {
              setIsExploreOpen(false);
              setSelectedTreatment(name);
            }}
          />
        ) : selectedArticle ? (
          <NewsArticleView 
            article={selectedArticle}
            onClose={() => setSelectedArticle(null)}
            onBookClick={() => handleScrollToBooking()}
            onArticleClick={setSelectedArticle}
            onViewProfile={() => setSelectedConsultant(selectedArticle.author)}
            onProductClick={handleOpenProduct}
          />
        ) : selectedTreatment ? (
          <ServicePageView
            treatmentName={selectedTreatment}
            onClose={() => setSelectedTreatment(null)}
            onBook={(service) => {
              setSelectedTreatment(null);
              handleScrollToBooking(service);
            }}
          />
        ) : isAboutOpen ? (
          <AboutAgeReversal onViewProfile={setSelectedConsultant} />
        ) : isPricingOpen ? (
          <PricingPageView
            initialCategoryFilter={pricingCategoryFilter}
            onClose={() => {
              setIsPricingOpen(false);
              setPricingCategoryFilter(undefined);
            }}
            onBookClick={handleScrollToBooking}
          />
        ) : isShopOpen ? (
          <ShopPageView
            initialRangeFilter={shopRangeFilter}
            initialSelectedProduct={selectedShopProduct}
            productBackLabel={returnToTransformations ? 'Transformations' : returnArticle ? 'Article' : undefined}
            onBackFromProduct={returnToTransformations || returnArticle ? handleBackFromProduct : undefined}
            onClose={() => {
              setIsShopOpen(false);
              setShopRangeFilter(undefined);
              setSelectedShopProduct(null);
              if (returnToTransformations) {
                setReturnToTransformations(false);
                setIsTransformationsOpen(true);
              } else if (returnArticle) {
                const articleToRestore = returnArticle;
                setReturnArticle(null);
                setSelectedArticle(articleToRestore);
                setTimeout(() => {
                  const el = document.getElementById('article-recommended-products');
                  if (el) {
                    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }, 100);
              }
            }}
            onBookClick={handleScrollToBooking}
          />
        ) : (
          <>
            {/* 3. Hero Presentation Section */}
            <Hero 
              onBookClick={() => handleScrollToBooking()} 
              onExploreClick={() => {
                const el = document.getElementById('specialist-areas');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
                setActiveSection('specialist-areas');
              }}
              onPricingClick={() => {
                setSelectedConsultant(null);
                setIsExploreOpen(false);
                setSelectedArticle(null);
                setSelectedTreatment(null);
                setIsAboutOpen(false);
                setIsShopOpen(false);
                setIsTransformationsOpen(false);
                setReturnArticle(null);
                setSelectedShopProduct(null);
                setPricingCategoryFilter(undefined);
                setIsPricingOpen(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onTransformationsClick={() => {
                setSelectedConsultant(null);
                setIsExploreOpen(false);
                setSelectedArticle(null);
                setSelectedTreatment(null);
                setIsAboutOpen(false);
                setIsShopOpen(false);
                setIsPricingOpen(false);
                setReturnArticle(null);
                setSelectedShopProduct(null);
                setIsTransformationsOpen(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onReviewsClick={handleOpenReviews}
              heroConfig={heroConfig}
            />

            {/* Specialist Areas with Sculptural Bust Background */}
            <div className="relative overflow-hidden bg-[#faf9f8] isolate transform-gpu">
              <div className="absolute inset-0 z-0 pointer-events-none transform-gpu">
                <img
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuD8bgRX2IN0PJIId4hwyXvIXyAXymszL74AdUgStK58dFHc8-yHd7YTcqnjhsif69RjPTorG7X3K2L_bd7s4gjmN7BWOz_FKR0y4diN2rWbgdn3rsH3ormt2YNjUPPENB3P5V1pf5Vv3Opmiei3njD4hgCUAyHv5TB258eloVBqp55EW_KeB5ZpB9uITDcr9V8Hr0owysVe95b66YQbYKPz1BzX_NuBJVChJdYZxvlErr8HaxLbOY6AVAvs4gtL9k-XKw"
                  alt="Sculptural bust with pedestal in monochrome violet"
                  loading="lazy"
                  decoding="async"
                  fetchPriority="low"
                  className="w-full h-full object-cover object-center brightness-100 contrast-105 opacity-90 transform-gpu"
                  style={{ transform: 'translateZ(0)' }}
                />
                {/* Hardware-native alpha fade overlay */}
                <div className="absolute inset-0 bg-gradient-to-b from-white/45 via-white/25 to-white/45 pointer-events-none" />
              </div>

              <div className="relative z-10">
                <SpecialistAreas 
                  onExploreAllClick={() => setIsExploreOpen(true)}
                  onBookClick={handleScrollToBooking} 
                  onTreatmentClick={(name) => setSelectedTreatment(name)}
                  specialistAreasConfig={specialistAreasConfig}
                />
              </div>
            </div>

            {/* 5. Editorial Treatment Teasers Section */}
            <div className="relative isolate">
              <Treatments 
                onBookClick={() => handleScrollToBooking('General Rejuvenation Consultation')} 
                onTreatmentClick={(name) => setSelectedTreatment(name)}
                treatmentsConfig={treatmentsConfig}
              />
            </div>

            {/* 5.5 Paginated Treatment Pricing Cards Showcase */}
            <div className="relative isolate">
              <TreatmentPricingShowcase
                onViewAllPricingClick={(categoryFilter) => {
                  setPricingCategoryFilter(categoryFilter);
                  setIsPricingOpen(true);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </div>

            {/* 8. Breathtaking Interactive Before/After Gallery */}
            <div className="relative overflow-hidden bg-[#ff8656] text-slate-950 border-b border-[#e57042] isolate transform-gpu">
              {/* Soft Fade Overlay (Matches Treatment component) */}
              <div className="absolute inset-0 bg-gradient-to-b from-white/50 via-white/30 to-white/50 pointer-events-none" />

              {/* Luminous Ambient Light Glow (GPU-optimized pre-computed radial gradients) */}
              <div 
                className="absolute inset-0 pointer-events-none opacity-85 transform-gpu" 
                style={{
                  background: 'radial-gradient(ellipse 65% 55% at 50% 0%, rgba(255, 255, 255, 0.35) 0%, rgba(255, 255, 255, 0.1) 45%, transparent 75%), radial-gradient(circle 350px at 0% 90%, rgba(255, 255, 255, 0.28) 0%, transparent 70%)',
                  transform: 'translateZ(0)'
                }}
              />

              <div className="relative z-10">
                <BeforeAfterGallery />
              </div>
            </div>

            {/* Why Choose Us Section with App's Theme Background */}
            <div className="relative overflow-hidden bg-gradient-to-b from-[#fbf8f3] via-[#f5ede1] to-[#faf7f2] border-b border-[#D8C2A3]/40 isolate transform-gpu">
              {/* Soft Fade Overlay */}
              <div className="absolute inset-0 bg-gradient-to-b from-white/50 via-white/25 to-white/50 pointer-events-none" />

              {/* Luxury Ambient Light Blooms (GPU-optimized pre-computed radial gradients) */}
              <div 
                className="absolute inset-0 pointer-events-none opacity-90 transform-gpu"
                style={{
                  background: 'radial-gradient(ellipse 65% 55% at 50% 0%, rgba(216, 194, 163, 0.35) 0%, rgba(236, 220, 200, 0.15) 50%, transparent 75%), radial-gradient(circle 380px at 100% 35%, rgba(236, 220, 200, 0.25) 0%, transparent 70%), radial-gradient(circle 380px at 0% 90%, rgba(228, 210, 188, 0.3) 0%, transparent 70%)',
                  transform: 'translateZ(0)'
                }}
              />

              <div className="relative z-10">
                <WhyChooseUs />
              </div>
            </div>       

            {/* 13.6 Awards & Recognition Auto-scrolling Section */}
            <div className="relative isolate transform-gpu">
              <AwardsShowcase />       
            </div>

            {/* Our Locations and Preferred Consultation Sections from HTML request */}
            <div className="relative isolate transform-gpu">
              <LocationsAndConsultation 
                preselectedService={preferredService} 
                onTreatmentClick={(name) => setSelectedTreatment(name)}
              />
            </div>

            {/* 10. Limited Time Promotional Banners */}
            <div className="relative isolate">
              <SpecialOffers onClaimOffer={handleClaimOffer} />
            </div>

            {/* Latest from The London Clinic Section */}
            <div className="relative isolate">
              <LatestNews onArticleClick={setSelectedArticle} />
            </div>
          </>
        )}
          </Suspense>
        </ErrorBoundary>
      </main>

      {/* 14. Stay Informed Newsletter Subscription */}
      <div className="relative isolate">
        <StayInformed />
      </div>

      {/* 14.5 Social Media Reels / Video Showcase (Excluded on Pricing Page to save bandwidth) */}
      {!isPricingOpen && (
        <div className="relative isolate">
          <SocialVideoShowcase />
        </div>
      )}

      {/* 15. Footnotes and Sitemap */}
      <div className="relative isolate">
        <Footer />
      </div>

      {/* 16. Floating Quick Actions (Call, WhatsApp, Location, Email) & Live Chat Widget */}
      <FloatingMenu />
      <Script
        id="lead-connector-chat"
        src="https://widgets.leadconnectorhq.com/loader.js"
        data-resources-url="https://widgets.leadconnectorhq.com/chat-widget/loader.js"
        data-widget-id="69dcc812d69ee89417ca9c3c"
        strategy="afterInteractive"
      />

      {/* 17. Universal Shopping Bag & Cart Drawer (Mounted at Root) */}
      <UniversalCartDrawer />

      {/* 18. Universal Clinical Treatment Plan Drawer (Mounted at Root) */}
      <TreatmentCartDrawer
        onBookTreatmentPlan={(services) => handleScrollToBooking(services[0])}
      />

    </div>
  );
}
