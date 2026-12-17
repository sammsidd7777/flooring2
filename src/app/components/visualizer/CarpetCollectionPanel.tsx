import { Check } from 'lucide-react';
import {
  CARPET_CATEGORIES,
  type CarpetItem,
  type CarpetSpaceCategory,
} from '../../../data/carpetCatalog';

interface CarpetCollectionPanelProps {
  carpets: CarpetItem[];
  activeCategory: CarpetSpaceCategory;
  onCategoryChange: (category: CarpetSpaceCategory) => void;
  selectedCarpetId: number;
  selectedVariantIndex: number;
  onSelectCarpet: (carpet: CarpetItem, variantIndex?: number) => void;
}

export function CarpetCollectionPanel({
  carpets,
  activeCategory,
  onCategoryChange,
  selectedCarpetId,
  selectedVariantIndex,
  onSelectCarpet,
}: CarpetCollectionPanelProps) {
  const filteredCarpets =
    activeCategory === 'All Carpets'
      ? carpets
      : carpets.filter((item) => item.spaceCategories.includes(activeCategory));

  return (
    <aside className="viz-collection-panel" aria-label="Krishna Enterprises carpet collection">
      <div className="viz-collection-panel__header">
        <div>
          <p className="eyebrow">Step 02 · Carpet Collection</p>
          <h2>Select a Carpet</h2>
        </div>
        <span className="viz-collection-panel__count">
          {filteredCarpets.length} {filteredCarpets.length === 1 ? 'design' : 'designs'}
        </span>
      </div>

      {/* Category Filters */}
      <div className="viz-category-filters" role="group" aria-label="Filter carpets by category">
        {CARPET_CATEGORIES.map((category) => (
          <button
            key={category}
            type="button"
            className={`viz-filter-pill${activeCategory === category ? ' is-active' : ''}`}
            onClick={() => onCategoryChange(category)}
            aria-pressed={activeCategory === category}
          >
            {category}
          </button>
        ))}
      </div>

      {/* Carpet Cards (Vertical list on desktop, horizontal scroll rail on mobile) */}
      <div className="viz-carpet-list" role="listbox" aria-label="Available carpets">
        {filteredCarpets.map((carpet) => {
          const isSelected = carpet.id === selectedCarpetId;
          const activeImgIdx = isSelected
            ? Math.min(selectedVariantIndex, carpet.images.length - 1)
            : 0;
          const thumbSrc = carpet.images[activeImgIdx] ?? carpet.images[0];

          return (
            <article
              key={carpet.id}
              className={`viz-carpet-card${isSelected ? ' is-selected' : ''}`}
            >
              <button
                type="button"
                className="viz-carpet-card__main"
                onClick={() => onSelectCarpet(carpet, isSelected ? activeImgIdx : 0)}
                aria-selected={isSelected}
                role="option"
              >
                <div className="viz-carpet-card__thumb">
                  <img src={thumbSrc} alt={carpet.name} loading="lazy" decoding="async" />
                  {isSelected && (
                    <span className="viz-carpet-card__badge" aria-hidden="true">
                      <Check size={12} />
                    </span>
                  )}
                </div>

                <div className="viz-carpet-card__body">
                  <div className="viz-carpet-card__meta">
                    <span>{carpet.spaceCategories[0]}</span>
                    {carpet.priceRange && <strong>{carpet.priceRange}</strong>}
                  </div>
                  <h3>{carpet.name}</h3>
                  <p>{carpet.description}</p>
                </div>
              </button>

              {/* Design / Finish Swatches from local product images */}
              {carpet.images.length > 1 && (
                <div className="viz-carpet-swatches" aria-label={`${carpet.name} pattern variants`}>
                  <span>Variants:</span>
                  <div className="viz-carpet-swatches__list">
                    {carpet.images.map((imgSrc, idx) => {
                      const variantActive = isSelected && activeImgIdx === idx;
                      return (
                        <button
                          key={imgSrc}
                          type="button"
                          className={`viz-swatch-btn${variantActive ? ' is-active' : ''}`}
                          onClick={() => onSelectCarpet(carpet, idx)}
                          aria-label={`Select ${carpet.name} finish ${idx + 1}`}
                          aria-pressed={variantActive}
                        >
                          <img src={imgSrc} alt="" loading="lazy" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </aside>
  );
}
