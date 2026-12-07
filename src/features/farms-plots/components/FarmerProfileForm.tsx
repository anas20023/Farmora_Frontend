'use client';

import { useState, type FormEvent } from 'react';
import { Button, Card } from '@heroui/react';
import { Phone, Save, Sprout, UserCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { StatusBadge } from '@/components/common/feedback';
import { updateMyFarmerProfile } from '@/features/farms-plots/api';
import { validateFarmerProfileInput } from '@/features/farms-plots/schemas';
import type { FarmerProfile, MediaAsset } from '@/features/farms-plots/types';
import { LocationInput } from './LocationInput';
import { MediaUploader } from './MediaUploader';

interface FarmerProfileFormProps {
    initialProfile: FarmerProfile;
    onSaved: (updated: FarmerProfile) => void;
}

export function FarmerProfileForm({
    initialProfile,
    onSaved,
}: FarmerProfileFormProps) {
    const [contact, setContact] = useState(initialProfile.contact ?? '');
    const [location, setLocation] = useState(initialProfile.location ?? '');
    const [experience, setExperience] = useState(initialProfile.experience ?? '');
    const [practices, setPractices] = useState(initialProfile.practices ?? '');
    const [description, setDescription] = useState(
        initialProfile.description ?? '',
    );
    const [avatarAssets, setAvatarAssets] = useState<MediaAsset[]>(
        initialProfile.profilePhotoId && initialProfile.profilePhotoUrl
            ? [
                  {
                      mediaId: initialProfile.profilePhotoId,
                      url: initialProfile.profilePhotoUrl,
                      purpose: 'FARMER_AVATAR',
                  },
              ]
            : [],
    );
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setErrorMessage(null);

        const validationError = validateFarmerProfileInput({
            contact,
            location,
            description,
        });
        if (validationError) {
            setErrorMessage(validationError);
            return;
        }

        setIsSubmitting(true);
        try {
            const updated = await updateMyFarmerProfile({
                contact: contact.trim() || undefined,
                location: location.trim(),
                experience: experience.trim() || undefined,
                practices: practices.trim() || undefined,
                description: description.trim(),
                profilePhotoId: avatarAssets[0]?.mediaId ?? null,
            });
            toast.success('Farmer profile saved.');
            onSaved(updated);
        } catch (err) {
            const msg =
                err instanceof Error
                    ? err.message
                    : 'Unable to save farmer profile.';
            setErrorMessage(msg);
            toast.error(msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Card variant="default" className="border border-border bg-surface">
            <Card.Header className="px-6 pt-6 pb-3 border-b border-border/60">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <Card.Title className="font-display text-xl font-bold text-foreground flex items-center gap-2">
                            <UserCheck className="size-5 text-accent" />
                            <span>{initialProfile.name}</span>
                        </Card.Title>
                        <Card.Description className="text-xs sm:text-sm text-muted mt-0.5">
                            Maintain your public producer credentials, agricultural practices, and regional contact details.
                        </Card.Description>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-muted">Verification:</span>
                        <StatusBadge status={initialProfile.verificationStatus} />
                    </div>
                </div>
            </Card.Header>

            <Card.Content className="px-6 py-5">
                <form onSubmit={handleSubmit} className="space-y-5">
                    {errorMessage ? (
                        <div
                            role="alert"
                            className="rounded border border-danger/30 bg-danger/10 p-3 text-xs text-danger"
                        >
                            {errorMessage}
                        </div>
                    ) : null}

                    <MediaUploader
                        purpose="FARMER_AVATAR"
                        maxFiles={1}
                        label="Profile Photo"
                        helperText="Displayed on your verified farmer profile (JPEG, PNG, or WebP, max 5 MB)."
                        value={avatarAssets}
                        onChange={setAvatarAssets}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label
                                htmlFor="farmer-contact"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Contact Phone
                            </label>
                            <div className="relative flex items-center">
                                <span className="pointer-events-none absolute left-3 text-muted">
                                    <Phone className="size-4 text-accent" />
                                </span>
                                <input
                                    id="farmer-contact"
                                    type="tel"
                                    value={contact}
                                    onChange={(e) => setContact(e.target.value)}
                                    placeholder="+880 1711-000000"
                                    className="w-full rounded border border-border bg-background py-2.5 pl-9 pr-3 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                                />
                            </div>
                        </div>

                        <div>
                            <label
                                htmlFor="farmer-experience"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Farming Experience
                            </label>
                            <input
                                id="farmer-experience"
                                type="text"
                                value={experience}
                                onChange={(e) => setExperience(e.target.value)}
                                placeholder="e.g. 12 years in rice & winter vegetable cultivation"
                                className="w-full rounded border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            />
                        </div>
                    </div>

                    <LocationInput
                        id="farmer-location"
                        label="Primary Farm Hub / District"
                        value={location}
                        onChange={setLocation}
                    />

                    <div>
                        <label
                            htmlFor="farmer-practices"
                            className="block text-xs font-semibold text-muted mb-1.5"
                        >
                            Farming Practices & Certifications
                        </label>
                        <div className="relative flex items-center">
                            <span className="pointer-events-none absolute left-3 text-muted">
                                <Sprout className="size-4 text-accent" />
                            </span>
                            <input
                                id="farmer-practices"
                                type="text"
                                value={practices}
                                onChange={(e) => setPractices(e.target.value)}
                                placeholder="e.g. Organic vermicompost, Drip irrigation, IPM pest control"
                                className="w-full rounded border border-border bg-background py-2.5 pl-9 pr-3 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            />
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="farmer-description"
                            className="block text-xs font-semibold text-muted mb-1.5"
                        >
                            Farm & Producer Overview{' '}
                            <span className="text-danger">*</span>
                        </label>
                        <textarea
                            id="farmer-description"
                            rows={4}
                            required
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Describe your farm's history, primary harvests, and quality standards..."
                            className="w-full rounded border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                        />
                    </div>

                    <div className="flex justify-end pt-2 border-t border-border/60">
                        <Button
                            type="submit"
                            variant="primary"
                            size="md"
                            isDisabled={isSubmitting}
                            className="bg-accent text-accent-foreground hover:bg-accent-hover font-semibold gap-2"
                        >
                            <Save className="size-4" />
                            <span>
                                {isSubmitting ? 'Saving Profile…' : 'Save Farmer Profile'}
                            </span>
                        </Button>
                    </div>
                </form>
            </Card.Content>
        </Card>
    );
}
