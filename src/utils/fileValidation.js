const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/tiff'];
const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export function validateFile(file) {
  if (!file) {
    return { valid: false, error: 'No file selected.' };
  }

  if (!ALLOWED_TYPES.includes(file.type)) {
    const ext = file.name.split('.').pop()?.toUpperCase() || 'unknown';
    return {
      valid: false,
      error: `Invalid file type (.${ext}). Please upload a JPEG, PNG, or TIFF image.`,
    };
  }

  if (file.size > MAX_SIZE_BYTES) {
    return {
      valid: false,
      error: `File is too large (${formatFileSize(file.size)}). Maximum allowed size is 10 MB.`,
    };
  }

  return { valid: true, error: null };
}

export function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
