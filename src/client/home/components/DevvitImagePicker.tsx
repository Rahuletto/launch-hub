import { showForm } from '@devvit/web/client';
import { useState } from 'react';

type ImageUploadProps = {
  value: string;
  onChange: (url: string) => void;
  label: string;
  className?: string;
  recommendedSize?: string;
};

export const DevvitImagePicker = ({
  value,
  onChange,
  label,
  className,
  recommendedSize,
}: ImageUploadProps) => {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePick = async () => {
    setUploading(true);
    setError(null);
    try {
      const result = await showForm({
        title: label,
        fields: [{ name: 'img', type: 'image', label, required: true }],
      });
      // Check if result was not cancelled and has values
      if (result && 'values' in result && result.values?.img) {
        onChange(result.values.img);
      }
      // If user cancelled or no image, do nothing
    } catch (err) {
      // Don't show error for user cancellation
      if (err instanceof Error && !err.message.toLowerCase().includes('cancel')) {
        setError(err.message);
      }
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = () => {
    onChange('');
  };

  return (
    <div className={className}>
      {label && (
        <label className="block text-sm font-semibold mb-2">
          {label}
          {recommendedSize && (
            <span className="font-normal text-text-tertiary ml-1">({recommendedSize})</span>
          )}
        </label>
      )}

      {value && (
        <div className="relative">
          <div className="border border-border-primary rounded-lg p-4 flex flex-col items-center gap-4">
            <div className="w-32 h-32 rounded-lg overflow-hidden">
              <img src={value} alt="Uploaded" className="w-full h-full object-cover" />
            </div>
            <div className="text-center">
              <p className="text-sm text-text-secondary">Image uploaded</p>
              <button
                type="button"
                onClick={handleRemove}
                className="mt-2 text-sm text-error hover:text-error/80 cursor-pointer"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {!value && (
        <div
          onClick={handlePick}
          className={`border-2 border-dashed border-border-primary rounded-lg p-8 text-center cursor-pointer hover:border-accent transition-colors ${
            uploading ? 'opacity-50 cursor-not-allowed' : ''
          }`}
        >
          {uploading ? (
            <div className="flex flex-col items-center gap-2">
              <div className="animate-spin w-6 h-6 border-2 border-accent border-t-transparent rounded-full" />
              <p className="text-sm text-text-secondary">Uploading...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <svg
                className="w-12 h-12 text-text-muted"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <p className="text-sm text-text-secondary">Click to upload image</p>
              <p className="text-xs text-text-muted">PNG, JPEG, GIF</p>
            </div>
          )}
        </div>
      )}

      {error && <p className="mt-2 text-sm text-error">{error}</p>}
    </div>
  );
};
