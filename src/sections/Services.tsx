"use client";

import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, ShieldCheck, Clock, Users, Globe } from "lucide-react";
import * as Icons from "lucide-react";

interface ServicesSectionProps {
  services: any[];
  requestForm?: any;
}

const DEFAULT_SERVICES = [
  {
    title: "STARTER PACKAGE",
    basePrice: 2599,
    icon: "Layout",
    features: ["Landing Page", "Responsive Design", "Contact Form", "WhatsApp Integration"],
  },
  {
    title: "BUSINESS PACKAGE",
    basePrice: 5599,
    icon: "Globe",
    features: ["5-8 Pages", "Gallery", "SEO", "WhatsApp", "Contact Forms"],
  },
  {
    title: "PROFESSIONAL PACKAGE",
    basePrice: 8999,
    highlighted: true,
    icon: "Layers",
    features: ["Educational Website", "Restaurant Website", "Custom Sections", "Advanced UI"],
  },
  {
    title: "CUSTOM PACKAGE",
    basePrice: 0,
    icon: "Cpu",
    features: ["Price based on requirements", "Tailored Architecture", "Custom Integrations"],
  },
];

export function ServicesSection({ services = [] }: ServicesSectionProps) {
  const activeServices = services && services.length > 0 ? services : DEFAULT_SERVICES;

  const handleSelectPackage = (packageName: string) => {
    window.dispatchEvent(
      new CustomEvent("bhargav:select-package", { detail: { packageName } })
    );
    const contactEl = document.getElementById("contact");
    contactEl?.scrollIntoView({ behavior: "smooth" });
    setTimeout(() => {
      const nameInput = document.getElementById("contact-name") as HTMLInputElement | null;
      nameInput?.focus();
    }, 450);
  };

  return (
    <section id="services" className="py-20 md:py-24 border-b border-border bg-background">
      <div className="container mx-auto px-4 md:px-6">
        <div className="max-w-2xl mb-12 space-y-3">
          <p className="text-xs font-mono text-primary">04 // SERVICES</p>
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground">
            Services
          </h2>
          <p className="text-muted-foreground text-base leading-relaxed">
            Structured web development packages for businesses, creators, and teams.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {activeServices.map((service: any, index: number) => {
            const Icon = (Icons as any)[service.icon] || Globe;
            const titleUpper = String(service.title || "").toUpperCase();
            const isHighlighted =
              Boolean(service.highlighted) || titleUpper.includes("PROFESSIONAL");

            return (
              <motion.div
                key={service._id || service.title}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{
                  duration: 0.35,
                  delay: Math.min(index, 4) * 0.05,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="h-full"
              >
                <div
                  className={`h-full flex flex-col bg-card rounded-2xl p-6 transition-colors duration-150 ${
                    isHighlighted
                      ? "border-2 border-primary shadow-sm dark:shadow-none"
                      : "border border-border hover:border-primary/40 shadow-sm dark:shadow-none"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-5">
                    <div className="w-10 h-10 rounded-lg border border-border bg-muted flex items-center justify-center text-primary">
                      <Icon className="w-5 h-5" strokeWidth={1.5} />
                    </div>
                    {isHighlighted && (
                      <span className="rounded-md bg-primary/10 border border-primary/25 px-2 py-0.5 text-[11px] font-mono font-medium text-primary">
                        Popular
                      </span>
                    )}
                  </div>

                  <div className="mb-6 space-y-1">
                    <h3 className="text-base font-semibold tracking-tight text-foreground">
                      {service.title}
                    </h3>

                    <div className="pt-3">
                      {service.basePrice > 0 ? (
                        <span className="text-3xl font-mono font-semibold tabular-nums tracking-tight text-foreground">
                          ₹{service.basePrice.toLocaleString("en-IN")}
                        </span>
                      ) : (
                        <span className="text-sm font-medium text-primary">
                          Custom quote based on scope
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-border pt-5 mb-6 flex-1">
                    <p className="text-xs font-mono text-muted-foreground mb-3">Includes</p>
                    <ul className="space-y-2.5">
                      {(service.features || []).map((feature: string, i: number) => (
                        <li key={i} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                          <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" strokeWidth={1.5} />
                          <span className="leading-relaxed">{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectPackage(service.title)}
                    className={`mt-auto inline-flex items-center justify-center w-full h-10 rounded-lg text-sm font-medium transition-colors duration-150 gap-2 cursor-pointer ${
                      isHighlighted
                        ? "bg-primary text-primary-foreground hover:bg-primary/90"
                        : "border border-border bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground hover:border-primary"
                    }`}
                  >
                    <span>Choose Package</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Trust Bar + Final CTA */}
        <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-6 rounded-2xl border border-border bg-card p-6">
          <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground">
            <div className="flex items-center gap-2 text-foreground font-medium">
              <ShieldCheck className="w-4 h-4 text-primary" strokeWidth={1.5} />
              <span>Quality Websites</span>
            </div>
            <div className="flex items-center gap-2 text-foreground font-medium">
              <Clock className="w-4 h-4 text-primary" strokeWidth={1.5} />
              <span>Timely Delivery</span>
            </div>
            <div className="flex items-center gap-2 text-foreground font-medium">
              <Users className="w-4 h-4 text-primary" strokeWidth={1.5} />
              <span>Client Satisfaction</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleSelectPackage("Project Inquiry")}
            className="inline-flex items-center justify-center h-10 px-5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors gap-2 shrink-0 cursor-pointer"
          >
            <span>Start a Project</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </section>
  );
}
