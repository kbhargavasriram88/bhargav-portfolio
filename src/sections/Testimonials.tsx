"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Quote, ChevronLeft, ChevronRight, Users, CheckCircle, Star, Heart } from "lucide-react";
import { FaQuoteLeft } from "react-icons/fa";
import { cn } from "@/lib/utils";

interface TestimonialsSectionProps {
  testimonials?: any[];
  projectsCount?: number;
  stats?: {
    happyClients?: string;
    projectsCompleted?: string;
    averageRating?: string;
    clientSatisfaction?: string;
  };
}

const DEFAULT_TESTIMONIALS = [
  {
    name: "pvvvara prasad",
    role: "correspondent",
    type: "Client",
    rating: 5,
    content: "Did very excellent work and friendly going",
  },
  {
    name: "Murali",
    role: "Sun Nexus Solutions",
    type: "Colleague",
    rating: 4,
    content: "Satisfying work Bhargav",
  },
];

export function TestimonialsSection({ 
  testimonials = [],
  projectsCount = 0,
  stats 
}: TestimonialsSectionProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const displayTestimonials =
    testimonials && testimonials.length > 0 ? testimonials : DEFAULT_TESTIMONIALS;

  // Dynamic calculations grounded in real testimonial and project data
  const totalReviewsCount = displayTestimonials.length;
  const happyClientsValue = stats?.happyClients || (totalReviewsCount > 0 ? `${totalReviewsCount}+` : "2+");
  const projectsCompletedValue = stats?.projectsCompleted || (projectsCount > 0 ? `${projectsCount}+` : "7+");

  const ratings = displayTestimonials.map((t) => Number(t.rating) || 5);
  const computedAverage = ratings.length > 0
    ? (ratings.reduce((sum, r) => sum + r, 0) / ratings.length).toFixed(1)
    : "4.5";
  const averageRatingValue = stats?.averageRating || computedAverage;

  const positiveReviews = ratings.filter((r) => r >= 4).length;
  const computedSatisfaction = ratings.length > 0
    ? `${Math.round((positiveReviews / ratings.length) * 100)}%`
    : "100%";
  const satisfactionValue = stats?.clientSatisfaction || computedSatisfaction;

  const scrollLeft = () => {
    if (containerRef.current) {
      containerRef.current.scrollBy({ left: -350, behavior: "smooth" });
    }
  };

  const scrollRight = () => {
    if (containerRef.current) {
      containerRef.current.scrollBy({ left: 350, behavior: "smooth" });
    }
  };

  return (
    <section id="testimonials" className="py-20 md:py-24 border-b border-border bg-muted/30">
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-mono text-primary">07 // TESTIMONIALS</p>
            <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground">
              Client &amp; Peer Feedback
            </h2>
            <p className="text-muted-foreground text-base leading-relaxed">
              Feedback from clients, mentors, and collaborators.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={scrollLeft}
              aria-label="Scroll testimonials left"
              className="w-9 h-9 rounded-lg bg-card hover:bg-muted border border-border flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={scrollRight}
              aria-label="Scroll testimonials right"
              className="w-9 h-9 rounded-lg bg-card hover:bg-muted border border-border flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* Carousel */}
        <div
          ref={containerRef}
          className="flex gap-6 overflow-x-auto pb-4 snap-x snap-mandatory hide-scrollbar"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {displayTestimonials.map((testimonial, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 8 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: Math.min(index, 4) * 0.05, ease: [0.22, 1, 0.36, 1] }}
              className="min-w-[300px] md:min-w-[360px] snap-start"
            >
              <div className="h-full bg-card border border-border p-6 rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none flex flex-col">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={cn(
                          "w-3.5 h-3.5",
                          i < testimonial.rating ? "fill-primary text-primary" : "text-muted-foreground/30"
                        )}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-mono text-muted-foreground">{testimonial.type}</span>
                </div>

                <p className="text-sm text-foreground/90 leading-relaxed mb-6 flex-1">
                  {testimonial.content}
                </p>

                <div className="flex items-center gap-3 pt-4 border-t border-border">
                  <img
                    src={
                      testimonial.imageUrl ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(testimonial.name)}&background=random`
                    }
                    alt={testimonial.name}
                    className="w-10 h-10 rounded-full object-cover border border-border"
                  />
                  <div className="min-w-0">
                    <h4 className="font-medium text-foreground text-sm truncate">{testimonial.name}</h4>
                    <p className="text-xs text-muted-foreground truncate">{testimonial.role}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Quiet Tabular Summary */}
        <div className="mt-10 rounded-2xl border border-border bg-card p-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:divide-x md:divide-border">
            <div className="space-y-1 md:pr-4">
              <p className="text-2xl font-medium tabular-nums text-foreground">{happyClientsValue}</p>
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-primary" strokeWidth={1.5} />
                Happy Clients
              </p>
            </div>
            <div className="space-y-1 md:px-4">
              <p className="text-2xl font-medium tabular-nums text-foreground">{projectsCompletedValue}</p>
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-primary" strokeWidth={1.5} />
                Projects Completed
              </p>
            </div>
            <div className="space-y-1 md:px-4">
              <p className="text-2xl font-medium tabular-nums text-foreground">{averageRatingValue}</p>
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 text-primary" strokeWidth={1.5} />
                Average Rating
              </p>
            </div>
            <div className="space-y-1 md:pl-4">
              <p className="text-2xl font-medium tabular-nums text-foreground">{satisfactionValue}</p>
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 text-primary" strokeWidth={1.5} />
                Client Satisfaction
              </p>
            </div>
          </div>
        </div>
      </div>

      <style jsx global>{`
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </section>
  );
}
