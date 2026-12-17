import { motion } from 'motion/react';
import { Send } from 'lucide-react';
import emailjs from '@emailjs/browser';
import { useRef } from 'react';

export function ContactPage() {
  const form = useRef();

  const sendEmail = (e) => {
    e.preventDefault();

    emailjs.sendForm(
      'service_bbgkeof',   // Replace with your service ID
      'template_sfjkfd8',  // Replace with your template ID
      form.current,
      '_yVWJSMCtUz0hj_cw'  // Replace with your public key
    )
    .then(() => {
      alert("✅ Message Sent Successfully!");
      form.current.reset(); // clear form
    })
    .catch(() => {
      alert("❌ Failed to send message");
    });
  };

  return (
    <div className="legacy-page pt-20">

      {/* Hero Section */}
      <section className="relative py-32 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#1A1A1A] to-[#0D0D0D]"></div>
        <div className="absolute top-0 left-0 w-[600px] h-[600px] bg-[#D4AF37]/5 rounded-full blur-[150px]"></div>

        <div className="max-w-[1200px] mx-auto px-6 md:px-20 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <p className="text-[#D4AF37] text-sm tracking-[0.3em] uppercase mb-6">
              GET IN TOUCH
            </p>
            <h1 className="text-[48px] md:text-[72px] leading-[1.1] mb-6 font-bold text-white">
              Let's Create Something <br />
              <span className="text-[#D4AF37]">Extraordinary</span>
            </h1>
            <p className="text-[#BFBFBF] text-[16px] md:text-[18px] max-w-[700px] mx-auto leading-relaxed">
              Whether you're planning a new project or need expert advice, our team is here to help.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Contact Section */}
      <section className="py-20 bg-[#0D0D0D]">
        <div className="max-w-[1200px] mx-auto px-6 md:px-20">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-16">

            {/* Contact Info */}
            <div className="lg:col-span-2 space-y-8 text-white">
              <h2 className="text-3xl font-semibold">Contact Information</h2>
              <p className="text-[#BFBFBF] flex items-center gap-2">📍 G/F, House No. I Ii-311/8, Sangam Vihar, New Delhi - 110062</p>
              <p className="text-[#BFBFBF] flex items-center gap-2">📞 +91 9319106111</p>
              <p className="text-[#BFBFBF] flex items-center gap-2">✉ jhakrishna2711@gmail.com</p>
              <p className="text-[#BFBFBF] flex items-center gap-2">🕒 Mon - Sat: 9AM - 6PM</p>
 {/* WhatsApp Button */}
          <button
            onClick={() =>
              window.open(
                "https://wa.me/919319106111?text=My Requirements ...",
                "_blank"
              )
            }
            className="bg-[#D4AF37] text-[#0D0D0D] px-6 py-2 rounded-lg hover:bg-[#E5C158] hover:shadow-[0_0_20px_rgba(212,175,55,0.3)] transition-all duration-300 font-medium"
          >
            Chat on WhatsApp
          </button>
            </div>


            {/* Contact Form */}
            <div className="lg:col-span-3">
              <div className="bg-[#1A1A1A] p-8 md:p-10 rounded-2xl border border-[#D4AF37]/10">
                <h2 className="text-2xl text-white mb-6">Send Us a Message</h2>

                <form ref={form} onSubmit={sendEmail} className="space-y-6">
                  <input
                    type="text"
                    name="user_name"
                    placeholder="Your Name"
                    required
                    className="w-full p-3 rounded bg-black text-white"
                  />
                  <input
                    type="email"
                    name="user_email"
                    placeholder="Your Email"
                    required
                    className="w-full p-3 rounded bg-black text-white"
                  />
                  <input
                    type="tel"
                    name="user_phone"
                    placeholder="Phone Number"
                    className="w-full p-3 rounded bg-black text-white"
                  />
                  <select
                    name="subject"
                    required
                    className="w-full p-3 rounded bg-black text-white"
                  >
                    <option value="">Select Subject</option>
                    <option value="quote">Request Quote</option>
                    <option value="installation">Installation</option>
                    <option value="support">Support</option>
                  </select>
                  <textarea
                    name="message"
                    placeholder="Your Message"
                    rows="5"
                    required
                    className="w-full p-3 rounded bg-black text-white"
                  ></textarea>

                  <button
                    type="submit"
                    className="w-full bg-[#D4AF37] text-black py-3 rounded flex justify-center items-center gap-2 hover:bg-[#E5C158] transition-all duration-300 font-medium"
                  >
                    Send Message <Send size={16} />
                  </button>
                </form>
              </div>
            </div>

          </div>
        </div>
      </section>
    </div>
  );
}