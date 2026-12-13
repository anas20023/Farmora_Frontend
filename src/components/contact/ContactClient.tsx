"use client";

import { useState } from "react";
import type { ContactPageData, OfficeLocation } from "@/types/contact";
import ContactHero from "./ContactHero";
import ContactFormCard from "./ContactFormCard";
import InfoCardsGrid from "./InfoCardsGrid";
import MapSection from "./MapSection";
import FaqSection from "./FaqSection";

interface ContactClientProps {
  data: ContactPageData;
}

export default function ContactClient({ data }: ContactClientProps) {
  const { phones, emails, workingHours, offices, faqs } = data;
  const [selectedOffice, setSelectedOffice] = useState<OfficeLocation>(offices[0]);

  const handleSelectOffice = (office: OfficeLocation) => {
    setSelectedOffice(office);
    const mapElement = document.getElementById("interactive-map-section");
    if (mapElement) {
      mapElement.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="contact-page flex w-full flex-col bg-background text-foreground transition-colors duration-200">
      {/* 1. Hero Section */}
      <ContactHero />

      <div className="mx-auto w-full max-w-7xl space-y-8 px-4 pb-12 sm:px-6 lg:px-8">
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <ContactFormCard supportEmail={emails[0].email} />
          <InfoCardsGrid
            phones={phones}
            emails={emails}
            workingHours={workingHours}
            offices={offices}
            onSelectOffice={handleSelectOffice}
            selectedOfficeId={selectedOffice.id}
          />
        </div>

        {/* 3. Interactive Map Section */}
        <div id="interactive-map-section" className="w-full">
          <MapSection
            offices={offices}
            selectedOffice={selectedOffice}
            onSelectOffice={setSelectedOffice}
          />
        </div>

        {/* 4. FAQ Accordion Section */}
        <div className="w-full">
          <FaqSection faqs={faqs} />
        </div>
      </div>
    </div>
  );
}
