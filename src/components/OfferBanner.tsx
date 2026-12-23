"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { X, Copy, Check, ArrowRight } from "lucide-react";

export interface OfferBannerProps {
  offer?: {
    enabled?: boolean;
    title?: string;
    description?: string;
    badgeText?: string;
    buttonText?: string;
    buttonLink?: string;
    discountCode?: string;
  } | null;
  requestForm?: any;
}

export function OfferBanner({ offer }: OfferBannerProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!offer?.enabled) {
      setIsVisible(false);
      return;
    }

    const isDismissed = sessionStorage.getItem("offer_banner_dismissed");
    if (!isDismissed) {
      setIsVisible(true);
    }
  }, [offer]);

  const handleDismiss = () => {
    setIsVisible(false);
    sessionStorage.setItem("offer_banner_dismissed", "true");
  };

  const handleCopyCode = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (offer?.discountCode) {
      navigator.clipboard.writeText(offer.discountCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  if (!offer?.enabled || !isVisible) {
    return null;
  }

  return (
    <div className="w-full border-b border-border bg-card text-card-foreground">
      <div className="container mx-auto px-4 md:px-6 py-2 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-3 flex-wrap justify-center sm:justify-start text-center sm:text-left">
          {offer.badgeText && (
            <span className="inline-flex items-center rounded-md border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs font-mono font-medium text-primary">
              {offer.badgeText}
            </span>
          )}

          <span className="font-medium text-foreground text-sm">
            {offer.title || "Special offer"}
          </span>

          {offer.description && (
            <span className="text-muted-foreground text-xs hidden xl:inline border-l border-border pl-3">
              {offer.description}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {offer.discountCode && (
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono rounded-md bg-muted hover:bg-muted/80 border border-border text-foreground transition-colors cursor-pointer"
              title="Copy promo code"
            >
              <span className="text-muted-foreground">Code:</span>
              <span className="font-medium text-primary">{offer.discountCode}</span>
              {copied ? (
                <span className="inline-flex items-center gap-1 text-primary font-sans text-xs">
                  <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Copied</span>
                </span>
              ) : (
                <Copy className="w-3.5 h-3.5 text-muted-foreground" strokeWidth={1.5} />
              )}
            </button>
          )}

          <Link
            href="/portfolio/request-website"
            className="inline-flex items-center justify-center h-8 px-3 text-xs font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors gap-1.5 cursor-pointer"
          >
            <span>{offer.buttonText || "Claim offer"}</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </Link>

          <button
            type="button"
            onClick={handleDismiss}
            className="p-1 text-muted-foreground hover:text-foreground rounded-md hover:bg-muted transition-colors cursor-pointer"
            aria-label="Dismiss banner"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
}
