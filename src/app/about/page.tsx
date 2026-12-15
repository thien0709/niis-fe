import Link from "next/link";
import {
  ArrowRight,
  Code2,
  Database,
  Layers,
  Terminal,
  Wrench,
} from "lucide-react";

import { Header } from "@/components/shared/Header";
import { T } from "@/components/shared/T";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "About Me | niis",
  description: "Full-Stack Developer, Linux Enthusiast & Custom Keyboard Builder.",
};

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground selection:bg-primary selection:text-primary-foreground">
      <Header />

      <main className="container mx-auto max-w-4xl flex-1 px-4 py-24">
        <section className="mb-20 space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-700">
          <h1 className="bg-gradient-to-b from-foreground to-muted-foreground bg-clip-text text-4xl font-bold tracking-tight text-transparent md:text-5xl">
            <T k="about.title" />
          </h1>
          <div className="prose dark:prose-invert prose-lg max-w-none space-y-4 leading-relaxed text-muted-foreground">
            <p>
              <strong className="text-foreground">
                <T k="about.tagline" />
              </strong>{" "}
              <T k="about.taglineSub" />
            </p>
            <p>
              <T k="about.p1" />
            </p>
            <p>
              <T k="about.p2" />
            </p>
          </div>
        </section>

        <section className="mb-20 fill-mode-both animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200">
          <h2 className="mb-8 flex items-center gap-2 text-2xl font-bold text-foreground">
            <Terminal className="text-green-500" />
            <T k="about.arsenal" />
          </h2>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Languages */}
            <div className="rounded-2xl border border-border bg-card p-6 transition-colors hover:border-muted-foreground">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-amber-400">
                <Code2 size={20} />
              </div>
              <h3 className="mb-2 text-xl font-bold text-foreground">
                <T k="about.languagesTitle" />
              </h3>
              <p className="mb-4 text-sm text-muted-foreground">
                <T k="about.languagesDesc" />
              </p>
              <div className="flex flex-wrap gap-2">
                {["Java", "Kotlin","TypeScript", "Rust", "JavaScript","C++"].map((tag) => (
                  <span
                    key={tag}
                    className="rounded border border-border bg-muted px-2 py-1 text-xs text-muted-foreground"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Frameworks */}
            <div className="rounded-2xl border border-border bg-card p-6 transition-colors hover:border-muted-foreground">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-purple-400">
                <Layers size={20} />
              </div>
              <h3 className="mb-2 text-xl font-bold text-foreground">
                <T k="about.frameworksTitle" />
              </h3>
              <p className="mb-4 text-sm text-muted-foreground">
                <T k="about.frameworksDesc" />
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  "Spring Boot",
                  "Axum",
                  "Jetpack Compose",
                  "React",
                  "Next.js",
                ].map((tag) => (
                  <span
                    key={tag}
                    className="rounded border border-border bg-muted px-2 py-1 text-xs text-muted-foreground"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Databases */}
            <div className="rounded-2xl border border-border bg-card p-6 transition-colors hover:border-muted-foreground">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-blue-400">
                <Database size={20} />
              </div>
              <h3 className="mb-2 text-xl font-bold text-foreground">
                <T k="about.databasesTitle" />
              </h3>
              <p className="mb-4 text-sm text-muted-foreground">
                <T k="about.databasesDesc" />
              </p>
              <div className="flex flex-wrap gap-2">
                {["MySQL", "PostgreSQL", "Firebase", "Supabase"].map((tag) => (
                  <span
                    key={tag}
                    className="rounded border border-border bg-muted px-2 py-1 text-xs text-muted-foreground"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Tools & Architecture */}
            <div className="rounded-2xl border border-border bg-card p-6 transition-colors hover:border-muted-foreground">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-emerald-400">
                <Wrench size={20} />
              </div>
              <h3 className="mb-2 text-xl font-bold text-foreground">
                <T k="about.toolsTitle" />
              </h3>
              <p className="mb-4 text-sm text-muted-foreground">
                <T k="about.toolsDesc" />
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  "MVC",
                  "MVVM",
                  "Git",
                  "GitHub",
                  "GitLab",
                  "Postman",
                  "Neovim",
                  "Arch Linux",
                ].map((tag) => (
                  <span
                    key={tag}
                    className="rounded border border-border bg-muted px-2 py-1 text-xs text-muted-foreground"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="fill-mode-both border-t border-border py-12 text-center animate-in fade-in slide-in-from-bottom-8 duration-700 delay-300">
          <h2 className="mb-6 text-3xl font-bold text-foreground">
            <T k="about.ctaTitle" />
          </h2>
          <div className="flex justify-center gap-4">
            <Link href="mailto:thien070904@gmail.com">
              <Button className="rounded-full px-8">
                <T k="about.contactMe" />
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
