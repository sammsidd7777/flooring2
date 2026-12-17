import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Check } from "lucide-react";
import { Link } from "react-router";
import { productsData } from "../../data/productData";
import { CmsCollectionsLanding } from "./PublicCatalogPages";

export function CollectionsPage() {
  const collections = productsData;
  const [useCmsCatalog, setUseCmsCatalog] = useState(false);
  const [catalogReady, setCatalogReady] = useState(false);
  useEffect(() => {
    if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) {
      setCatalogReady(true);
      return;
    }
    let active = true;
    void import('../../lib/supabase').then(({ supabase }) => {
      if (!supabase) return;
      return supabase.from('products').select('id').eq('status', 'published').limit(1).then(({ data, error }) => {
        if (error) throw new Error(error.message);
        if (active && data?.length) setUseCmsCatalog(true);
      });
    }).catch((error: unknown) => console.error('Published catalogue check failed:', error))
      .finally(() => { if (active) setCatalogReady(true); });
    return () => { active = false; };
  }, []);

  // Track current image index for each collection
  const [imageIndex, setImageIndex] = useState(Array(collections.length).fill(0));

  if (!catalogReady) return <main className="public-cms-catalog"><p className="eyebrow">KRISHNA ENTERPRISES</p><h1>Loading our collections</h1></main>;
  if (useCmsCatalog) return <CmsCollectionsLanding onClose={() => setUseCmsCatalog(false)} />;

  return (
    <div className="legacy-page pt-20">

      {/* HERO */}
      <section className="relative py-32 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#1A1A1A] to-[#0D0D0D]" />
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[#D4AF37]/5 rounded-full blur-[150px]" />

        <div className="max-w-[1200px] mx-auto px-6 md:px-20 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <p className="text-[#D4AF37] text-sm tracking-[0.3em] uppercase mb-6">
              DISCOVER OUR COLLECTIONS
            </p>

            <h1
              className="text-[48px] md:text-[72px] leading-[1.1] mb-6 font-bold text-white"
              style={{ fontFamily: "Playfair Display, serif" }}
            >
              Curated Excellence in <br />
              <span className="text-[#D4AF37]">Every Collection</span>
            </h1>

            <p className="text-[#BFBFBF] text-[16px] md:text-[18px] max-w-[700px] mx-auto">
              Premium carpets, flooring, and decking solutions crafted with precision and elegance.
            </p>
          </motion.div>
        </div>
      </section>

      {/* COLLECTION LIST */}
      <section className="py-20 bg-[#0D0D0D]">
        <div className="max-w-[1200px] mx-auto px-6 md:px-20 space-y-24">
          {collections.map((collection, index) => {
            const images = collection.images || [];
            const activeImage = images[imageIndex[index]] || images[0];

            return (
              <motion.article
                key={collection.id}
                id={`collection-${collection.id}`}
                initial={{ opacity: 0, y: 60 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7 }}
                viewport={{ once: true }}
                className={`grid md:grid-cols-2 gap-12 md:gap-20 items-center ${index % 2 ? "md:grid-flow-dense" : ""}`}
              >
                {/* IMAGE */}
                <div className={`relative group ${index % 2 ? "md:col-start-2" : ""}`}>
                  <motion.img
                    src={activeImage}
                    alt={collection.name}
                    className="rounded-2xl w-full h-[550px] object-cover cursor-pointer"
                    whileHover={{ scale: 1.05 }}
                    transition={{ duration: 0.5 }}
                  />

                  {/* Dots */}
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-10">
                    {images.map((_, i) => (
                      <div
                        key={i}
                        className={`w-2 h-2 rounded-full transition cursor-pointer ${
                          imageIndex[index] === i ? "bg-[#D4AF37]" : "bg-white/40"
                        }`}
                        onMouseEnter={() => {
                          const copy = [...imageIndex];
                          copy[index] = i;
                          setImageIndex(copy);
                        }}
                      />
                    ))}
                  </div>

                  {/* Border */}
                  <div className="absolute -bottom-4 -right-4 w-full h-full border border-[#D4AF37]/20 rounded-2xl -z-10"></div>
                </div>

                {/* CONTENT */}
                <div className={index % 2 ? "md:col-start-1 md:row-start-1" : ""}>
                  {/* CATEGORY */}
                  <span className="text-xs tracking-widest text-[#D4AF37] uppercase">
                    {collection.category}
                  </span>

                  <h2
                    className="text-[32px] md:text-[48px] mb-5 text-white font-semibold"
                    style={{ fontFamily: "Playfair Display, serif" }}
                  >
                    {collection.name}
                  </h2>

                  <p className="text-[#BFBFBF] mb-6 leading-relaxed">
                    {collection.description}
                  </p>

                  {/* FEATURES */}
                  {collection.features?.length > 0 && (
                    <div className="mb-6 space-y-2">
                      {collection.features.map((feature, i) => (
                        <div key={i} className="flex items-center gap-3">
                          <Check className="w-4 h-4 text-[#D4AF37]" />
                          <span className="text-[#BFBFBF] text-sm">{feature}</span>
                        </div>
                      ))}
                    </div>
                  )}

                 

                  {/* BUTTONS */}
    <div className="flex gap-4 flex-wrap">

  {/* Request Samples */}
  <button
    onClick={() => {
      const phone = "919319106111";

      const message = encodeURIComponent(
        `Hi, I'm interested in ${collection.name}.
I would like to request samples. Please share details.`
      );

      window.open(`https://wa.me/${phone}?text=${message}`, "_blank");
    }}
    className="group bg-[#D4AF37] text-black px-6 py-3 rounded-lg font-medium transition-all duration-300 hover:scale-105 hover:shadow-[0_10px_30px_rgba(212,175,55,0.3)]"
  >
    <span className="flex items-center gap-2">
      Request Samples
      <span className="opacity-70 group-hover:translate-x-1 transition">→</span>
    </span>
  </button>

  {/* Get Best Price */}
  <button
    onClick={() => {
      const phone = "919319106111";

      const message = encodeURIComponent(
        `Hi, I'm interested in ${collection.name}.
Please share the best price and available offers.`
      );

      window.open(`https://wa.me/${phone}?text=${message}`, "_blank");
    }}
    className="group border border-[#D4AF37] text-[#D4AF37] px-6 py-3 rounded-lg font-medium transition-all duration-300 hover:bg-[#D4AF37] hover:text-black hover:scale-105"
  >
    <span className="flex items-center gap-2">
      Get Best Price
      <span className="opacity-70 group-hover:translate-x-1 transition">→</span>
    </span>
  </button>

  {collection.category === "Carpet" && (
    <Link
      to={`/visualize?carpet=${collection.id}`}
      className="group border border-[#D4AF37] text-[#D4AF37] px-6 py-3 rounded-lg font-medium transition-all duration-300 hover:bg-[#D4AF37] hover:text-black hover:scale-105 inline-flex items-center"
    >
      <span className="flex items-center gap-2">
        Try in Your Room
        <span className="opacity-70 group-hover:translate-x-1 transition">→</span>
      </span>
    </Link>
  )}

</div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-[#1A1A1A] text-center">
        <h2 className="text-[36px] md:text-[48px] text-white mb-4">
          Customize My Flooring
        </h2>

        <p className="text-[#BFBFBF] mb-8">
          Our experts will guide you to the perfect flooring solution.
        </p>

        <Link
          to="/contact"
          className="bg-[#D4AF37] text-black px-10 py-4 rounded-lg font-medium hover:scale-105 hover:shadow-lg transition"
        >
          Contact Us
        </Link>
      </section>
    </div>
  );
}