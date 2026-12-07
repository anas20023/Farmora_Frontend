'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import Image from 'next/image';
import { Button } from '@heroui/react';
import { ImagePlus, Loader2, Trash2, UploadCloud } from 'lucide-react';
import toast from 'react-hot-toast';
import { uploadMedia } from '@/features/farms-plots/api';
import { validateMediaFile } from '@/features/farms-plots/schemas';
import type { MediaAsset, MediaPurpose } from '@/features/farms-plots/types';

interface MediaUploaderProps {
    purpose: MediaPurpose;
    value: MediaAsset[];
    onChange: (assets: MediaAsset[]) => void;
    maxFiles?: number;
    label?: string;
    helperText?: string;
}

export function MediaUploader({
    purpose,
    value,
    onChange,
    maxFiles = 5,
    label = 'Images',
    helperText = 'Upload JPEG, PNG, or WebP images up to 5 MB each.',
}: MediaUploaderProps) {
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);

    const handleFileSelect = async (event: ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(event.target.files ?? []);
        event.target.value = '';
        if (!files.length) return;

        setUploadError(null);

        const remainingSlots = maxFiles - value.length;
        if (remainingSlots <= 0) {
            setUploadError(`Maximum of ${maxFiles} image(s) allowed.`);
            return;
        }

        const selected = files.slice(0, remainingSlots);
        for (const file of selected) {
            const validationError = validateMediaFile(file);
            if (validationError) {
                setUploadError(validationError);
                toast.error(validationError);
                return;
            }
        }

        setIsUploading(true);
        try {
            const uploaded: MediaAsset[] = [];
            for (const file of selected) {
                const asset = await uploadMedia(file, purpose);
                uploaded.push(asset);
            }
            onChange([...value, ...uploaded]);
            toast.success(
                uploaded.length === 1
                    ? 'Image uploaded.'
                    : `${uploaded.length} images uploaded.`,
            );
        } catch (err) {
            const msg =
                err instanceof Error ? err.message : 'Unable to upload image.';
            setUploadError(msg);
            toast.error(msg);
        } finally {
            setIsUploading(false);
        }
    };

    const handleRemove = (mediaId: string) => {
        onChange(value.filter((item) => item.mediaId !== mediaId));
    };

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <span className="block text-xs font-semibold text-muted">
                        {label}
                    </span>
                    <p className="text-[11px] text-muted">{helperText}</p>
                </div>

                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple={maxFiles > 1}
                    onChange={handleFileSelect}
                    className="sr-only"
                    aria-label={label}
                />

                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    isDisabled={isUploading || value.length >= maxFiles}
                    onPress={() => fileInputRef.current?.click()}
                    className="gap-1.5"
                >
                    {isUploading ? (
                        <>
                            <Loader2 className="size-3.5 animate-spin" />
                            <span>Uploading…</span>
                        </>
                    ) : (
                        <>
                            <ImagePlus className="size-3.5 text-accent" />
                            <span>
                                {maxFiles === 1 ? 'Select Photo' : 'Add Photos'}
                            </span>
                        </>
                    )}
                </Button>
            </div>

            {uploadError ? (
                <p role="alert" className="text-xs text-danger">
                    {uploadError}
                </p>
            ) : null}

            {value.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {value.map((asset) => (
                        <div
                            key={asset.mediaId}
                            className="group relative aspect-[4/3] overflow-hidden rounded-md border border-border bg-surface-secondary"
                        >
                            <Image
                                src={asset.url}
                                alt="Uploaded media preview"
                                fill
                                sizes="200px"
                                className="object-cover"
                            />
                            <button
                                type="button"
                                onClick={() => handleRemove(asset.mediaId)}
                                aria-label="Remove uploaded image"
                                className="absolute top-1.5 right-1.5 rounded bg-surface/90 p-1 text-danger opacity-90 shadow-xs hover:bg-surface hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                            >
                                <Trash2 className="size-3.5" aria-hidden="true" />
                            </button>
                        </div>
                    ))}
                </div>
            ) : (
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="flex w-full flex-col items-center justify-center rounded-md border border-dashed border-border bg-surface-secondary/30 px-4 py-6 text-center text-xs text-muted hover:border-accent/50 hover:text-foreground transition-colors cursor-pointer"
                >
                    <UploadCloud className="size-5 text-accent mb-1.5" />
                    <span>Click to upload image(s)</span>
                </button>
            )}
        </div>
    );
}
