import { motion } from 'motion/react';
import { Hammer, Ruler, Sparkles, Users, Clock, Shield, ArrowRight } from 'lucide-react';

export function ServicesPage() {
const services = [
  {
    icon: Ruler,
    title: 'Customization & Design Support',
    description: 'We offer tailored solutions to match every space’s design, functionality, and budget, ensuring the perfect selection for each project.',
    features: [
      'Site-based product selection as per interior theme',
      'Custom sizing, patterns & material recommendations',
      'Coordination with architects & designers',
      'Budget-oriented planning without compromising quality'
    ],
    image: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80',
    tag: 'Residential • Commercial • Hospitality • Events'
  },
  {
    icon: Clock,
    title: 'Site Inspection & Measurement',
    description: 'Accurate site evaluation and measurements to ensure flawless planning and execution without material wastage or delays.',
    features: [
      'On-site inspection & space analysis',
      'Precise measurements for perfect fitting',
      'Surface condition assessment',
      'Technical guidance on material suitability'
    ],
    image: 'https://images.unsplash.com/photo-1581092580497-e0d23cbdf1dc?auto=format&fit=crop&w=1200&q=80',
    tag: 'Residential • Commercial • Hospitality • Events'
  },
  {
    icon: Users,
    title: 'Supply & Logistics Management',
    description: 'Efficient handling of material sourcing, transportation, and timely delivery to ensure smooth project execution.',
    features: [
      'Reliable sourcing of premium materials',
      'Safe packaging & transportation',
      'On-time delivery as per schedule',
      'Support for bulk & urgent requirements'
    ],
    image: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1200&q=80',
    tag: 'Residential • Commercial • Hospitality • Events'
  },
  {
    icon: Hammer,
    title: 'Expert Installation & Execution',
    description: 'Professional installation services ensuring durability, precision, and long-term performance.',
    features: [
      'Skilled labor for precise installation',
      'Advanced tools & modern techniques',
      'Surface preparation & finishing work',
      'Timely completion with quality assurance'
    ],
    image: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1200&q=80',
    tag: 'Residential • Commercial • Hospitality • Events'
  }
];

  const process = [
    { step: '01', title: 'Client Inquiry & Consultation', description: 'We initiate via WhatsApp to understand your needs and schedule precise site measurements' },
    { step: '02', title: 'Design & Sample Approval', description: 'Detailed designs and samples are created for your review and approval before production begins.' },
    { step: '03', title: 'Production & Remote Delivery', description: 'High-quality materials are sourced, manufactured, and delivered securely at actual transport cost.' },
    { step: '04', title: 'On-Site Installation', description: 'Our service team handles complete installation, final checks, and handover.' }
  ];

  return (
    <div className="legacy-page pt-20">

      {/* Hero Section */}
      <section className="relative py-20 md:py-32 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#1A1A1A] to-[#0D0D0D]"></div>
        <div className="absolute top-0 left-0 w-[300px] md:w-[600px] h-[300px] md:h-[600px] bg-[#D4AF37]/5 rounded-full blur-[150px]"></div>

        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 lg:px-20 relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="text-center">
            <p className="text-[#D4AF37] text-xs sm:text-sm tracking-[0.3em] uppercase mb-4 sm:mb-6">
              OUR SERVICES
            </p>

            <h1
              className="text-[36px] sm:text-[48px] md:text-[64px] lg:text-[72px] leading-[1.1] mb-4 sm:mb-6"
              style={{ fontFamily: 'Playfair Display, serif', color: '#FFFFFF', fontWeight: 700 }}
            >
              Comprehensive Flooring<br />
              <span className="text-[#D4AF37]">Solutions</span>
            </h1>

            <p className="text-[#BFBFBF] text-[15px] sm:text-[16px] md:text-[18px] max-w-[700px] mx-auto leading-relaxed">
              From initial consultation to ongoing maintenance, we provide end-to-end services that ensure your floors remain beautiful for years to come.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Services Grid */}
      <section className="py-16 md:py-20 bg-[#0D0D0D]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 lg:px-20">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 md:gap-12">
            {services.map((service, index) => (
              <motion.div key={index} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: index * 0.1 }} viewport={{ once: true }}
                className="bg-[#1A1A1A] rounded-2xl overflow-hidden group hover:shadow-[0_20px_60px_rgba(212,175,55,0.1)] transition-all duration-500 border border-transparent hover:border-[#D4AF37]/20">

                <div className="relative h-52 sm:h-64 overflow-hidden">
                  <img src={service.image} alt={service.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A1A] to-transparent"></div>

                  <div className="absolute top-4 sm:top-6 right-4 sm:right-6 bg-[#D4AF37]/10 backdrop-blur-sm p-3 sm:p-4 rounded-xl border border-[#D4AF37]/20">
                    <service.icon className="w-5 h-5 sm:w-6 sm:h-6 text-[#D4AF37]" />
                  </div>
                </div>

                <div className="p-5 sm:p-6 md:p-8">
                  <h3 className="text-[22px] sm:text-[26px] md:text-[32px] mb-3 sm:mb-4"
                    style={{ fontFamily: 'Playfair Display, serif', color: '#FFFFFF', fontWeight: 600 }}>
                    {service.title}
                  </h3>

                  <p className="text-[#BFBFBF] text-[14px] sm:text-[15px] leading-relaxed mb-4 sm:mb-6">
                    {service.description}
                  </p>

                  <ul className="space-y-2 mb-4 sm:mb-6">
                    {service.features.map((feature, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-[#BFBFBF] text-[13px] sm:text-[14px]">
                        <div className="w-1 h-1 bg-[#D4AF37] rounded-full"></div>
                        {feature}
                      </li>
                    ))}
                  </ul>

                  <a
                    href={`https://wa.me/919319106111?text=${encodeURIComponent(`Hi, I'm interested in ${service.title}. Please share more details.`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#D4AF37] text-sm font-medium inline-flex items-center gap-2 group-hover:gap-3 transition-all duration-300"
                  >
                    Learn More
                    <ArrowRight className="w-4 h-4" />
                  </a>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Process Section */}
      <section className="py-20 md:py-24 bg-[#1A1A1A] relative overflow-hidden">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 lg:px-20">
          <motion.div className="text-center mb-12 md:mb-16">
            <p className="text-[#D4AF37] text-sm tracking-[0.3em] uppercase mb-4">OUR PROCESS</p>

            <h2 className="text-[32px] sm:text-[40px] md:text-[48px] lg:text-[56px]"
              style={{ fontFamily: 'Playfair Display, serif', color: '#FFFFFF', fontWeight: 600 }}>
              How We Work
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {process.map((item, index) => (
              <div key={index} className="text-center">
                <span className="text-[40px] sm:text-[56px] md:text-[72px] text-[#D4AF37]/20">
                  {item.step}
                </span>
                <h3 className="text-white text-lg mt-3">{item.title}</h3>
                <p className="text-[#BFBFBF] text-sm">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
     <section className="py-16 md:py-20 bg-[#0D0D0D]">
  <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 lg:px-20">

    {/* Heading */}
    <div className="text-center mb-12">
      <p className="text-[#D4AF37] text-xs tracking-[0.3em] uppercase mb-3">
        WHY CHOOSE US
      </p>

      <h2
        className="text-[30px] sm:text-[40px] md:text-[48px] text-white font-semibold"
        style={{ fontFamily: 'Playfair Display, serif' }}
      >
        Built on Trust & Quality
      </h2>
    </div>

    {/* Cards */}
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12">

      {/* 1 */}
      <div className="text-center group">
        <div className="w-16 h-16 mx-auto mb-5 flex items-center justify-center rounded-full bg-[#D4AF37]/10 border border-[#D4AF37]/20 group-hover:bg-[#D4AF37]/20 transition">
          <Shield className="text-[#D4AF37]" size={28} />
        </div>

        <h3 className="text-white text-lg mb-2">Premium Quality</h3>

        <p className="text-[#BFBFBF] text-sm max-w-xs mx-auto">
          We use only high-grade materials ensuring durability, performance, and long-lasting elegance.
        </p>
      </div>

      {/* 2 */}
      <div className="text-center group">
        <div className="w-16 h-16 mx-auto mb-5 flex items-center justify-center rounded-full bg-[#D4AF37]/10 border border-[#D4AF37]/20 group-hover:bg-[#D4AF37]/20 transition">
          <Users className="text-[#D4AF37]" size={28} />
        </div>

        <h3 className="text-white text-lg mb-2">Expert Craftsmanship</h3>

        <p className="text-[#BFBFBF] text-sm max-w-xs mx-auto">
          Our experienced professionals ensure precise installation with attention to every detail.
        </p>
      </div>

      {/* 3 */}
      <div className="text-center group">
        <div className="w-16 h-16 mx-auto mb-5 flex items-center justify-center rounded-full bg-[#D4AF37]/10 border border-[#D4AF37]/20 group-hover:bg-[#D4AF37]/20 transition">
          <Clock className="text-[#D4AF37]" size={28} />
        </div>

        <h3 className="text-white text-lg mb-2">On-Time Delivery</h3>

        <p className="text-[#BFBFBF] text-sm max-w-xs mx-auto">
          We value your time and ensure every project is completed within the promised schedule.
        </p>
      </div>

    </div>
  </div>
</section>

    </div>
  );
}