import Header from "@/components/Header";
import HeroCarousel from "@/components/HeroCarousel";
import CategoryCard from "@/components/CategoryCard";
import ProductCard from "@/components/ProductCard";
import TestimonialCard from "@/components/TestimonialCard";
import Footer from "@/components/Footer";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin, Phone, Mail, Clock, Send } from "lucide-react";
import { FaInstagram, FaFacebook, FaWhatsapp } from "react-icons/fa";
import paithaniImage from "@/assets/paithani.png";
import khunIrkalImage from "@/assets/khun-irkal.png";
import ajrakhModalImage from "@/assets/ajrakh-modal.png";
import mulCottonImage from "@/assets/mul-cotton.png";
import khadiCottonImage from "@/assets/khadi-cotton.png";
import patchWorkImage from "@/assets/patch-work.png";
import pureLinenImage from "@/assets/pure-linen.png";
import saleImage from "@/assets/sale.png";

const contactFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  mobile: z.string().min(10, "Please enter a valid mobile number"),
  email: z.string().email("Please enter a valid email address"),
  subject: z.string().min(3, "Subject must be at least 3 characters"),
  category: z.string().min(1, "Please select a category"),
  message: z.string().optional(),
});

type ContactFormValues = z.infer<typeof contactFormSchema>;

const HOME_PHOTOS_PER_PAGE = 12;
const HOME_REVIEWS_PER_PAGE = 5;
const REVIEW_PREVIEW_LENGTH = 220;

