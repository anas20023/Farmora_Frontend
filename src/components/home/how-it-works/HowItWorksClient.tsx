"use client";

import Image from "next/image";
import type { HowItWorksData } from "@/types/how-it-works";

interface HowItWorksClientProps {
  data: HowItWorksData;
}

export default function HowItWorksClient({ data }: HowItWorksClientProps) {
  const images = ["/farms/sonargaon-heritage.jpg", "/crops/bell-peppers.jpg", "/crops/rice.jpg"];
  return (
    <section id="how-it-works" className="bg-surface-secondary">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2>How Farmora Works</h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          {data.steps.map((step, index) => (
            <li key={step.id} className="produce-card">
              <div className="relative aspect-[2/1] md:aspect-[4/3]">
                <Image src={images[index]} alt="" fill sizes="(min-width:768px) 31vw, 100vw" className="object-cover" />
              </div>
              <h3 className="mx-5 mt-5 text-xl font-semibold">{step.title}</h3>
              <p className="mx-5 mb-5 mt-2 leading-relaxed">{step.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
