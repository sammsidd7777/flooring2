import { motion } from 'motion/react';
import { Award, Heart, Users, Target, Hammer, Clock, Palette } from 'lucide-react';

export function AboutPage() {
  const values = [
    {
      icon: Award,
      title: 'Quality',
      description: 'We deliver superior materials and finishes that ensure long-lasting performance and elegance in every project..'
    },
    {
      icon: Hammer,
      title: 'Craftsmanship',
      description: ' Every flooring solution is installed with precision and attention to detail by skilled professionals.s'
    },
    {
      icon: Clock,
      title: 'Commitment',
      description: 'We are committed to timely delivery, consistent quality, and complete customer satisfaction in every project'
    },
    {
      icon: Palette ,
      title: 'Customization',
      description: 'Every space is unique — we tailor designs, textures, and finishes to match your exact vision.'
    }
  ];

  return (
    <div className="legacy-page pt-20">
      {/* Hero Section */}
      <section className="relative py-32 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#1A1A1A] to-[#0D0D0D]"></div>
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[#D4AF37]/5 rounded-full blur-[150px]"></div>

        <div className="max-w-[1200px] mx-auto px-6 md:px-20 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <p className="text-[#D4AF37] text-sm tracking-[0.3em] uppercase mb-6">
              ABOUT US
            </p>
            <h1 
              className="text-[72px] leading-[1.1] mb-6"
              style={{ fontFamily: 'Playfair Display, serif', color: '#FFFFFF', fontWeight: 700 }}
            >
              About <br />
              <span className="text-[#D4AF37]">Krishna Enterprises</span>
            </h1>
            <p className="text-[#BFBFBF] text-[18px] max-w-[700px] mx-auto leading-relaxed">
              At Krishna Enterprises, we believe that every space deserves quality, precision, and a finish that truly stands out. Backed by hands-on industry experience since 1st February 2010, our work reflects a deep understanding of materials, craftsmanship, and on-ground execution.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Story Section */}
      <section className="py-20 bg-[#0D0D0D]">
        <div className="max-w-[1200px] mx-auto px-6 md:px-20">
          <div className="grid md:grid-cols-2 gap-20 items-center">
            
            {/* Image */}
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
              viewport={{ once: true }}
              className="relative"
            >
              <div className="relative overflow-hidden rounded-2xl">
                <img 
                  src="https://images.unsplash.com/photo-1687180498602-5a1046defaa4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxluxury%20showroom%20interior%7Cfilt" 
                  alt="Krishna Enterprises Showroom"
                  className="w-full h-[600px] object-cover"
                />
              </div>
              <div className="absolute -bottom-6 -right-6 w-full h-full border-2 border-[#D4AF37]/20 rounded-2xl -z-10"></div>
            </motion.div>

            {/* Content */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
              viewport={{ once: true }}
            >
              <p className="text-[#D4AF37] text-xs tracking-[0.2em] uppercase mb-4">
                OUR STORY
              </p>
              <h2 
                className="text-[48px] leading-[1.1] mb-6"
                style={{ fontFamily: 'Playfair Display, serif', color: '#FFFFFF', fontWeight: 600 }}
              >
                Crafting Floors <br />That Last
              </h2>
              <div className="space-y-4 text-[#BFBFBF] text-[16px] leading-[1.8]">
                <p>
                  We specialize in flooring and interior solutions that are not only visually appealing but also built to last. From the initial consultation to the final installation, every step is handled with careful planning, attention to detail, and a commitment to delivering the best results.
                </p>
                <p>
                  What sets us apart is our focus on reliability and client satisfaction. We value clear communication, understand specific requirements, and ensure that every project is completed within the promised timeline—without compromising on quality.
                </p>
                <p>
                  Over the years, our approach has remained consistent: honest work, professional execution, and building long-term relationships through trust and performance. At Krishna Enterprises, we don’t just complete projects—we deliver results that speak for themselves.
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-24 bg-[#1A1A1A] relative overflow-hidden">
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-0 left-1/4 w-px h-full bg-[#D4AF37]"></div>
          <div className="absolute top-0 right-1/4 w-px h-full bg-[#D4AF37]"></div>
        </div>

        <div className="max-w-[1200px] mx-auto px-6 md:px-20 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <p className="text-[#D4AF37] text-sm tracking-[0.3em] uppercase mb-4">
              OUR VALUES
            </p>
            <h2 
              className="text-[56px] leading-[1.1]"
              style={{ fontFamily: 'Playfair Display, serif', color: '#FFFFFF', fontWeight: 600 }}
            >
              What Drives Us
            </h2>
          </motion.div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {values.map((value, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="text-center group"
              >
                <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-[#D4AF37]/10 mb-6 group-hover:bg-[#D4AF37]/20 transition-all duration-300">
                  <value.icon className="w-10 h-10 text-[#D4AF37]" />
                </div>
                <h3 className="text-[#FFFFFF] text-[22px] mb-3" style={{ fontFamily: 'Playfair Display, serif', fontWeight: 600 }}>
                  {value.title}
                </h3>
                <p className="text-[#BFBFBF] text-[14px] leading-relaxed">
                  {value.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}