export default function Home() {
  const [, setLocation] = useLocation();
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [customerPhotoPage, setCustomerPhotoPage] = useState(1);
  const [customerReviewPage, setCustomerReviewPage] = useState(1);
  const [expandedReviewIds, setExpandedReviewIds] = useState<Set<string>>(() => new Set());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [ramaniBanner, setRamaniBanner] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const { toast } = useToast();

  const { data: siteSettings } = useQuery<any>({
    queryKey: ["/api/settings"],
    staleTime: 30000,
  });

  const showRamaniBanner = siteSettings?.showRamaniBanner !== false;
  const showPromotionalVideo = siteSettings?.showPromotionalVideo !== false;

  useEffect(() => {
    if (!showRamaniBanner) return;
    const cacheBust = Date.now();
    const img = new Image();
    img.onload = () => setRamaniBanner(`/media/ramani-banner.png?t=${cacheBust}`);
    img.src = `/media/ramani-banner.png?t=${cacheBust}`;
  }, [showRamaniBanner]);

  useEffect(() => {
    if (!showPromotionalVideo) return;
    const cacheBust = Date.now();
    fetch(`/media/promotional-video.mp4?t=${cacheBust}`, { method: "HEAD" })
      .then((res) => {
        const contentType = res.headers.get("content-type");
        if (res.ok && contentType && contentType.includes("video/mp4")) {
          setVideoUrl(`/media/promotional-video.mp4?t=${cacheBust}`);
        }
      })
      .catch(() => {});
  }, [showPromotionalVideo]);

  const { data: newArrivalsData, isLoading: newArrivalsLoading } = useQuery({
    queryKey: ["/api/products?isNew=true&limit=6&inStock=false"],
  });

  const { data: trendingData, isLoading: trendingLoading } = useQuery({
    queryKey: ["/api/products?isTrending=true&limit=6&inStock=false"],
  });

  const { data: bestsellerData, isLoading: bestsellerLoading } = useQuery({
    queryKey: ["/api/products?isBestseller=true&limit=6&inStock=false"],
  });

  const { data: categoriesData, isLoading: categoriesLoading } = useQuery<any[]>({
    queryKey: ["/api/categories"],
  });

  const { data: homeCirclesData, isLoading: circlesLoading } = useQuery<any>({
    queryKey: ["/api/home-circles"],
    staleTime: 60000,
  });

  const newArrivals = (newArrivalsData as any)?.products || [];
  const trendingProducts = (trendingData as any)?.products || [];
  const bestsellerProducts = (bestsellerData as any)?.products || [];
  const shopCategories = categoriesData ?? [];

  const contactForm = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: "",
      mobile: "",
      email: "",
      subject: "",
      category: "",
      message: "",
    },
  });

  const contactMutation = useMutation({
    mutationFn: async (data: ContactFormValues) => {
      return await apiRequest("/api/contact", "POST", data);
    },
    onSuccess: () => {
      toast({
        title: "Message Sent Successfully!",
        description: "Thank you for contacting us. We'll get back to you soon.",
      });
      contactForm.reset();
      setIsSubmitting(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description:
          error.message || "Failed to send message. Please try again.",
        variant: "destructive",
      });
      setIsSubmitting(false);
    },
  });

  const onContactSubmit = (data: ContactFormValues) => {
    setIsSubmitting(true);
    contactMutation.mutate(data);
  };

  // Build a lookup of subcategory name → API image URL (from admin-managed categories)
  const subCategoryImageMap = new Map<string, string>();
  (categoriesData ?? []).forEach((cat: any) => {
    (cat.subCategories || []).forEach((sub: any) => {
      if (sub.name && sub.image) {
        subCategoryImageMap.set(sub.name, sub.image);
      }
    });
  });

  const staticFallbacks: Record<string, string> = {
    "Jamdani Paithani": paithaniImage,
    "Khun / Irkal (Ilkal)": khunIrkalImage,
    "Ajrakh Modal": ajrakhModalImage,
    "Mul Mul Cotton": mulCottonImage,
    "Khadi Cotton": khadiCottonImage,
    "Patch Work": patchWorkImage,
    "Pure Linen": pureLinenImage,
    "Sale": saleImage,
  };

  const adminHomeCircles: any[] = homeCirclesData?.homeCircles || [];

  // Only show circles after data is loaded — never fall back to hardcoded defaults
  const newCategories = circlesLoading
    ? []
    : adminHomeCircles
        .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0))
        .map((circle: any) => ({
          name: circle.name,
          image: circle.image || subCategoryImageMap.get(circle.name) || staticFallbacks[circle.name] || "",
        }));

  const collections = [
    {
      title: "Haldi & Mehendi Hues",
      image: ajrakhModalImage,
      link: "/products?occasion=Wedding&color=Yellow,Orange",
    },
    {
      title: "Sangeet & Style",
      image: khunIrkalImage,
      link: "/products?occasion=Party",
    },
    {
      title: "Reception Royalty",
      image: patchWorkImage,
      link: "/products?category=Designer Sarees",
    },
    {
      title: "Bride Squad Goals",
      image: paithaniImage,
      link: "/products?subcategory=Bridal",
    },
  ];

  const { data: homepageReviewsData } = useQuery<any>({
    queryKey: ["/api/reviews/homepage"],
  });

  const homepageReviews: any[] = homepageReviewsData?.reviews || [];
  const homepageStats = homepageReviewsData?.stats;
  const homepagePhotos: string[] = homepageReviewsData?.customerPhotos || [];

  const ratingStats = homepageStats || {
    overall: 0,
    totalReviews: 0,
    totalRatings: 0,
    breakdown: [
      { stars: 5, count: 0, percentage: 0 },
      { stars: 4, count: 0, percentage: 0 },
      { stars: 3, count: 0, percentage: 0 },
      { stars: 2, count: 0, percentage: 0 },
      { stars: 1, count: 0, percentage: 0 },
    ],
  };

  const customerPhotos: string[] = homepagePhotos;

  const customerReviews = homepageReviews.map((r: any) => ({
    _id: r._id,
    name: r.customerName,
    rating: r.rating,
    review: typeof r.comment === "string" ? r.comment : "",
    title: r.title,
    date: new Date(r.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
    helpful: r.helpful || 0,
    photos: r.photos || [],
    verifiedPurchase: r.verifiedPurchase,
    productName: r.productId?.name,
  }));
  const customerPhotoPageCount = Math.max(1, Math.ceil(customerPhotos.length / HOME_PHOTOS_PER_PAGE));
  const customerReviewPageCount = Math.max(1, Math.ceil(customerReviews.length / HOME_REVIEWS_PER_PAGE));
  const visibleCustomerPhotos = customerPhotos.slice(
    (customerPhotoPage - 1) * HOME_PHOTOS_PER_PAGE,
    customerPhotoPage * HOME_PHOTOS_PER_PAGE,
  );
  const visibleCustomerReviews = customerReviews.slice(
    (customerReviewPage - 1) * HOME_REVIEWS_PER_PAGE,
    customerReviewPage * HOME_REVIEWS_PER_PAGE,
  );

  useEffect(() => {
    setCustomerPhotoPage((currentPage) => Math.min(currentPage, customerPhotoPageCount));
  }, [customerPhotoPageCount]);

  useEffect(() => {
    setCustomerReviewPage((currentPage) => Math.min(currentPage, customerReviewPageCount));
  }, [customerReviewPageCount]);

  const fadeInUp = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0 },
  };

  const staggerContainer = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
        >
          <HeroCarousel />
        </motion.div>

        <section className="py-4 md:py-2 bg-white">
          <div className="max-w-7xl mx-auto">
            <div className="overflow-x-auto scrollbar-hide">
              <div className="flex gap-6 md:gap-8 lg:gap-10 pb-4 px-6 md:px-10">
                {newCategories
                  .filter((cat) => cat.name !== "Sale")
                  .map((category) => (
                    <div
                      key={category.name}
                      className="flex flex-col items-center cursor-pointer group flex-shrink-0"
                      onClick={() => {
                        if (category.name === "Sale") {
                          setLocation("/sale");
                        } else {
                          setLocation(
                            `/products?category=${encodeURIComponent(category.name)}`,
                          );
                        }
                      }}
                      data-testid={`category-circle-${category.name.toLowerCase().replace(/\s+/g, "-")}`}
                    >
                      <div
                        className="w-32 h-32 md:w-40 md:h-40 rounded-full overflow-hidden mb-2 md:mb-3 transition-all duration-300 group-hover:scale-105"
                        style={{
                          border: "2px solid hsl(338, 78%, 62%)",
                          padding: "3px",
                        }}
                      >
                        <div className="w-full h-full rounded-full overflow-hidden">
                          <img
                            src={category.image}
                            alt={category.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                      <h3
                        className="text-center text-xs md:text-sm font-medium max-w-[100px] md:max-w-[130px]"
                        style={{ color: "hsl(338, 78%, 62%)" }}
                      >
                        {category.name}
                      </h3>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── Shop by Category cards ── */}
        <motion.section
          className="py-8 md:py-12"
          style={{ backgroundColor: "rgba(250, 220, 235, 0.7)" }}
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
        >
          <div className="max-w-7xl mx-auto px-4">
            <motion.div
              className="flex justify-center mb-6"
              initial={{ opacity: 0, y: -20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <h2
                className="text-2xl md:text-3xl font-bold font-serif bg-primary text-white border-2 border-white rounded-full px-6 md:px-8 py-2 md:py-3 inline-block"
                data-testid="text-section-shop-by-category"
              >
                Shop by Category
              </h2>
            </motion.div>
            {categoriesLoading ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
                {Array(4).fill(null).map((_, i) => (
                  <div key={i} className="rounded-2xl bg-pink-200 animate-pulse aspect-[3/4]" />
                ))}
              </div>
            ) : (
            <motion.div
              className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6"
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
            >
              {shopCategories.map((cat: any) => (
                <motion.div
                  key={cat._id}
                  variants={fadeInUp}
                  transition={{ duration: 0.5 }}
                  className="group cursor-pointer"
                  onClick={() => setLocation(`/products?mainCategory=${encodeURIComponent(cat.name)}`)}
                  data-testid={`card-shop-category-${cat.slug}`}
                >
                  <div className="relative overflow-hidden rounded-2xl shadow-md group-hover:shadow-xl transition-shadow duration-300 aspect-[3/4]">
                    {cat.image ? (
                      <img
                        src={cat.image}
                        alt={cat.name}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-pink-100 to-pink-300" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-4">
                      <h3 className="text-white font-bold text-base md:text-lg tracking-wide text-center drop-shadow-lg">
                        {cat.name}
                      </h3>
                      <p className="text-white/80 text-xs text-center mt-1 font-medium tracking-wider">
                        EXPLORE →
                      </p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
            )}
          </div>
        </motion.section>

        <motion.section
          className="py-8 md:py-12"
          style={{ backgroundColor: "rgba(250, 220, 235, 0.7)" }}
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
        >
          <div className="max-w-7xl mx-auto px-4 lg:px-3">
            <motion.div
              className="flex flex-row items-center justify-between gap-4 mb-6"
              initial={{ opacity: 0, y: -20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <div className="text-center sm:text-left flex-1">
                <h2
                  className="text-2xl md:text-3xl font-bold font-serif bg-primary text-white border-2 border-white rounded-full px-6 md:px-8 py-2 md:py-3 inline-block"
                  data-testid="text-section-new-arrivals-home"
                >
                  New Arrival
                </h2>
              </div>
              <button
                onClick={() => setLocation("/new-arrivals")}
                className="hidden sm:flex px-6 md:px-8 py-2 md:py-3 bg-primary text-white border-2 border-white rounded-full hover:bg-primary/90 transition-colors font-bold text-sm md:text-base"
                data-testid="button-view-all-new-arrivals"
              >
                View All
              </button>
            </motion.div>
            {/* Mobile: 2 columns × 3 rows grid — always 6 slots */}
            {newArrivalsLoading ? (
              <div className="grid grid-cols-2 gap-4 md:hidden">
                {Array(6).fill(null).map((_, i) => (
                  <div key={i} className="rounded-xl bg-pink-100 animate-pulse h-72" />
                ))}
              </div>
            ) : (
            <motion.div
              className="grid grid-cols-2 gap-4 md:hidden"
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
            >
              {[...newArrivals.slice(0, 6), ...Array(Math.max(0, 6 - newArrivals.slice(0, 6).length)).fill(null)].map((product: any, index: number) =>
                product ? (
                  <motion.div
                    key={product._id}
                    variants={fadeInUp}
                    transition={{ duration: 0.5 }}
                  >
                    <ProductCard
                      id={product._id}
                      displayColor={product.displayColor}
                      name={product.name}
                      image={product.displayImages?.[0] || product.images?.[0]}
                      secondaryImage={product.displayImages?.[1] || product.images?.[1]}
                      price={product.price}
                      originalPrice={product.originalPrice}
                      discount={
                        product.originalPrice
                          ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
                          : 0
                      }
                      rating={product.rating}
                      reviewCount={product.reviewCount}
                      isNew={true}
                      isBestseller={product.isBestseller}
                      inStock={product.variantInStock !== undefined ? product.variantInStock !== false : product.inStock !== false}
                      shortDescription={product.subDescription}
                      onClick={() => setLocation(`/product/${product._id}`)}
                    />
                  </motion.div>
                ) : (
                  <div key={`na-mobile-placeholder-${index}`} className="invisible" />
                )
              )}
            </motion.div>
            )}
            {/* Desktop: horizontally scrollable cards — fixed card width, no stretching */}
            {newArrivalsLoading ? (
              <div className="hidden md:flex overflow-x-auto gap-4 pb-3 scrollbar-hide">
                {Array(6).fill(null).map((_, i) => (
                  <div key={i} className="flex-shrink-0 w-[220px] lg:w-[240px] rounded-xl bg-pink-100 animate-pulse h-80" />
                ))}
              </div>
            ) : (
            <motion.div
              className="hidden md:flex overflow-x-auto gap-4 pb-3 scrollbar-hide"
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
            >
              {newArrivals.slice(0, 6).map((product: any) => (
                <motion.div
                  key={product._id}
                  variants={fadeInUp}
                  transition={{ duration: 0.5 }}
                  className="flex-shrink-0 w-[220px] lg:w-[240px]"
                >
                  <ProductCard
                    id={product._id}
                    displayColor={product.displayColor}
                    name={product.name}
                    image={product.displayImages?.[0] || product.images?.[0]}
                    secondaryImage={product.displayImages?.[1] || product.images?.[1]}
                    price={product.price}
                    originalPrice={product.originalPrice}
                    discount={
                      product.originalPrice
                        ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
                        : 0
                    }
                    rating={product.rating}
                    reviewCount={product.reviewCount}
                    isNew={true}
                    isBestseller={product.isBestseller}
                    inStock={product.variantInStock !== undefined ? product.variantInStock !== false : product.inStock !== false}
                    shortDescription={product.subDescription}
                    onClick={() => setLocation(`/product/${product._id}`)}
                  />
                </motion.div>
              ))}
            </motion.div>
            )}
            <div className="flex sm:hidden justify-center mt-6">
              <button
                onClick={() => setLocation("/new-arrivals")}
                className="px-6 md:px-8 py-2 md:py-3 bg-primary text-white border-2 border-white rounded-full hover:bg-primary/90 transition-colors font-bold text-sm md:text-base"
                data-testid="button-view-all-new-arrivals-mobile"
              >
                View All
              </button>
            </div>
          </div>
        </motion.section>

        {showRamaniBanner && ramaniBanner && (
          <motion.section
            className="max-w-7xl mx-auto px-4 lg:px-3 py-8"
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6 }}
          >
            <div className="w-full overflow-hidden rounded-lg">
              <img
                src={ramaniBanner}
                alt="Ramani Fashion - Shop the authentic Silk Sarees, crafted with perfection by local artisans"
                className="w-full h-auto object-cover"
              />
            </div>
          </motion.section>
        )}

        <motion.section
          className="py-8 md:py-12"
          style={{ backgroundColor: "rgba(250, 220, 235, 0.7)" }}
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
        >
          <div className="max-w-7xl mx-auto px-4 lg:px-3">
            <motion.div
              className="flex flex-row items-center justify-between gap-4 mb-6"
              initial={{ opacity: 0, y: -20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <div className="text-center sm:text-left flex-1">
                <h2
                  className="text-2xl md:text-3xl font-bold font-serif bg-primary text-white border-2 border-white rounded-full px-6 md:px-8 py-2 md:py-3 inline-block"
                  data-testid="text-section-trending-collection"
                >
                  Trending Collection
                </h2>
              </div>
              <button
                onClick={() => setLocation("/trending-collection")}
                className="hidden sm:flex px-6 md:px-8 py-2 md:py-3 bg-primary text-white border-2 border-white rounded-full hover:bg-primary/90 transition-colors font-bold text-sm md:text-base"
                data-testid="button-view-all-trending"
              >
                View All
              </button>
            </motion.div>
            {/* Mobile: 2 columns × 3 rows grid — always 6 slots */}
            {trendingLoading ? (
              <div className="grid grid-cols-2 gap-4 md:hidden">
                {Array(6).fill(null).map((_, i) => (
                  <div key={i} className="rounded-xl bg-pink-100 animate-pulse h-72" />
                ))}
              </div>
            ) : (
            <motion.div
              className="grid grid-cols-2 gap-4 md:hidden"
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
            >
              {[...trendingProducts.slice(0, 6), ...Array(Math.max(0, 6 - trendingProducts.slice(0, 6).length)).fill(null)].map((product: any, index: number) =>
                product ? (
                  <motion.div
                    key={product._id}
                    variants={fadeInUp}
                    transition={{ duration: 0.5 }}
                  >
                    <ProductCard
                      id={product._id}
                      displayColor={product.displayColor}
                      name={product.name}
                      image={product.displayImages?.[0] || product.images?.[0]}
                      secondaryImage={product.displayImages?.[1] || product.images?.[1]}
                      price={product.price}
                      originalPrice={product.originalPrice}
                      discount={
                        product.originalPrice
                          ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
                          : 0
                      }
                      rating={product.rating}
                      reviewCount={product.reviewCount}
                      isBestseller={product.isBestseller}
                      inStock={product.variantInStock !== undefined ? product.variantInStock !== false : product.inStock !== false}
                      shortDescription={product.subDescription}
                      onClick={() => setLocation(`/product/${product._id}`)}
                    />
                  </motion.div>
                ) : (
                  <div key={`tr-mobile-placeholder-${index}`} className="invisible" />
                )
              )}
            </motion.div>
            )}
            {/* Desktop: horizontally scrollable cards — fixed card width, no stretching */}
            {trendingLoading ? (
              <div className="hidden md:flex overflow-x-auto gap-4 pb-3 scrollbar-hide">
                {Array(6).fill(null).map((_, i) => (
                  <div key={i} className="flex-shrink-0 w-[220px] lg:w-[240px] rounded-xl bg-pink-100 animate-pulse h-80" />
                ))}
              </div>
            ) : (
            <motion.div
              className="hidden md:flex overflow-x-auto gap-4 pb-3 scrollbar-hide"
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
            >
              {trendingProducts.slice(0, 6).map((product: any) => (
                <motion.div
                  key={product._id}
                  variants={fadeInUp}
                  transition={{ duration: 0.5 }}
                  className="flex-shrink-0 w-[220px] lg:w-[240px]"
                >
                  <ProductCard
                    id={product._id}
                    displayColor={product.displayColor}
                    name={product.name}
                    image={product.displayImages?.[0] || product.images?.[0]}
                    secondaryImage={product.displayImages?.[1] || product.images?.[1]}
                    price={product.price}
                    originalPrice={product.originalPrice}
                    discount={
                      product.originalPrice
                        ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
                        : 0
                    }
                    rating={product.rating}
                    reviewCount={product.reviewCount}
                    isBestseller={product.isBestseller}
                    inStock={product.variantInStock !== undefined ? product.variantInStock !== false : product.inStock !== false}
                    shortDescription={product.subDescription}
                    onClick={() => setLocation(`/product/${product._id}`)}
                  />
                </motion.div>
              ))}
            </motion.div>
            )}
            <div className="flex sm:hidden justify-center mt-6">
              <button
                onClick={() => setLocation("/trending-collection")}
                className="px-6 md:px-8 py-2 md:py-3 bg-primary text-white border-2 border-white rounded-full hover:bg-primary/90 transition-colors font-bold text-sm md:text-base"
                data-testid="button-view-all-trending-mobile"
              >
                View All
              </button>
            </div>
          </div>
        </motion.section>

        {showPromotionalVideo && videoUrl && (
          <motion.section
            className="max-w-7xl mx-auto px-4 lg:px-3 py-8"
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.7 }}
          >
            <div className="w-full overflow-hidden rounded-lg bg-black">
              <div className="relative w-full" style={{ paddingBottom: "42%" }}>
                <video
                  className="absolute top-0 left-0 w-full h-full"
                  autoPlay
                  muted
                  loop
                  playsInline
                  data-testid="video-banner"
                >
                  <source src={videoUrl} type="video/mp4" />
                  Your browser does not support the video tag.
                </video>
              </div>
            </div>
          </motion.section>
        )}

        {bestsellerProducts.length > 0 && (
          <motion.section
            className="py-8 md:py-12"
            style={{ backgroundColor: "rgba(250, 220, 235, 0.7)" }}
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6 }}
          >
            <div className="max-w-7xl mx-auto px-4 lg:px-3">
              <motion.div
                className="flex flex-row items-center justify-between gap-4 mb-6"
                initial={{ opacity: 0, y: -20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.2 }}
              >
                <div className="text-center sm:text-left flex-1">
                  <h2
                    className="text-2xl md:text-3xl font-bold font-serif bg-primary text-white border-2 border-white rounded-full px-6 md:px-8 py-2 md:py-3 inline-block"
                    data-testid="text-section-bestseller"
                  >
                    Best Sellers
                  </h2>
                </div>
                <button
                  onClick={() => setLocation("/bestseller")}
                  className="hidden sm:flex px-6 md:px-8 py-2 md:py-3 bg-primary text-white border-2 border-white rounded-full hover:bg-primary/90 transition-colors font-bold text-sm md:text-base"
                  data-testid="button-view-all-bestseller"
                >
                  View All
                </button>
              </motion.div>
              {/* Mobile: 2 columns × 3 rows grid */}
              {bestsellerLoading ? (
                <div className="grid grid-cols-2 gap-4 md:hidden">
                  {Array(6).fill(null).map((_, i) => (
                    <div key={i} className="rounded-xl bg-pink-100 animate-pulse h-72" />
                  ))}
                </div>
              ) : (
              <motion.div
                className="grid grid-cols-2 gap-4 md:hidden"
                variants={staggerContainer}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
              >
                {[...bestsellerProducts.slice(0, 6), ...Array(Math.max(0, 6 - bestsellerProducts.slice(0, 6).length)).fill(null)].map((product: any, index: number) =>
                  product ? (
                    <motion.div
                      key={product._id}
                      variants={fadeInUp}
                      transition={{ duration: 0.5 }}
                    >
                      <ProductCard
                        id={product._id}
                        displayColor={product.displayColor}
                        name={product.name}
                        image={product.displayImages?.[0] || product.images?.[0]}
                        secondaryImage={product.displayImages?.[1] || product.images?.[1]}
                        price={product.price}
                        originalPrice={product.originalPrice}
                        discount={
                          product.originalPrice
                            ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
                            : 0
                        }
                        rating={product.rating}
                        reviewCount={product.reviewCount}
                        isBestseller={true}
                        inStock={product.variantInStock !== undefined ? product.variantInStock !== false : product.inStock !== false}
                        shortDescription={product.subDescription}
                        onClick={() => setLocation(`/product/${product._id}`)}
                      />
                    </motion.div>
                  ) : (
                    <div key={`bs-mobile-placeholder-${index}`} className="invisible" />
                  )
                )}
              </motion.div>
              )}
              {/* Desktop: horizontally scrollable cards */}
              {bestsellerLoading ? (
                <div className="hidden md:flex overflow-x-auto gap-4 pb-3 scrollbar-hide">
                  {Array(6).fill(null).map((_, i) => (
                    <div key={i} className="flex-shrink-0 w-[220px] lg:w-[240px] rounded-xl bg-pink-100 animate-pulse h-80" />
                  ))}
                </div>
              ) : (
              <motion.div
                className="hidden md:flex overflow-x-auto gap-4 pb-3 scrollbar-hide"
                variants={staggerContainer}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
              >
                {bestsellerProducts.slice(0, 6).map((product: any) => (
                  <motion.div
                    key={product._id}
                    variants={fadeInUp}
                    transition={{ duration: 0.5 }}
                    className="flex-shrink-0 w-[220px] lg:w-[240px]"
                  >
                    <ProductCard
                      id={product._id}
                      displayColor={product.displayColor}
                      name={product.name}
                      image={product.displayImages?.[0] || product.images?.[0]}
                      secondaryImage={product.displayImages?.[1] || product.images?.[1]}
                      price={product.price}
                      originalPrice={product.originalPrice}
                      discount={
                        product.originalPrice
                          ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
                          : 0
                      }
                      rating={product.rating}
                      reviewCount={product.reviewCount}
                      isBestseller={true}
                      inStock={product.variantInStock !== undefined ? product.variantInStock !== false : product.inStock !== false}
                      shortDescription={product.subDescription}
                      onClick={() => setLocation(`/product/${product._id}`)}
                    />
                  </motion.div>
                ))}
              </motion.div>
              )}
              <div className="flex sm:hidden justify-center mt-6">
                <button
                  onClick={() => setLocation("/bestseller")}
                  className="px-6 md:px-8 py-2 md:py-3 bg-primary text-white border-2 border-white rounded-full hover:bg-primary/90 transition-colors font-bold text-sm md:text-base"
                  data-testid="button-view-all-bestseller-mobile"
                >
                  View All
                </button>
              </div>
            </div>
          </motion.section>
        )}

        <motion.section
          className="py-8 md:py-16"
          style={{ backgroundColor: "rgba(250, 220, 235, 0.7)" }}
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
        >
          <div className="max-w-7xl mx-auto px-4">
            <motion.div
              className="text-center mb-8 md:mb-12"
              initial={{ opacity: 0, y: -20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <h2
                className="text-2xl md:text-3xl font-bold font-serif bg-primary text-white border-2 border-white rounded-full px-6 md:px-8 py-2 md:py-3 inline-block"
                data-testid="text-section-testimonials"
              >
                What Our Customers Say
              </h2>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-12 mb-8 md:mb-12">
              <motion.div
                className="lg:col-span-1 space-y-6"
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.6 }}
              >
                <div className="bg-background rounded-xl p-8 shadow-sm border border-border">
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="text-6xl font-bold text-foreground">
                      {ratingStats.overall}
                    </span>
                    <span className="text-4xl text-yellow-500">★</span>
                  </div>
                  <p className="text-muted-foreground mb-6">
                    {ratingStats.totalRatings.toLocaleString()} Ratings,{" "}
                    {ratingStats.totalReviews.toLocaleString()} Reviews
                  </p>

                  <div className="space-y-3">
                    {ratingStats.breakdown.map((item) => (
                      <div key={item.stars} className="flex items-center gap-3">
                        <span className="text-sm font-medium w-8">
                          {item.stars}★
                        </span>
                        <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-yellow-500 to-yellow-600 rounded-full transition-all duration-300"
                            style={{ width: `${item.percentage}%` }}
                          />
                        </div>
                        <span className="text-sm text-muted-foreground w-12 text-right">
                          {item.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-background rounded-xl p-6 shadow-sm border border-border">
                  <h3 className="text-lg font-semibold text-foreground mb-4">
                    Customer Photos ({customerPhotos.length})
                  </h3>
                  <div
                    className="grid grid-cols-3 gap-2"
                  >
                    {visibleCustomerPhotos.map((photo, index) => (
                      <div
                        key={`${photo}-${(customerPhotoPage - 1) * HOME_PHOTOS_PER_PAGE + index}`}
                        onClick={() => setSelectedImage(photo)}
                        className="aspect-square overflow-hidden rounded-lg cursor-pointer hover:opacity-80 transition-opacity border border-border"
                      >
                        <img
                          src={photo}
                          alt={`Customer photo ${(customerPhotoPage - 1) * HOME_PHOTOS_PER_PAGE + index + 1}`}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      </div>
                    ))}
                  </div>
                  {customerPhotoPageCount > 1 && (
                    <div className="mt-4 flex items-center justify-between gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCustomerPhotoPage((currentPage) => Math.max(1, currentPage - 1))}
                        disabled={customerPhotoPage === 1}
                        data-testid="button-customer-photos-previous"
                      >
                        Previous
                      </Button>
                      <span className="text-xs text-muted-foreground" data-testid="text-customer-photos-page">
                        Page {customerPhotoPage} of {customerPhotoPageCount}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCustomerPhotoPage((currentPage) => Math.min(customerPhotoPageCount, currentPage + 1))}
                        disabled={customerPhotoPage === customerPhotoPageCount}
                        data-testid="button-customer-photos-next"
                      >
                        Next
                      </Button>
                    </div>
                  )}
                </div>
              </motion.div>

              <motion.div
                className="lg:col-span-2"
                initial={{ opacity: 0, x: 30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.6 }}
              >
                <div
                  className="space-y-4"
                  data-testid="reviews-scroll-container"
                >
                  {customerReviews.length === 0 ? (
                    <div className="bg-background rounded-xl p-8 shadow-sm border border-border text-center text-muted-foreground">
                      No reviews yet. Be the first to review!
                    </div>
                  ) : (
                    visibleCustomerReviews.map((review: any, index: number) => {
                      const reviewId = String(review._id || `review-${index}`);
                      const isLongComment = review.review.length > REVIEW_PREVIEW_LENGTH;
                      const isCommentExpanded = expandedReviewIds.has(reviewId);
                      const reviewStartIndex = (customerReviewPage - 1) * HOME_REVIEWS_PER_PAGE + index;

                      return (
                        <div
                          key={reviewId}
                          className="bg-background rounded-xl p-6 shadow-sm border border-border"
                        >
                        <div className="flex items-start gap-4 mb-4">
                          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center flex-shrink-0">
                            <span className="text-xl font-semibold text-primary">
                                {(review.name || "Customer").charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-semibold text-foreground">
                                {review.name || "Customer"}
                              </h4>
                              {review.verifiedPurchase && (
                                <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
                                  ✓ Verified Purchase
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-3 mt-1 flex-wrap">
                              <div className="flex items-center gap-1 bg-green-600 text-white px-2 py-0.5 rounded text-sm font-medium">
                                {review.rating}★
                              </div>
                              <span className="text-sm text-muted-foreground">
                                {review.date}
                              </span>
                              {review.productName && (
                                <span className="text-xs text-muted-foreground italic">
                                  {review.productName}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <p className={`text-foreground leading-relaxed ${isLongComment && !isCommentExpanded ? "line-clamp-3 mb-2" : "mb-4"}`}>
                          {review.review}
                        </p>
                        {isLongComment && (
                          <button
                            type="button"
                            onClick={() => {
                              setExpandedReviewIds((currentIds) => {
                                const nextIds = new Set(currentIds);
                                if (nextIds.has(reviewId)) nextIds.delete(reviewId);
                                else nextIds.add(reviewId);
                                return nextIds;
                              });
                            }}
                            className="text-sm font-medium text-primary hover:underline mb-4"
                            aria-expanded={isCommentExpanded}
                            data-testid={`button-review-read-more-${reviewId}`}
                          >
                            {isCommentExpanded ? "Show less" : "Read more"}
                          </button>
                        )}

                        {review.photos && review.photos.length > 0 && (
                          <div className="flex gap-2 mb-4 flex-wrap">
                            {review.photos.slice(0, 3).map((photo: string, photoIndex: number) => (
                              <div
                                key={photoIndex}
                                onClick={() => setSelectedImage(photo)}
                                className="w-20 h-20 rounded-lg overflow-hidden border border-border cursor-pointer hover:opacity-80 transition-opacity"
                              >
                                <img
                                  src={photo}
                                  alt={`Customer photo ${photoIndex + 1}`}
                                  className="w-full h-full object-cover"
                                  loading="lazy"
                                />
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex items-center gap-2 text-muted-foreground">
                          <button className="flex items-center gap-1 text-sm hover:text-foreground transition-colors">
                            <span>👍</span>
                            <span>Helpful ({review.helpful})</span>
                          </button>
                        </div>
                        </div>
                      );
                    })
                  )}
                </div>
                {customerReviews.length > 0 && (
                  <div className="mt-5 flex flex-col items-center gap-3">
                    <p className="text-xs text-muted-foreground text-center" data-testid="text-customer-reviews-range">
                      Showing {(customerReviewPage - 1) * HOME_REVIEWS_PER_PAGE + 1}–{Math.min(customerReviewPage * HOME_REVIEWS_PER_PAGE, customerReviews.length)} of {customerReviews.length} customer reviews
                    </p>
                    {customerReviewPageCount > 1 && (
                      <div className="flex items-center justify-center gap-3">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCustomerReviewPage((currentPage) => Math.max(1, currentPage - 1))}
                          disabled={customerReviewPage === 1}
                          data-testid="button-customer-reviews-previous"
                        >
                          Previous
                        </Button>
                        <span className="text-xs text-muted-foreground" data-testid="text-customer-reviews-page">
                          Page {customerReviewPage} of {customerReviewPageCount}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCustomerReviewPage((currentPage) => Math.min(customerReviewPageCount, currentPage + 1))}
                          disabled={customerReviewPage === customerReviewPageCount}
                          data-testid="button-customer-reviews-next"
                        >
                          Next
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            </div>
          </div>
        </motion.section>

        <motion.section
          id="contact"
          className="py-16 bg-background"
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
        >
          <div className="max-w-7xl mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold font-serif bg-primary text-white border-2 border-white rounded-full px-8 py-3 inline-block mb-4">
                Get In Touch
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                We'd love to hear from you! Whether you have a question about
                our products, need assistance, or just want to share your
                feedback.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
              <Card
                className="lg:col-span-3 border shadow-sm h-full"
                style={{ backgroundColor: "rgba(250, 220, 235, 0.7)" }}
                data-testid="card-contact-form"
              >
                <CardContent className="p-8 h-full flex flex-col">
                  <div className="flex justify-center mb-8">
                    <h3 className="text-2xl font-bold font-serif bg-primary text-white border-2 border-white rounded-full px-8 py-3 inline-block">
                      Send Us a Message
                    </h3>
                  </div>
                  <Form {...contactForm}>
                    <form
                      onSubmit={contactForm.handleSubmit(onContactSubmit)}
                      className="space-y-6 flex-1 flex flex-col"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={contactForm.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Name *</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Your full name"
                                  {...field}
                                  data-testid="input-name"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={contactForm.control}
                          name="mobile"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Mobile Number *</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Your mobile number"
                                  {...field}
                                  data-testid="input-mobile"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={contactForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email Address *</FormLabel>
                            <FormControl>
                              <Input
                                type="email"
                                placeholder="your.email@example.com"
                                {...field}
                                data-testid="input-email"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={contactForm.control}
                          name="subject"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Subject *</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="What is this regarding?"
                                  {...field}
                                  data-testid="input-subject"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={contactForm.control}
                          name="category"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Category of Interest *</FormLabel>
                              <Select
                                onValueChange={field.onChange}
                                defaultValue={field.value}
                              >
                                <FormControl>
                                  <SelectTrigger data-testid="select-category">
                                    <SelectValue placeholder="Select a category" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem
                                    value="sarees"
                                    data-testid="option-sarees"
                                  >
                                    Sarees
                                  </SelectItem>
                                  <SelectItem
                                    value="lehengas"
                                    data-testid="option-lehengas"
                                  >
                                    Lehengas
                                  </SelectItem>
                                  <SelectItem
                                    value="kurtis"
                                    data-testid="option-kurtis"
                                  >
                                    Kurtis
                                  </SelectItem>
                                  <SelectItem
                                    value="dress-materials"
                                    data-testid="option-dress-materials"
                                  >
                                    Dress Materials
                                  </SelectItem>
                                  <SelectItem
                                    value="custom-order"
                                    data-testid="option-custom-order"
                                  >
                                    Custom Order
                                  </SelectItem>
                                  <SelectItem
                                    value="bulk-order"
                                    data-testid="option-bulk-order"
                                  >
                                    Bulk Order
                                  </SelectItem>
                                  <SelectItem
                                    value="general-inquiry"
                                    data-testid="option-general-inquiry"
                                  >
                                    General Inquiry
                                  </SelectItem>
                                  <SelectItem
                                    value="complaint"
                                    data-testid="option-complaint"
                                  >
                                    Complaint
                                  </SelectItem>
                                  <SelectItem
                                    value="feedback"
                                    data-testid="option-feedback"
                                  >
                                    Feedback
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={contactForm.control}
                        name="message"
                        render={({ field }) => (
                          <FormItem className="flex-1 flex flex-col">
                            <FormLabel>Message</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="Tell us more about your inquiry..."
                                className="min-h-[200px] flex-1 resize-none"
                                {...field}
                                data-testid="textarea-message"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="pt-2">
                        <Button
                          type="submit"
                          disabled={isSubmitting}
                          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-6 text-base"
                          data-testid="button-submit"
                        >
                          {isSubmitting ? (
                            "Sending..."
                          ) : (
                            <>
                              <Send className="w-5 h-5 mr-2" />
                              Send Message
                            </>
                          )}
                        </Button>
                      </div>
                    </form>
                  </Form>
                </CardContent>
              </Card>

              <div className="lg:col-span-2 space-y-6">
                <Card className="border shadow-sm" data-testid="card-map">
                  <CardContent className="p-0">
                    <div className="relative w-full h-[200px] rounded-t-lg overflow-hidden">
                      <iframe
                        src="https://maps.google.com/maps?q=Shop+A001+Shree+Laxman+CHS+Jaibai+School+Road+Katemanivali+Kalyan+East+421306+Maharashtra&output=embed"
                        width="100%"
                        height="100%"
                        style={{ border: 0 }}
                        allowFullScreen
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        title="Ramani Fashion Location"
                        data-testid="iframe-map"
                      ></iframe>
                    </div>
                  </CardContent>
                </Card>

                <Card
                  className="border shadow-sm hover:shadow-md transition-shadow"
                  data-testid="card-contact-info"
                >
                  <CardContent className="p-6 space-y-4">
                    <div
                      className="rounded-full p-4 flex items-center gap-4"
                      style={{ backgroundColor: "rgba(250, 220, 235, 0.7)" }}
                    >
                      <div
                        className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center"
                        style={{ backgroundColor: "hsl(338, 78%, 62%)" }}
                      >
                        <MapPin className="w-5 h-5 text-white" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-foreground mb-1">
                          Address
                        </h3>
                        <p
                          className="text-sm text-foreground leading-relaxed"
                          data-testid="text-address"
                        >
                          Shop A001, Shree Laxman CHS, Jaibai School Road,
                          <br />
                          Katemanivali, Kalyan East - 421306
                        </p>
                      </div>
                    </div>

                    <div
                      className="rounded-full p-4 flex items-center gap-4"
                      style={{ backgroundColor: "rgba(250, 220, 235, 0.7)" }}
                    >
                      <div
                        className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center"
                        style={{ backgroundColor: "hsl(338, 78%, 62%)" }}
                      >
                        <Phone className="w-5 h-5 text-white" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-foreground mb-1">
                          Phone
                        </h3>
                        <a
                          href="tel:+919372494513"
                          className="text-sm text-foreground hover:text-foreground/80 transition-colors"
                          data-testid="link-phone"
                        >
                          +91 93724 94513
                        </a>
                      </div>
                    </div>

                    <div
                      className="rounded-full p-4 flex items-center gap-4"
                      style={{ backgroundColor: "rgba(250, 220, 235, 0.7)" }}
                    >
                      <div
                        className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center"
                        style={{ backgroundColor: "hsl(338, 78%, 62%)" }}
                      >
                        <Mail className="w-5 h-5 text-white" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-foreground mb-1">
                          Email
                        </h3>
                        <a
                          href="mailto:ramanifashion2024@gmail.com"
                          className="text-sm text-foreground hover:text-foreground/80 transition-colors"
                          data-testid="link-email"
                        >
                          ramanifashion2024@gmail.com
                        </a>
                      </div>
                    </div>

                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </motion.section>
      </main>

      <Footer />

      <a
        href="https://chat.whatsapp.com/GqIsU9ZF2SJ9buuSKxGFWB"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-40 block"
        data-testid="button-whatsapp-floating"
        aria-label="Chat on WhatsApp"
      >
        <FaWhatsapp aria-hidden="true" className="w-14 h-14 text-[#25D366] drop-shadow-lg" />
      </a>

      <Dialog
        open={!!selectedImage}
        onOpenChange={() => setSelectedImage(null)}
      >
        <DialogContent className="max-w-4xl w-full p-0 bg-black/95 border-none">
          <div className="relative w-full h-[80vh] flex items-center justify-center">
            {selectedImage && (
              <img
                src={selectedImage}
                alt="Customer photo full view"
                className="max-w-full max-h-full object-contain"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
