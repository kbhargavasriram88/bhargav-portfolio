import Link from "next/link";
import { Mail, ArrowUp, Phone, MessageSquare } from "lucide-react";
import { FaGithub, FaLinkedin } from "react-icons/fa";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Footer() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="container mx-auto px-4 md:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-4">
            <Link href="/portfolio" className="inline-flex items-center">
              <span className="text-sm font-semibold tracking-tight text-foreground">
                Kadali Bhargava Sri Ram
              </span>
            </Link>
            <p className="text-sm text-muted-foreground max-w-sm leading-relaxed">
              Building scalable web applications and intelligent digital experiences.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-medium text-foreground">Quick links</h4>
            <nav className="flex flex-col space-y-2">
              <Link href="/portfolio#about" className="text-sm text-muted-foreground hover:text-foreground transition-colors">About</Link>
              <Link href="/portfolio#projects" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Projects</Link>
              <Link href="/portfolio#services" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Services</Link>
              <Link href="/portfolio#contact" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Contact</Link>
              <Link href="/" className="text-sm text-primary hover:underline transition-colors">All Portfolios</Link>
              <Link href="/video-editor" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Video Editor Portfolio</Link>
              <a href="tel:+918332924488" className="text-xs font-mono text-primary hover:underline flex items-center gap-1.5 pt-1 tabular-nums">
                <Phone className="w-3.5 h-3.5" strokeWidth={1.5} /> +91 8332924488
              </a>
            </nav>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-medium text-foreground">Connect</h4>
            <div className="flex items-center space-x-4">
              <Link href="https://github.com" target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground transition-colors">
                <FaGithub className="h-4 w-4" />
                <span className="sr-only">GitHub</span>
              </Link>
              <Link href="https://linkedin.com" target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground transition-colors">
                <FaLinkedin className="h-4 w-4" />
                <span className="sr-only">LinkedIn</span>
              </Link>
              <Link href="https://wa.me/918332924488" target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors" title="WhatsApp: +91 8332924488">
                <MessageSquare className="h-4 w-4" strokeWidth={1.5} />
                <span className="sr-only">WhatsApp (+91 8332924488)</span>
              </Link>
              <Link href="mailto:k.bhargavasriram88@gmail.com" className="text-muted-foreground hover:text-foreground transition-colors">
                <Mail className="h-4 w-4" strokeWidth={1.5} />
                <span className="sr-only">Email</span>
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-border flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Bhargava Sri Ram. All rights reserved.
          </p>
          <Link href="#" className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "rounded-lg h-8 w-8")}>
            <ArrowUp className="h-4 w-4" strokeWidth={1.5} />
            <span className="sr-only">Back to top</span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
