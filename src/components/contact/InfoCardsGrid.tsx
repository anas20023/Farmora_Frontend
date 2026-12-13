"use client";

import { useState } from "react";
import {
  Card,
  Chip,
} from "@heroui/react";
import {
  Building2,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Radio,
  ShieldCheck,
} from "lucide-react";
import toast from "react-hot-toast";
import type { ContactPageData, OfficeLocation } from "@/types/contact";

interface InfoCardsGridProps {
  phones: ContactPageData["phones"];
  emails: ContactPageData["emails"];
  workingHours: ContactPageData["workingHours"];
  offices: ContactPageData["offices"];
  onSelectOffice?: (office: OfficeLocation) => void;
  selectedOfficeId?: string;
}

export default function InfoCardsGrid({
  phones,
  emails,
  workingHours,
  offices,
  onSelectOffice,
  selectedOfficeId,
}: InfoCardsGridProps) {
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    toast.success(`Copied ${label} to clipboard!`, {
      duration: 3000,
      icon: "📋",
      style: {
        borderRadius: "12px",
        background: "#0c3928",
        color: "#ffffff",
        fontSize: "13px",
      },
    });
    setTimeout(() => setCopiedText(null), 2500);
  };

  return (
    <>
      <div className="grid gap-6">
        {/* 1. Phone Support Channels Card */}
        <Card className="rounded-lg border border-border bg-surface p-6 transition-all sm:p-7 col-span-full">
          <div className="flex flex-wrap gap-2 items-center justify-between border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-md bg-surface-secondary text-foreground">
                <Phone className="size-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-foreground">
                  Phone Support Lines
                </h3>
                <p className="text-xs text-muted">
                  Direct phone lines in Bangla & regional dialects
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 divide-y divide-border">
            {phones.map((phone, idx) => (
              <div
                key={idx}
                className="flex flex-col justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-foreground">
                      {phone.title}
                    </span>
                    {phone.badge && (
                      <span className="rounded-full bg-surface-secondary px-2 py-0.5 text-xs font-bold text-foreground">
                        {phone.badge}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-muted">
                    {phone.availability}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href={`tel:${phone.number}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-secondary px-3.5 py-1.5 text-xs font-bold text-foreground transition-colors hover:border-accent hover:bg-surface-secondary"
                  >
                    <Phone className="size-3" />
                    <span>{phone.displayNumber}</span>
                  </a>

                  <button
                    type="button"
                    aria-label={`Copy phone number ${phone.displayNumber}`}
                    onClick={() => handleCopy(phone.number, phone.title)}
                    className="grid size-8 place-items-center rounded-xl border border-border text-muted transition-colors hover:bg-surface-secondary"
                    title="Copy number"
                  >
                    {copiedText === phone.number ? (
                      <Check className="size-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="size-3.5" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* 2. Official Email Channels Card */}
        <Card className="rounded-lg border border-border bg-surface p-6 transition-all sm:p-7 col-span-full">
          <div className="flex flex-wrap gap-2 items-center justify-between border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-md bg-surface-secondary text-foreground">
                <Mail className="size-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-foreground">
                  Official Email Addresses
                </h3>
                <p className="text-xs text-muted">
                  Departmental routing with guaranteed SLA response times
                </p>
              </div>
            </div>
            <Chip
              size="sm"
              className="rounded-full border border-border bg-surface-secondary text-xs font-semibold text-foreground"
            >
              Encrypted
            </Chip>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {emails.map((emailItem, idx) => (
              <div
                key={idx}
                className="flex flex-col justify-between rounded-md border border-border bg-surface-secondary p-4 transition-all hover:border-accent/30"
              >
                <div>
                  <span className="text-xs font-bold text-foreground">
                    {emailItem.department}
                  </span>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {emailItem.purpose}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap gap-2 items-center justify-between border-t border-border pt-2.5">
                  <a
                    href={`mailto:${emailItem.email}`}
                    className="text-sm break-all font-medium text-foreground hover:underline"
                  >
                    {emailItem.email}
                  </a>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-muted">{emailItem.responseTime}</span>
                    <button
                      type="button"
                      aria-label={`Copy email ${emailItem.email}`}
                      onClick={() => handleCopy(emailItem.email, emailItem.department)}
                      className="grid size-6 place-items-center rounded-md border border-border text-muted hover:bg-surface"
                    >
                      {copiedText === emailItem.email ? (
                        <Check className="size-3 text-emerald-600" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

      </div>

      {/* 3. Physical Address Cards (Administrative Division Breakdown) */}
      <Card className="rounded-lg border border-border bg-surface p-6 transition-all sm:p-7 col-span-full">
        <div className="flex flex-col gap-2 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-md bg-surface-secondary text-foreground">
              <Building2 className="size-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-foreground">
                Physical Office & Regional Hubs
              </h3>
              <p className="text-xs text-muted">
                Structured CustomerAddress locations across major agricultural divisions
              </p>
            </div>
          </div>

          <span className="text-xs font-semibold text-foreground">
            Click hub to preview on Map
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {offices.map((office) => {
            const isSelected = selectedOfficeId === office.id;
            const { address } = office;

            return (
              <div
                key={office.id}
                onClick={() => onSelectOffice?.(office)}
                className={`group flex cursor-pointer flex-col justify-between rounded-md border p-4.5 transition-all duration-200 ${
                  isSelected
                    ? "border-accent bg-surface-secondary"
                    : "border-border bg-surface-secondary hover:border-emerald-400 hover:bg-surface-secondary"
                }`}
              >
                <div>
                  {/* Hub Tag */}
                  <div className="flex flex-wrap gap-2 items-center justify-between">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        office.hubType === "Headquarters"
                          ? "bg-accent text-white"
                          : "bg-surface-secondary text-foreground"
                      }`}
                    >
                      {office.hubType}
                    </span>
                    <span className="flex items-center gap-1 text-xs font-medium text-muted">
                      <Radio className="size-3 text-emerald-600" />
                      {office.activeSensorsMonitored} Verified Farms
                    </span>
                  </div>

                  {/* Office Name */}
                  <h4 className="mt-2.5 text-sm font-bold text-foreground">
                    {office.name}
                  </h4>

                  {/* Administrative Division Structure (CustomerAddress) */}
                  <div className="mt-3 space-y-1.5 rounded-xl border border-border bg-surface/80 p-2.5 text-xs">
                    <div className="flex flex-wrap gap-2 items-center justify-between">
                      <span className="text-muted">Division:</span>
                      <span className="font-semibold text-foreground">
                        {address.division}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 items-center justify-between">
                      <span className="text-muted">District (Zila):</span>
                      <span className="font-semibold text-foreground">
                        {address.district}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 items-center justify-between">
                      <span className="text-muted">Upazila (Thana):</span>
                      <span className="font-semibold text-foreground">
                        {address.upazila}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 items-center justify-between">
                      <span className="text-muted">Postal Code:</span>
                      <span className="font-mono font-semibold text-foreground">
                        {address.postalCode}
                      </span>
                    </div>
                  </div>

                  {/* Full Street Address */}
                  <p className="mt-2 text-xs leading-relaxed text-muted">
                    <MapPin className="mr-1 inline-block size-3 text-foreground" />
                    {address.streetAddress}, {address.area}
                  </p>
                  {address.landmark && (
                    <p className="mt-1 text-xs text-muted italic">
                      Landmark: {address.landmark}
                    </p>
                  )}
                </div>

                {/* Card Footer Actions */}
                <div className="mt-4 flex flex-wrap gap-2 items-center justify-between border-t border-border pt-3">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const fullAddr = `${address.streetAddress}, ${address.upazila}, ${address.district} - ${address.postalCode}, ${address.division}, Bangladesh`;
                      handleCopy(fullAddr, `${office.name} address`);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-foreground hover:underline"
                  >
                    <Copy className="size-3" />
                    <span>Copy Address</span>
                  </button>

                  <a
                    href={office.directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-foreground hover:underline"
                  >
                    <span>Directions</span>
                    <ExternalLink className="size-3" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* 4. Business Working Hours Card */}
      <Card className="rounded-lg border border-border bg-surface p-6 transition-all sm:p-7 col-span-full">
        <div className="flex flex-wrap gap-2 items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-md bg-surface-secondary text-foreground">
              <Clock className="size-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-foreground">
                Business Working Hours
              </h3>
              <p className="text-xs text-muted">
                {workingHours.timezone}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
            Open Today
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {/* Weekdays */}
          <div className="rounded-md border border-border bg-surface-secondary p-3.5">
            <span className="text-xs font-bold text-foreground">
              {workingHours.weekdays.days}
            </span>
            <div className="mt-1 text-base font-semibold text-foreground">
              {workingHours.weekdays.hours}
            </div>
            <p className="mt-1 text-xs text-muted">
              {workingHours.weekdays.status}
            </p>
          </div>

          {/* Saturday */}
          <div className="rounded-md border border-border bg-surface-secondary p-3.5">
            <span className="text-xs font-bold text-foreground">
              {workingHours.saturday.days}
            </span>
            <div className="mt-1 text-base font-semibold text-foreground">
              {workingHours.saturday.hours}
            </div>
            <p className="mt-1 text-xs text-muted">
              {workingHours.saturday.status}
            </p>
          </div>

          {/* Friday */}
          <div className="rounded-md border border-border bg-surface-secondary p-3.5">
            <span className="text-xs font-bold text-foreground">
              {workingHours.friday.days}
            </span>
            <div className="mt-1 text-base font-semibold text-amber-700 dark:text-amber-400">
              {workingHours.friday.hours}
            </div>
            <p className="mt-1 text-xs text-muted">
              {workingHours.friday.status}
            </p>
          </div>
        </div>

        <p className="mt-3.5 flex items-center gap-1.5 text-xs text-muted">
          <ShieldCheck className="size-4 shrink-0 text-emerald-600" />
          <span>{workingHours.note}</span>
        </p>
      </Card>
    </>
  );
}
