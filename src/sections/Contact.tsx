"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Send, MessageSquare, CheckCircle2, Mail, Phone, MapPin, Copy, Check } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import Link from "next/link";
import { submitContactForm } from "@/actions/contact";

const formSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  subject: z.string().min(5, "Subject must be at least 5 characters"),
  message: z.string().min(10, "Message must be at least 10 characters"),
});

interface ContactSectionProps {
  settings: any;
}

export function ContactSection({ settings }: ContactSectionProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [copiedField, setCopiedField] = React.useState<"email" | "phone" | null>(null);

  const socials = settings?.socialLinks || {
    github: "https://github.com",
    linkedin: "https://linkedin.com",
    email: "mailto:k.bhargavasriram88@gmail.com",
    whatsapp: "https://wa.me/918332924488",
  };
  const emailAddress = (socials.email || "k.bhargavasriram88@gmail.com").replace("mailto:", "");
  const [isSuccess, setIsSuccess] = React.useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      subject: "",
      message: "",
    },
  });

  React.useEffect(() => {
    const handlePackageSelect = (event: Event) => {
      const customEvent = event as CustomEvent<{ packageName?: string }>;
      const pkg = customEvent.detail?.packageName;
      if (pkg) {
        form.setValue("subject", `Inquiry: ${pkg}`);
      }
    };
    window.addEventListener("bhargav:select-package", handlePackageSelect);
    return () => window.removeEventListener("bhargav:select-package", handlePackageSelect);
  }, [form]);

  const handleCopy = (value: string, field: "email" | "phone") => {
    navigator.clipboard.writeText(value);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);
    const result = await submitContactForm(values);
    setIsSubmitting(false);

    if (result.success) {
      setIsSuccess(true);
      form.reset();
      setTimeout(() => setIsSuccess(false), 5000);
    } else {
      console.error(result.error);
      // Optional: Add toast notification for error
    }
  }

  return (
    <section id="contact" className="py-20 md:py-24 bg-background relative">
      {/* Floating WhatsApp Button */}
      <Link
        href="https://wa.me/918332924488"
        target="_blank"
        rel="noreferrer"
        className="fixed bottom-6 right-6 z-50 bg-primary text-primary-foreground p-3.5 rounded-xl border border-border shadow-md hover:bg-primary/90 transition-colors flex items-center justify-center"
      >
        <MessageSquare className="w-5 h-5" strokeWidth={1.5} />
        <span className="sr-only">WhatsApp (+91 8332924488)</span>
      </Link>

      <div className="container mx-auto px-4 md:px-6">
        <div className="max-w-2xl mb-12 space-y-3">
          <p className="text-xs font-mono text-primary">08 // CONTACT</p>
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground">Get in Touch</h2>
          <p className="text-muted-foreground text-base leading-relaxed">
            Have a project in mind or want to collaborate? Send a message below.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 max-w-6xl">
          {/* Left: Contact Information */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-8"
          >
            <div className="space-y-2">
              <h3 className="text-xl font-semibold text-foreground">Contact Information</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Fill out the form and I will respond within 24 hours. You can also reach me directly by email or phone.
              </p>
            </div>

            <div className="space-y-5">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-muted border border-border rounded-lg flex items-center justify-center text-muted-foreground shrink-0">
                  <Mail className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-medium text-foreground">Email</h4>
                  <div className="flex items-center gap-2 flex-wrap">
                    <a
                      href={`mailto:${emailAddress}`}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors break-all"
                    >
                      {emailAddress}
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopy(emailAddress, "email")}
                      aria-label="Copy email address"
                      className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 text-[11px] font-mono text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    >
                      {copiedField === "email" ? (
                        <>
                          <Check className="w-3 h-3 text-primary" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-muted border border-border rounded-lg flex items-center justify-center text-muted-foreground shrink-0">
                  <Phone className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-foreground">Phone &amp; WhatsApp</h4>
                  <div className="flex items-center gap-2 flex-wrap">
                    <a
                      href="tel:+918332924488"
                      className="text-sm font-mono tabular-nums text-muted-foreground hover:text-foreground transition-colors"
                    >
                      +91 8332924488
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopy("+91 8332924488", "phone")}
                      aria-label="Copy phone number"
                      className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 text-[11px] font-mono text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    >
                      {copiedField === "phone" ? (
                        <>
                          <Check className="w-3 h-3 text-primary" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Copy
                        </>
                      )}
                    </button>
                  </div>
                  <a
                    href="https://wa.me/918332924488"
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline text-xs font-medium mt-1 inline-block"
                  >
                    Chat on WhatsApp →
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-muted border border-border rounded-lg flex items-center justify-center text-muted-foreground shrink-0">
                  <MapPin className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-foreground">Location</h4>
                  <p className="text-sm text-muted-foreground">Andhra Pradesh, India (Remote Available)</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right: Contact Form */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.35, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
          >
            <Card className="border-border bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none">
              <CardContent className="p-6 md:p-8">
                {isSuccess ? (
                  <div className="h-full min-h-[360px] flex flex-col items-center justify-center space-y-4 text-center">
                    <div className="w-12 h-12 bg-primary/10 border border-primary/20 rounded-xl flex items-center justify-center text-primary">
                      <CheckCircle2 className="w-6 h-6" strokeWidth={1.5} />
                    </div>
                    <h3 className="text-xl font-medium text-foreground">Message Sent</h3>
                    <p className="text-sm text-muted-foreground">Thank you for reaching out. I will get back to you soon.</p>
                    <Button variant="outline" onClick={() => setIsSuccess(false)} className="mt-2 rounded-lg">
                      Send another message
                    </Button>
                  </div>
                ) : (
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Name</FormLabel>
                              <FormControl>
                                <Input id="contact-name" placeholder="Your name" {...field} className="bg-background rounded-lg" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="email"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Email</FormLabel>
                              <FormControl>
                                <Input type="email" placeholder="you@example.com" {...field} className="bg-background rounded-lg" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="subject"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Package / Subject</FormLabel>
                            <FormControl>
                              <Input placeholder="Starter Package / Project Inquiry" {...field} className="bg-background rounded-lg" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="message"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Message</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="Project details, timeline, and goals"
                                className="min-h-[140px] resize-none bg-background rounded-lg"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <Button type="submit" className="w-full rounded-lg h-11 text-sm font-medium" disabled={isSubmitting}>
                        {isSubmitting ? (
                          <span className="flex items-center gap-2">
                            <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                            Sending
                          </span>
                        ) : (
                          <span className="flex items-center gap-2">
                            <Send className="w-4 h-4" strokeWidth={1.5} /> Send Message
                          </span>
                        )}
                      </Button>
                    </form>
                  </Form>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
