const configuredWhatsAppNumber = import.meta.env.VITE_WHATSAPP_NUMBER?.replace(/\D/g, '');

export const businessContact = {
  whatsappNumber: configuredWhatsAppNumber || '919319106111',
  phone: import.meta.env.VITE_BUSINESS_PHONE || '+919625852201',
  email: import.meta.env.VITE_BUSINESS_EMAIL || 'jhakrishna2711@gmail.com',
};

export function createWhatsAppLink(message: string, product?: { id: number; name: string }) {
  if (!businessContact.whatsappNumber) return undefined;

  const productContext = product
    ? `\nProduct: ${product.name}\nProduct link: ${window.location.origin}/collections#collection-${product.id}`
    : '';
  const text = `${message}${productContext}`;

  return `https://wa.me/${businessContact.whatsappNumber}?text=${encodeURIComponent(text)}`;
}
