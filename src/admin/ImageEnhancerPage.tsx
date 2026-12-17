import { useEffect, useRef, useState, type DragEvent, type ChangeEvent } from 'react';
import { Download, ImagePlus, LoaderCircle, Save, Sparkles, Upload } from 'lucide-react';
import { PageHeading } from './AdminComponents';
import { formatFileSize, uploadCloudinaryImage, uploadCloudinaryUrl, validateImage } from './cloudinary';
import { deleteCloudinaryAsset, listMedia, replaceMediaAsset, saveMediaAssets } from './repository';
import type { CloudAsset, CmsMedia } from './types';
import { requireSupabase } from '../lib/supabase';

type Quality = 'standard' | 'high' | 'ultra';
interface EnhancementSettings {
  quality: Quality;
  scale: 2 | 4;
  noiseReduction: number;
  sharpening: number;
  blurReduction: number;
  colourCorrection: boolean;
}

const initialSettings: EnhancementSettings = {
  quality: 'high',
  scale: 2,
  noiseReduction: 25,
  sharpening: 20,
  blurReduction: 15,
  colourCorrection: false,
};

interface ImageInfo {
  width: number;
  height: number;
}

export function ImageEnhancerPage() {
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [localPreview, setLocalPreview] = useState('');
  const [imageInfo, setImageInfo] = useState<ImageInfo | null>(null);
  const [libraryMedia, setLibraryMedia] = useState<CmsMedia[]>([]);
  const [sourceMedia, setSourceMedia] = useState<CmsMedia | null>(null);
  const [sourceAsset, setSourceAsset] = useState<CloudAsset | null>(null);
  const [enhancedImageUrl, setEnhancedImageUrl] = useState('');
  const [settings, setSettings] = useState(initialSettings);
  const [comparison, setComparison] = useState(50);
  const [progress, setProgress] = useState(0);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    void listMedia().then((items) => {
      if (active) setLibraryMedia(items);
    }).catch((loadError: unknown) => {
      if (active) setError(loadError instanceof Error ? loadError.message : 'Media library could not be loaded.');
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setLocalPreview(url);
    const image = new Image();
    image.onload = () => setImageInfo({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => setError('The selected file could not be decoded as an image.');
    image.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const selectFile = (selected: File | undefined) => {
    if (!selected) return;
    try {
      validateImage(selected);
      setError('');
      setNotice('');
      setSourceMedia(null);
      setSourceAsset(null);
      setEnhancedImageUrl('');
      setFile(selected);
    } catch (validationError) {
      setError(validationError instanceof Error ? validationError.message : 'This image cannot be used.');
    }
  };

  const onFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    selectFile(event.currentTarget.files?.[0]);
    event.currentTarget.value = '';
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    selectFile(event.dataTransfer.files[0]);
  };

  const chooseLibraryImage = (event: ChangeEvent<HTMLSelectElement>) => {
    const selected = libraryMedia.find((item) => item.id === event.target.value) || null;
    setError('');
    setNotice('');
    setFile(null);
    setLocalPreview('');
    setImageInfo(selected ? { width: selected.width, height: selected.height } : null);
    setSourceMedia(selected);
    setSourceAsset(selected ? {
      public_id: selected.public_id,
      secure_url: selected.secure_url,
      format: selected.format,
      width: selected.width,
      height: selected.height,
      bytes: selected.bytes,
      original_filename: selected.original_filename,
    } : null);
    setEnhancedImageUrl('');
  };

  const originalUrl = sourceMedia?.secure_url || sourceAsset?.secure_url || localPreview;
  const originalName = sourceMedia?.original_filename || file?.name || '';
  const originalSize = sourceMedia?.bytes ?? file?.size ?? 0;
  const originalFormat = sourceMedia?.format || file?.type.split('/')[1] || '';

  const enhance = async () => {
    if (!originalUrl) {
      setError('Select an image before starting enhancement.');
      return;
    }
    setIsEnhancing(true);
    setError('');
    setNotice('');
    setProgress(0);
    try {
      let uploadedSource = sourceAsset;
      if (!uploadedSource) {
        if (!file) throw new Error('The selected source image is not available.');
        uploadedSource = await uploadCloudinaryImage(file, setProgress);
        await saveMediaAssets([uploadedSource]);
        const refreshed = await listMedia();
        setLibraryMedia(refreshed);
        setSourceMedia(refreshed.find((item) => item.public_id === uploadedSource?.public_id) || null);
        setSourceAsset(uploadedSource);
      }

      const { data, error: functionError } = await requireSupabase().functions.invoke('image-enhancer', {
        body: { imageUrl: uploadedSource.secure_url, settings },
      });
      if (functionError) {
        if (functionError.context instanceof Response) {
          const response = await functionError.context.json().catch(() => null);
          throw new Error(response?.error || 'Image enhancer could not be reached. Deploy the image-enhancer function and configure a provider.');
        }
        throw new Error(`${functionError.message} Deploy the image-enhancer function and configure a provider.`);
      }
      if (typeof data?.enhancedImageUrl !== 'string' || !data.enhancedImageUrl) {
        throw new Error('The configured AI provider returned no enhanced image. No result was saved.');
      }
      setEnhancedImageUrl(data.enhancedImageUrl);
      setNotice(`Enhancement returned by ${data.provider || 'the configured provider'}. Review the result before saving.`);
    } catch (enhanceError) {
      setError(enhanceError instanceof Error ? enhanceError.message : 'Enhancement failed. No result was fabricated or saved.');
    } finally { setIsEnhancing(false); }
  };

  const saveResult = async (replaceOriginal: boolean) => {
    if (!enhancedImageUrl) return;
    if (replaceOriginal && (!sourceMedia || !window.confirm(`Replace "${sourceMedia.original_filename}" with the enhanced image? The old Cloudinary asset will be deleted.`))) return;
    setIsSaving(true);
    setError('');
    setNotice('');
    try {
      const asset = await uploadCloudinaryUrl(enhancedImageUrl, setProgress);
      if (replaceOriginal && sourceMedia) {
        const oldPublicId = sourceMedia.public_id;
        await replaceMediaAsset(sourceMedia.id, asset);
        await deleteCloudinaryAsset(oldPublicId);
        setNotice('Original media record now points to the enhanced Cloudinary image.');
      } else {
        await saveMediaAssets([asset], { alt_text: sourceMedia?.alt_text || '' });
        setNotice('Enhanced image saved as a new Cloudinary media asset.');
      }
      setSourceAsset(asset);
      setSourceMedia(null);
      setLibraryMedia(await listMedia());
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Enhanced image could not be saved to Cloudinary.');
    } finally { setIsSaving(false); }
  };

  return (
    <section>
      <PageHeading kicker="IMAGE WORKFLOW" title="AI image enhancer" description="Enhance carpet and flooring imagery while reviewing the original alongside the provider result." />
      {error && <div className="admin-alert admin-alert--error" role="alert">{error}</div>}
      {notice && <div className="admin-alert admin-alert--info" role="status">{notice}</div>}
      <div className="admin-card admin-ai-notice"><Sparkles size={17} /><div><strong>Real provider required</strong><p>This page never generates or simulates an enhancement. Deploy the <code>image-enhancer</code> Supabase function and configure a compatible image-enhancement provider before using the enhancement action.</p></div></div>

      <div className="admin-enhancer-layout">
        <div className="admin-enhancer-controls">
          <div className="admin-card admin-enhancer-source">
            <p className="admin-kicker">SOURCE IMAGE</p>
            <div className="admin-dropzone" onDragOver={(event) => event.preventDefault()} onDrop={onDrop} onClick={() => fileInput.current?.click()} role="button" tabIndex={0} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') fileInput.current?.click(); }}>
              {originalUrl ? <img src={originalUrl} alt="Original image preview" width={imageInfo?.width || sourceMedia?.width || 640} height={imageInfo?.height || sourceMedia?.height || 480} /> : <><ImagePlus size={27} /><strong>Drop an image here</strong><span>or choose a file from your device</span></>}
              <input ref={fileInput} className="admin-visually-hidden" type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={onFileInput} onClick={(event) => event.stopPropagation()} />
              {originalUrl && <span className="admin-dropzone__change"><Upload size={13} /> Change source</span>}
            </div>
            <label className="admin-form-label">Or choose from Media Library
              <select className="admin-select" value={sourceMedia?.id || ''} onChange={chooseLibraryImage}>
                <option value="">Select a saved image</option>{libraryMedia.map((item) => <option key={item.id} value={item.id}>{item.title || item.original_filename}</option>)}
              </select>
            </label>
            {originalUrl && <div className="admin-image-facts"><strong>{originalName || 'Selected image'}</strong><span>{imageInfo?.width || sourceMedia?.width || '—'} × {imageInfo?.height || sourceMedia?.height || '—'} px</span><span>{formatFileSize(originalSize)} · {originalFormat.toUpperCase()}</span></div>}
          </div>

          <div className="admin-card admin-enhancer-settings">
            <p className="admin-kicker">PROCESSING OPTIONS</p>
            <label>Quality preset<select className="admin-select" value={settings.quality} onChange={(event) => setSettings({ ...settings, quality: event.target.value as Quality })}><option value="standard">Standard</option><option value="high">High Quality</option><option value="ultra">Ultra HD</option></select></label>
            <fieldset className="admin-scale-choice"><legend>Upscale</legend><label><input type="radio" name="scale" checked={settings.scale === 2} onChange={() => setSettings({ ...settings, scale: 2 })} /> 2×</label><label><input type="radio" name="scale" checked={settings.scale === 4} onChange={() => setSettings({ ...settings, scale: 4 })} /> 4×</label></fieldset>
            <RangeOption label="Noise reduction" value={settings.noiseReduction} onChange={(value) => setSettings({ ...settings, noiseReduction: value })} />
            <RangeOption label="Sharpening" value={settings.sharpening} onChange={(value) => setSettings({ ...settings, sharpening: value })} />
            <RangeOption label="Blur reduction" value={settings.blurReduction} onChange={(value) => setSettings({ ...settings, blurReduction: value })} />
            <label className="admin-checkbox-row"><input className="admin-checkbox" type="checkbox" checked={settings.colourCorrection} onChange={(event) => setSettings({ ...settings, colourCorrection: event.target.checked })} /> Colour correction</label>
            <button type="button" className="admin-button admin-button--full" disabled={!originalUrl || isEnhancing} onClick={() => void enhance()}>
              {isEnhancing ? <><LoaderCircle className="admin-spin" size={15} /> Sending to provider…</> : <><Sparkles size={15} /> Enhance image</>}
            </button>
            {isEnhancing && <div className="admin-progress"><span>Upload</span><progress value={progress} max={100}>{progress}%</progress><span>{progress}%</span></div>}
          </div>
        </div>

        <div className="admin-card admin-enhancer-result">
          <div className="admin-section-heading"><div><p className="admin-kicker">RESULT REVIEW</p><h2>Before & after</h2></div>{enhancedImageUrl && <a className="admin-button admin-button--secondary" href={enhancedImageUrl} download target="_blank" rel="noopener noreferrer"><Download size={14} /> Download</a>}</div>
          {enhancedImageUrl && originalUrl ? <>
            <div className="admin-compare">
              <img className="admin-compare__original" src={originalUrl} alt="Original image" width={imageInfo?.width || sourceMedia?.width || 640} height={imageInfo?.height || sourceMedia?.height || 480} />
              <img className="admin-compare__enhanced" src={enhancedImageUrl} alt="AI enhanced image" width={imageInfo?.width ? imageInfo.width * settings.scale : undefined} height={imageInfo?.height ? imageInfo.height * settings.scale : undefined} style={{ clipPath: `inset(0 ${100 - comparison}% 0 0)` }} />
              <span className="admin-compare__label admin-compare__label--before">Original</span><span className="admin-compare__label admin-compare__label--after">Enhanced</span>
              <span className="admin-compare__divider" style={{ left: `${comparison}%` }} />
            </div>
            <label className="admin-range-label">Comparison slider<input type="range" min="0" max="100" value={comparison} onChange={(event) => setComparison(Number(event.target.value))} aria-label="Before and after comparison" /></label>
            <div className="admin-modal__actions"><button type="button" className="admin-button admin-button--secondary" disabled={isSaving} onClick={() => void saveResult(false)}><Save size={14} /> Save as new image</button><button type="button" className="admin-button" disabled={isSaving || !sourceMedia} onClick={() => void saveResult(true)}><Save size={14} /> {isSaving ? 'Saving…' : 'Replace original'}</button></div>
            {!sourceMedia && <p className="admin-help-text">Choose the source from Media Library to enable replacing its original asset. Otherwise, save this result as a new image.</p>}
          </> : <div className="admin-enhancer-empty"><ImagePlus size={32} /><strong>No enhancement result yet</strong><p>The preview appears only after a configured AI provider returns a real enhanced image.</p></div>}
        </div>
      </div>
    </section>
  );
}

function RangeOption({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return <label className="admin-enhancer-range"><span>{label}</span><input type="range" min="0" max="100" value={value} onChange={(event) => onChange(Number(event.target.value))} /><output>{value}%</output></label>;
}
