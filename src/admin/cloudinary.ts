import type { CloudAsset } from './types';

const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
const maxImageBytes = 15 * 1024 * 1024;

export function validateImage(file: File) {
  if (!allowedTypes.has(file.type)) {
    throw new Error('Choose a JPEG, PNG, WebP, or AVIF image.');
  }
  if (file.size > maxImageBytes) {
    throw new Error('Images must be 15 MB or smaller.');
  }
}

export function optimizedImageUrl(url: string) {
  return url.replace('/image/upload/', '/image/upload/f_auto,q_auto/');
}

export function uploadCloudinaryImage(file: File, onProgress: (progress: number) => void) {
  validateImage(file);
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim();
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim();
  if (!cloudName || !uploadPreset) {
    return Promise.reject(
      new Error('Cloudinary is not configured. Set the cloud name and restricted unsigned upload preset.'),
    );
  }

  return new Promise<CloudAsset>((resolve, reject) => {
    const body = new FormData();
    body.append('file', file);
    body.append('upload_preset', uploadPreset);
    body.append('folder', 'krishna-enterprises');

    const request = new XMLHttpRequest();
    request.open('POST', `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`);
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    request.onerror = () => reject(new Error('Cloudinary upload failed due to a network error.'));
    request.onload = () => {
      let result: Partial<CloudAsset> & { error?: { message?: string } };
      try {
        result = JSON.parse(request.responseText);
      } catch {
        reject(new Error('Cloudinary returned an unreadable upload response.'));
        return;
      }

      if (request.status < 200 || request.status >= 300) {
        reject(new Error(result.error?.message || `Cloudinary upload failed (${request.status}).`));
        return;
      }
      if (
        typeof result.public_id !== 'string'
        || typeof result.secure_url !== 'string'
        || typeof result.width !== 'number'
        || typeof result.height !== 'number'
        || typeof result.bytes !== 'number'
      ) {
        reject(new Error('Cloudinary upload response is missing asset metadata.'));
        return;
      }

      resolve({
        public_id: result.public_id,
        secure_url: optimizedImageUrl(result.secure_url),
        format: result.format || file.type.split('/')[1] || 'unknown',
        width: result.width,
        height: result.height,
        bytes: result.bytes,
        original_filename: result.original_filename || file.name,
      });
    };
    request.send(body);
  });
}

export function uploadCloudinaryUrl(url: string, onProgress: (progress: number) => void) {
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    return Promise.reject(new Error('The enhancement provider returned an invalid image URL.'));
  }
  if (parsedUrl.protocol !== 'https:') {
    return Promise.reject(new Error('Only HTTPS enhancement images can be saved to Cloudinary.'));
  }

  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim();
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim();
  if (!cloudName || !uploadPreset) {
    return Promise.reject(new Error('Cloudinary is not configured. Set the cloud name and restricted unsigned upload preset.'));
  }

  return new Promise<CloudAsset>((resolve, reject) => {
    const body = new FormData();
    body.append('file', parsedUrl.href);
    body.append('upload_preset', uploadPreset);
    body.append('folder', 'krishna-enterprises/enhanced');

    const request = new XMLHttpRequest();
    request.open('POST', `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`);
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    request.onerror = () => reject(new Error('Cloudinary could not import the enhanced image.'));
    request.onload = () => {
      let result: Partial<CloudAsset> & { error?: { message?: string } };
      try {
        result = JSON.parse(request.responseText);
      } catch {
        reject(new Error('Cloudinary returned an unreadable image import response.'));
        return;
      }
      if (request.status < 200 || request.status >= 300) {
        reject(new Error(result.error?.message || `Cloudinary image import failed (${request.status}).`));
        return;
      }
      if (
        typeof result.public_id !== 'string'
        || typeof result.secure_url !== 'string'
        || typeof result.width !== 'number'
        || typeof result.height !== 'number'
        || typeof result.bytes !== 'number'
      ) {
        reject(new Error('Cloudinary image import response is missing asset metadata.'));
        return;
      }
      resolve({
        public_id: result.public_id,
        secure_url: optimizedImageUrl(result.secure_url),
        format: result.format || 'unknown',
        width: result.width,
        height: result.height,
        bytes: result.bytes,
        original_filename: result.original_filename || 'enhanced-image',
      });
    };
    request.send(body);
  });
}

export function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
