"use client";

import { useState, type FormEvent } from "react";
import {
  Button,
  Card,
  Form,
  Input,
  TextArea,
} from "@heroui/react";
import {
  HelpCircle,
  Mail,
  Phone,
  Send,
  ShoppingBag,
  Sprout,
  User,
} from "lucide-react";
import { useLocale } from "@/lib/i18n";
import { localize } from "@/lib/localize";
import type { ContactFormValues, InquiryRole } from "@/types/contact";

const ROLE_OPTIONS: Array<{
  id: InquiryRole;
  label: string;
  badge: string;
  icon: typeof User;
  placeholder: string;
}> = [
  {
    id: "buyer",
    label: "Institutional / Retail Buyer",
    badge: "Bulk orders and payments",
    icon: ShoppingBag,
    placeholder:
      "What crop and quantity do you need? Include the delivery date and district.",
  },
  {
    id: "farmer",
    label: "Farmer / Producer",
    badge: "Crops and farm verification",
    icon: Sprout,
    placeholder:
      "Where is your farm and what do you grow? How can we help?",
  },
  {
    id: "general",
    label: "General Inquiry",
    badge: "Partnerships and support",
    icon: HelpCircle,
    placeholder:
      "What would you like to ask us?",
  },
];

const QUICK_SUBJECTS = [
  "Bulk pre-order",
  "Verify my farm",
  "Register a plot",
  "Payment status",
  "Harvest pickup",
];

