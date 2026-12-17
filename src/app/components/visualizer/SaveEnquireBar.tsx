import { ArrowRight, ArrowUpRight, Download, MessageCircle, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router';
import type { CarpetItem } from '../../../data/carpetCatalog';
import type { CarpetRenderParams } from '../../../utils/perspectiveEngine';

interface SaveEnquireBarProps {
  hasRoom: boolean;
  selectedCarpet: CarpetItem;
  selectedVariantIndex: number;
  renderParams: CarpetRenderParams;
  onDownloadPreview: () => void;
  isDownloading: boolean;
}

const WHATSAPP_NUMBER = '919319106111';

export function SaveEnquireBar({
  hasRoom,
  selectedCarpet,
  selectedVariantIndex,
  renderParams,
  onDownloadPreview,
  isDownloading,
}: SaveEnquireBarProps) {
  const fitLabel = renderParams.fitMode === 'wall-to-wall' ? 'Wall-to-Wall Fit' : 'Area Rug Placement';
  const variantLabel = `Finish ${selectedVariantIndex + 1} of ${selectedCarpet.images.length}`;

  const buildWhatsAppHref = () => {
    const lines = [
      'Hello Krishna Enterprises,',
      `I previewed "${selectedCarpet.name}" (${selectedCarpet.spaceCategories[0]}) in the Room Carpet Visualizer.`,
      `Design variant: ${variantLabel}`,
      selectedCarpet.priceRange ? `Listed range: ${selectedCarpet.priceRange}` : '',
      `Preview setup: ${fitLabel}, Pattern scale ${renderParams.textureScale.toFixed(2)}x, Rotation ${renderParams.rotationDeg}°.`,
      hasRoom
        ? 'I have saved my room preview and can attach it here for your recommendation and estimate.'
        : 'Please share pricing, sample availability, and installation details.',
    ].filter(Boolean);

    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  return (
    <section className="viz-save-bar" aria-label="Save preview and enquire">
      <div className="viz-save-bar__info">
        <p className="eyebrow">Step 06 · Save &amp; Enquire</p>
        <h3>{selectedCarpet.name}</h3>
        <p className="viz-save-bar__meta">
          <span>{selectedCarpet.spaceCategories.join(' · ')}</span>
          {selectedCarpet.priceRange && <span> · {selectedCarpet.priceRange}</span>}
          <span> · {variantLabel}</span>
        </p>
        <p className="viz-save-bar__privacy">
          <ShieldCheck size={14} />
          <span>Your room photo stays private on your device. Download the preview to share it yourself.</span>
        </p>
      </div>

      <div className="viz-save-bar__actions">
        <Link to="/collections" className="button viz-btn-outline">
          Explore Carpet <ArrowRight size={15} />
        </Link>
        <button
          type="button"
          className="button viz-btn-outline"
          onClick={onDownloadPreview}
          disabled={!hasRoom || isDownloading}
        >
          <Download size={16} />
          {isDownloading ? 'Preparing PNG…' : 'Download Preview'}
        </button>

        <a
          className="button button--dark"
          href={buildWhatsAppHref()}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MessageCircle size={16} />
          Enquire on WhatsApp
          <ArrowUpRight size={15} />
        </a>
      </div>
    </section>
  );
}
