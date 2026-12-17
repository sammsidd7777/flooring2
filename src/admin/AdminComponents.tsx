import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { ImagePlus, LoaderCircle, Trash2, Upload } from 'lucide-react';
import { formatFileSize, uploadCloudinaryImage, validateImage } from './cloudinary';
import { saveMediaAssets } from './repository';
import type { CloudAsset } from './types';

export function PageHeading({ kicker, title, description, children }: {
  kicker: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="admin-page-heading">
      <div><p className="admin-kicker">{kicker}</p><h1>{title}</h1><p>{description}</p></div>
      {children && <div className="admin-page-heading__actions">{children}</div>}
    </div>
  );
}

export function ErrorNotice({ children }: { children: ReactNode }) {
  return <div className="admin-alert admin-alert--error" role="alert">{children}</div>;
}

export function InfoNotice({ children }: { children: ReactNode }) {
  return <div className="admin-alert admin-alert--info" role="status">{children}</div>;
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="admin-empty"><span className="admin-empty__icon"><ImagePlus size={20} /></span><strong>{title}</strong>{children}</div>;
}

export function ImageUploader({ assets, onChange, multiple = false, label = 'Upload images' }: {
  assets: CloudAsset[];
  onChange: (assets: CloudAsset[]) => void;
  multiple?: boolean;
  label?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<{ file: File; url: string }[]>([]);

  useEffect(() => {
    const nextPreviews = pendingFiles.map((file) => ({ file, url: URL.createObjectURL(file) }));
    setPreviews(nextPreviews);
    return () => nextPreviews.forEach(({ url }) => URL.revokeObjectURL(url));
  }, [pendingFiles]);

  const handleFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files || []);
    event.currentTarget.value = '';
    if (!files.length) return;

    setError('');
    const validFiles: File[] = [];
    const invalidFiles: string[] = [];
    for (const file of files) {
      try {
        validateImage(file);
        validFiles.push(file);
      } catch (validationError) {
        invalidFiles.push(`${file.name}: ${validationError instanceof Error ? validationError.message : 'Invalid image.'}`);
      }
    }
    if (invalidFiles.length) setError(invalidFiles.join(' '));
    if (!validFiles.length) return;
    setPendingFiles((current) => multiple ? [...current, ...validFiles] : [validFiles[0]]);
  };

  const uploadPending = async () => {
    if (!pendingFiles.length) return;
    setError('');
    setUploading(true);
    try {
      const results = await Promise.allSettled(pendingFiles.map(async (file) => {
        const asset = await uploadCloudinaryImage(file, (value) => {
          setProgress((current) => ({ ...current, [file.name]: value }));
        });
        return asset;
      }));
      const uploaded = results.flatMap((result) => result.status === 'fulfilled' ? [result.value] : []);
      if (uploaded.length) {
        await saveMediaAssets(uploaded);
        onChange([...assets, ...uploaded]);
      }
      const failedFiles = pendingFiles.filter((_, index) => results[index].status === 'rejected');
      setPendingFiles(failedFiles);
      const failures = results.flatMap((result, index) => result.status === 'rejected'
        ? [`${pendingFiles[index].name}: ${result.reason instanceof Error ? result.reason.message : 'Upload failed.'}`]
        : []);
      if (failures.length) throw new Error(failures.join(' '));
      setProgress({});
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="admin-upload-field">
      <span className="admin-field-label">{label}</span>
      <input
        ref={inputRef}
        className="admin-visually-hidden"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple={multiple}
        onChange={(event) => void handleFiles(event)}
      />
      <button type="button" className="admin-upload-drop" onClick={() => inputRef.current?.click()} disabled={uploading}>
        {uploading ? <LoaderCircle className="admin-spin" size={19} /> : <Upload size={19} />}
        <strong>{uploading ? 'Uploading securely…' : pendingFiles.length ? 'Choose more images' : 'Choose image files'}</strong>
        <span>JPEG, PNG, WebP or AVIF · Up to 15 MB each</span>
      </button>
      {previews.length > 0 && (
        <div className="admin-upload-previews" aria-label="Images ready to upload">
          {previews.map(({ file, url }, index) => (
            <figure className="admin-upload-preview" key={`${file.name}-${index}`}>
              <img src={url} alt={`Preview of ${file.name}`} />
              <figcaption>{file.name}</figcaption>
              <small>{formatFileSize(file.size)}</small>
              <button type="button" aria-label={`Remove ${file.name} from upload queue`} disabled={uploading} onClick={() => setPendingFiles((current) => current.filter((_, itemIndex) => itemIndex !== index))}>
                <Trash2 size={14} />
              </button>
            </figure>
          ))}
          <div className="admin-row-actions">
            <button type="button" className="admin-button" onClick={() => void uploadPending()} disabled={uploading}>
              {uploading ? 'Uploading…' : `Upload ${pendingFiles.length} image${pendingFiles.length === 1 ? '' : 's'}`}
            </button>
            <button type="button" className="admin-button admin-button--secondary" onClick={() => setPendingFiles([])} disabled={uploading}>Clear selection</button>
          </div>
        </div>
      )}
      {Object.entries(progress).map(([name, value]) => (
        <div className="admin-progress" key={name}>
          <span>{name}</span><progress value={value} max={100}>{value}%</progress><span>{value}%</span>
        </div>
      ))}
      {error && <ErrorNotice>{error}</ErrorNotice>}
      {assets.length > 0 && (
        <div className="admin-upload-previews">
          {assets.map((asset, index) => (
            <figure className="admin-upload-preview" key={`${asset.public_id}-${index}`}>
              <img src={asset.secure_url} alt={asset.original_filename} width={asset.width} height={asset.height} />
              <figcaption>{asset.original_filename}</figcaption>
              <small>{asset.width} × {asset.height} · {formatFileSize(asset.bytes)}</small>
              <button
                type="button"
                aria-label={`Remove ${asset.original_filename} from this selection`}
                onClick={() => onChange(assets.filter((_, itemIndex) => itemIndex !== index))}
              >
                <Trash2 size={14} />
              </button>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
