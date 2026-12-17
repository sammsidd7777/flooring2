import { ArrowUpRight, MessageCircle } from 'lucide-react';
import { Link } from 'react-router';
import type { CarpetItem } from '../../../data/carpetCatalog';
import { createWhatsAppLink } from '../../../config/businessContact';

interface AssistantProductCardProps {
  product: CarpetItem;
}

export function AssistantProductCard({ product }: AssistantProductCardProps) {
  const whatsappLink = createWhatsAppLink(
    `Hello Krishna Enterprises, I would like to know more about ${product.name}.`,
    product,
  );

  return (
    <article className="assistant-product">
      <img
        className="assistant-product__image"
        src={product.images[0]}
        alt={product.name}
        loading="lazy"
        decoding="async"
      />
      <div className="assistant-product__details">
        <p className="assistant-product__category">{product.spaceCategories[0]}</p>
        <h4>{product.name}</h4>
        {product.priceRange && <p className="assistant-product__price">{product.priceRange}</p>}
        <p className="assistant-product__description">{product.description}</p>
        <div className="assistant-product__actions">
          <Link to={`/collections#collection-${product.id}`} className="assistant-product__link">
            Explore collection <ArrowUpRight size={14} />
          </Link>
          {whatsappLink && (
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="assistant-product__enquire"
              aria-label={`Ask about ${product.name} on WhatsApp`}
            >
              <MessageCircle size={15} />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
