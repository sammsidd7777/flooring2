import { motion } from 'motion/react';
import { Home, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <div className="legacy-page min-h-screen flex items-center justify-center bg-[#0D0D0D] relative overflow-hidden">
      {/* Decorative background */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-[#D4AF37]/5 rounded-full blur-[150px]"></div>
      
      <div className="max-w-[800px] mx-auto px-20 text-center relative z-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8 }}
        >
          {/* 404 Number */}
          <motion.h1 
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-[180px] leading-none mb-6 text-[#D4AF37]/20"
            style={{ fontFamily: 'Playfair Display, serif', fontWeight: 700 }}
          >
            404
          </motion.h1>

          {/* Title */}
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="text-[48px] leading-[1.1] mb-6"
            style={{ fontFamily: 'Playfair Display, serif', color: '#FFFFFF', fontWeight: 600 }}
          >
            Page Not Found
          </motion.h2>

          {/* Description */}
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="text-[#BFBFBF] text-[18px] mb-12 leading-relaxed"
          >
            We couldn't find the page you're looking for. It may have been moved or no longer exists.
          </motion.p>

          {/* Buttons */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="flex gap-4 justify-center"
          >
            <Link 
              to="/"
              className="bg-[#D4AF37] text-[#0D0D0D] px-10 py-4 rounded-lg hover:bg-[#E5C158] hover:shadow-[0_10px_40px_rgba(212,175,55,0.4)] transition-all duration-300 font-medium inline-flex items-center gap-2 group"
            >
              <Home className="w-5 h-5" />
              Back to Home
            </Link>
            <button 
              onClick={() => window.history.back()}
              className="bg-transparent border-2 border-[#D4AF37] text-[#D4AF37] px-10 py-4 rounded-lg hover:bg-[#D4AF37] hover:text-[#0D0D0D] hover:shadow-[0_10px_40px_rgba(212,175,55,0.3)] transition-all duration-300 font-medium inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-5 h-5" />
              Go Back
            </button>
          </motion.div>

          {/* Decorative lines */}
          <div className="mt-16 flex items-center justify-center gap-4">
            <div className="w-20 h-px bg-gradient-to-r from-transparent to-[#D4AF37]/30"></div>
            <div className="w-2 h-2 bg-[#D4AF37] rounded-full"></div>
            <div className="w-20 h-px bg-gradient-to-l from-transparent to-[#D4AF37]/30"></div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