export default function ContactFormCard({ supportEmail }: { supportEmail: string }) {
  const { locale } = useLocale();
  const [formValues, setFormValues] = useState<ContactFormValues>({
    fullName: "",
    email: "",
    phone: "",
    role: "buyer",
    subject: "",
    message: "",
    urgency: "normal",
  });

  const [errors, setErrors] = useState<Partial<Record<keyof ContactFormValues, string>>>({});

  const activeRoleOption =
    ROLE_OPTIONS.find((r) => r.id === formValues.role) || ROLE_OPTIONS[0];

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof ContactFormValues, string>> = {};

    if (!formValues.fullName.trim()) {
      newErrors.fullName = "Please enter your full name.";
    }

    if (!formValues.email.trim()) {
      newErrors.email = "Please enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formValues.email)) {
      newErrors.email = "Please enter a valid email address.";
    }

    if (!formValues.subject.trim()) {
      newErrors.subject = "Please specify a subject for your inquiry.";
    }

    if (!formValues.message.trim()) {
      newErrors.message = "Please write your message.";
    } else if (formValues.message.trim().length < 15) {
      newErrors.message = "Message must be at least 15 characters.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    const { subject, message, fullName, email, phone, urgency } = formValues;
    const body = [message, "", fullName, email, phone, activeRoleOption.label, urgency].join("\r\n");
    window.location.href = `mailto:${supportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <Card className="rounded-lg border border-border bg-surface p-6 transition-all sm:p-8 lg:p-6 xl:p-8">
      {/* Card Header */}
      <div className="border-b border-border pb-6">
        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Write to Farmora
        </h2>
        <p className="mt-1.5 text-xs text-muted sm:text-sm">
          Review and send the draft in your email app.
        </p>
      </div>

      <Form onSubmit={handleSubmit} className="mt-6 space-y-6">
        {/* Role Selection Tabs */}
        <div>
          <label className="block text-xs font-bold text-foreground">
            I am reaching out as a: <span className="text-rose-500">*</span>
          </label>

          <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {ROLE_OPTIONS.map((option) => {
              const Icon = option.icon;
              const isSelected = formValues.role === option.id;

              return (
                <button
                  key={option.id}
                  aria-pressed={isSelected}
                  type="button"
                  onClick={() => setFormValues((prev) => ({ ...prev, role: option.id }))}
                  className={`flex flex-col items-start rounded-md border p-3.5 text-left transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    isSelected
                      ? "border-accent bg-surface-secondary"
                      : "border-border bg-surface hover:border-border hover:bg-surface-secondary"
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span
                      className={`grid size-7 place-items-center rounded-lg ${
                        isSelected
                          ? "bg-accent text-white"
                          : "bg-surface-secondary text-foreground"
                      }`}
                    >
                      <Icon className="size-4" />
                    </span>
                    <span
                      className={`size-2.5 rounded-full ${
                        isSelected
                          ? "bg-accent"
                          : "bg-transparent border border-gray-300 dark:border-gray-600"
                      }`}
                    />
                  </div>

                  <span
                    className={`mt-2.5 text-xs font-bold ${
                      isSelected ? "text-foreground" : "text-gray-800 dark:text-gray-200"
                    }`}
                  >
                    {option.label}
                  </span>
                  <span className="mt-0.5 text-xs text-muted">
                    {option.badge}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Name and Email Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Full Name */}
          <div className="space-y-1.5">
            <label
              htmlFor="contact-fullName"
              className="block text-xs font-semibold text-foreground"
            >
              Full Name <span className="text-rose-500">*</span>
            </label>
            <div className="relative flex items-center">
              <span className="pointer-events-none absolute left-3.5 text-muted">
                <User className="size-4" />
              </span>
              <Input
                id="contact-fullName"
                name="fullName"
                type="text"
                required
                value={formValues.fullName}
                onChange={(e) => {
                  setFormValues((prev) => ({ ...prev, fullName: e.target.value }));
                  if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
                }}
                placeholder="e.g. Mahbubur Rahman"
                className="h-11 w-full rounded-xl border border-border bg-field-background pl-10 pr-3 text-sm text-field-foreground placeholder:text-field-placeholder transition-colors focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </div>
            {errors.fullName && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {errors.fullName}
              </p>
            )}
          </div>

          {/* Email Address */}
          <div className="space-y-1.5">
            <label
              htmlFor="contact-email"
              className="block text-xs font-semibold text-foreground"
            >
              Email Address <span className="text-rose-500">*</span>
            </label>
            <div className="relative flex items-center">
              <span className="pointer-events-none absolute left-3.5 text-muted">
                <Mail className="size-4" />
              </span>
              <Input
                id="contact-email"
                name="email"
                type="email"
                required
                value={formValues.email}
                onChange={(e) => {
                  setFormValues((prev) => ({ ...prev, email: e.target.value }));
                  if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                }}
                placeholder="name@company.com"
                className="h-11 w-full rounded-xl border border-border bg-field-background pl-10 pr-3 text-sm text-field-foreground placeholder:text-field-placeholder transition-colors focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </div>
            {errors.email && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {errors.email}
              </p>
            )}
          </div>
        </div>

        {/* Phone Number & Urgency Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Contact Phone Number */}
          <div className="space-y-1.5">
            <label
              htmlFor="contact-phone"
              className="block text-xs font-semibold text-foreground"
            >
              Phone / WhatsApp Number <span className="text-xs font-normal text-muted">(Optional)</span>
            </label>
            <div className="relative flex items-center">
              <span className="pointer-events-none absolute left-3.5 text-muted">
                <Phone className="size-4" />
              </span>
              <Input
                id="contact-phone"
                name="phone"
                type="tel"
                value={formValues.phone}
                onChange={(e) => setFormValues((prev) => ({ ...prev, phone: e.target.value }))}
                placeholder="+880 1712-345678"
                className="h-11 w-full rounded-xl border border-border bg-field-background pl-10 pr-3 text-sm text-field-foreground placeholder:text-field-placeholder transition-colors focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </div>
          </div>

          {/* Urgency Level */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-foreground">
              Inquiry Priority
            </label>
            <div className="flex min-h-11 items-stretch gap-2 rounded-xl border border-border bg-field-background p-1">
              <button
                type="button"
                onClick={() => setFormValues((prev) => ({ ...prev, urgency: "normal" }))}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-all ${
                  formValues.urgency === "normal"
                    ? "bg-accent text-white"
                    : "text-muted hover:text-foreground"
                }`}
              >
                Standard
              </button>
              <button
                type="button"
                onClick={() => setFormValues((prev) => ({ ...prev, urgency: "urgent" }))}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-all ${
                  formValues.urgency === "urgent"
                    ? "bg-amber-600 text-white dark:bg-amber-500 dark:text-amber-950"
                    : "text-muted hover:text-foreground"
                }`}
              >
                Urgent
              </button>
            </div>
          </div>
        </div>

        {/* Subject with Quick Suggestion Chips */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="contact-subject"
              className="block text-xs font-semibold text-foreground"
            >
              Subject <span className="text-rose-500">*</span>
            </label>
            <span className="text-xs text-muted">
              Quick select below or type your own
            </span>
          </div>

          <Input
            id="contact-subject"
            name="subject"
            type="text"
            required
            value={formValues.subject}
            onChange={(e) => {
              setFormValues((prev) => ({ ...prev, subject: e.target.value }));
              if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
            }}
            placeholder="e.g. Tomato pre-order"
            className="h-11 w-full rounded-xl border border-border bg-field-background px-3.5 text-sm text-field-foreground placeholder:text-field-placeholder transition-colors focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
          />
          {errors.subject && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {errors.subject}
            </p>
          )}

          {/* Quick Subject Suggestion Pills */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {QUICK_SUBJECTS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => {
                  setFormValues((prev) => ({ ...prev, subject: localize(suggestion, locale) }));
                  if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
                }}
                className="rounded-full border border-border bg-surface-secondary px-2.5 py-0.5 text-xs font-medium text-foreground transition-colors hover:border-accent hover:bg-surface-secondary"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>

        {/* Message TextArea */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="contact-message"
              className="block text-xs font-semibold text-foreground"
            >
              Message Content <span className="text-rose-500">*</span>
            </label>
            <span className="text-xs text-muted">
              {formValues.message.length} characters
            </span>
          </div>

          <TextArea
            id="contact-message"
            name="message"
            rows={5}
            required
            value={formValues.message}
            onChange={(e) => {
              setFormValues((prev) => ({ ...prev, message: e.target.value }));
              if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
            }}
            placeholder={activeRoleOption.placeholder}
            className="w-full rounded-md border border-border bg-field-background p-3.5 text-sm text-field-foreground placeholder:text-field-placeholder transition-colors focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
          />
          {errors.message && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {errors.message}
            </p>
          )}
        </div>

        {/* Submit Button */}
        <div className="pt-2">
          <Button
            type="submit"
            size="lg"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-accent px-6 text-sm font-semibold text-white transition-all duration-200 hover:bg-accent hover:shadow-lg focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:opacity-70"
          >
            <span>Open email draft</span>
            <Send className="size-4" />
          </Button>

          <p className="mt-3 text-center text-xs text-muted">
            You can also email us directly at{" "}
            <a className="underline" href={`mailto:${supportEmail}`}>{supportEmail}</a>
          </p>
        </div>
      </Form>
    </Card>
  );
}
