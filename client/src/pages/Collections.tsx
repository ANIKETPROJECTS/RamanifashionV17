import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card } from "@/components/ui/card";
import { useLocation } from "wouter";
import { motion } from "framer-motion";

import bridalImage from "@/assets/paithani.png";
import partyImage from "@/assets/khun-irkal.png";
import festiveImage from "@/assets/ajrakh-modal.png";
import designerImage from "@/assets/patch-work.png";

export default function Collections() {
  const [, setLocation] = useLocation();

  const collections = [
    {
      title: "Haldi & Mehendi Hues",
      description: "Vibrant colors for pre-wedding celebrations",
      image: festiveImage,
      link: "/products?occasion=Wedding&color=Yellow,Orange"
    },
    {
      title: "Sangeet & Style",
      description: "Glamorous pieces for musical nights",
      image: partyImage,
      link: "/products?occasion=Party"
    },
    {
      title: "Reception Royalty",
      description: "Elegant sarees for grand receptions",
      image: designerImage,
      link: "/products?category=Designer Sarees"
    },
    {
      title: "Bride Squad Goals",
      description: "Perfect for bridesmaids and bridal party",
      image: bridalImage,
      link: "/products?category=Bridal Sarees"
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="max-w-7xl mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">Our Collections</h1>
          <p className="text-muted-foreground text-lg">
            Curated collections for every celebration
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {collections.map((collection, index) => (
            <motion.div
              key={collection.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.5,
                delay: index * 0.15,
                ease: "easeOut"
              }}
            >
              <Card
                className="overflow-hidden cursor-pointer hover-elevate active-elevate-2 group"
                onClick={() => setLocation(collection.link)}
              >
                <div className="aspect-[4/3] relative overflow-hidden">
                  <img
                    src={collection.image}
                    alt={collection.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                    <h2 className="text-2xl font-bold mb-2">{collection.title}</h2>
                    <p className="text-white/90">{collection.description}</p>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      </main>

      <Footer />
    </div>
  );
}
