import { showForm } from '@devvit/web/client';
import { useState } from 'react';

type MultiImagePickerProps = {
  value: string[];
  onChange: (urls: string[]) => void;
  label: string;
  className?: string;
  maxImages?: number;
  recommendedSize?: string;
};

export const DevvitMultiImagePicker = ({
  value,
  onChange,
  label,
  className,
  maxImages = 4,
  recommendedSize,
}: MultiImagePickerProps) => {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddImage = async () => {
    if (value.length >= maxImages) {
      setError(`Maximum ${maxImages} images allowed`);
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const result = await showForm({
        title: `Add Image (${value.length + 1}/${maxImages})`,
        fields: [{ name: 'img', type: 'image', label: 'Select image', required: true }],
      });
      // Check if result was not cancelled and has values with img
      if (result && 'values' in result && result.values?.img) {
        onChange([...value, result.values.img]);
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

  const handleRemoveImage = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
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

      {value.length > 0 ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {value.map((img, index) => (
              <div key={index} className="relative group">
                <div className="relative w-full aspect-video rounded-lg overflow-hidden border border-border-primary">
                  <img
                    src={img}
                    alt={`Image ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveImage(index)}
                  className="absolute top-1 right-1 bg-error hover:bg-error/80 text-text-inverse rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
              </div>
            ))}
          </div>

          {value.length < maxImages && (
            <button
              type="button"
              onClick={handleAddImage}
              disabled={uploading}
              className="w-full px-4 py-2 bg-text-primary text-text-inverse rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-text-primary/90 transition-colors cursor-pointer"
            >
              {uploading ? 'Uploading...' : `Add Image (${value.length}/${maxImages})`}
            </button>
          )}
        </div>
      ) : (
        <div
          onClick={handleAddImage}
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
              <p className="text-sm text-text-secondary">Click to add first image</p>
              <p className="text-xs text-text-muted">PNG, JPEG, GIF (16:9 ratio, max 4)</p>
            </div>
          )}
        </div>
      )}

      {error && <p className="mt-2 text-sm text-error">{error}</p>}
    </div>
  );
};
