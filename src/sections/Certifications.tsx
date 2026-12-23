"use client";

import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ExternalLink, Award } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

interface CertificationsSectionProps {
  certificates: any[];
}

export function CertificationsSection({ certificates = [] }: CertificationsSectionProps) {
  return (
    <section id="certifications" className="py-20 md:py-24 border-b border-border bg-background">
      <div className="container mx-auto px-4 md:px-6">
        <div className="max-w-2xl mb-12 space-y-3">
          <p className="text-xs font-mono text-primary">06 // CERTIFICATIONS</p>
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground">Certifications</h2>
          <p className="text-muted-foreground text-base leading-relaxed">
            Continuous learning and verified technical credentials.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {certificates.map((cert: any, index: number) => (
            <motion.div
              key={cert.title}
              initial={{ opacity: 0, y: 8 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: Math.min(index, 5) * 0.05, ease: [0.22, 1, 0.36, 1] }}
            >
              <Card className="overflow-hidden h-full flex flex-col border-border bg-card hover:border-primary/40 transition-colors duration-150 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none">
                <div className="relative w-full aspect-[16/10] bg-muted overflow-hidden border-b border-border flex items-center justify-center">
                  {cert.imageUrl ? (
                    <img
                      src={cert.imageUrl}
                      alt={cert.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <Award className="w-8 h-8 text-muted-foreground" strokeWidth={1.5} />
                  )}
                </div>
                <CardContent className="p-6 flex-1 flex flex-col space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs font-mono text-muted-foreground">
                    <span className="text-primary">{cert.issuer}</span>
                    {cert.date && (
                      <span>
                        {new Date(cert.date).toLocaleDateString(undefined, { month: "short", year: "numeric" })}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-medium text-foreground line-clamp-2 flex-1">{cert.title}</h3>
                  {cert.certificateUrl && (
                    <Link
                      href={cert.certificateUrl}
                      target="_blank"
                      className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-full mt-3 rounded-lg h-9 text-xs font-medium gap-1.5")}
                    >
                      <span>View Certificate</span>
                      <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </Link>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
