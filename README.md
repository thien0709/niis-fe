<div align="center">

# `niis-fe`

**Modern Full-Stack Technical Blogging Frontend for [niis.is-a.dev](https://niis.is-a.dev)**

[![Next.js](https://img.shields.io/badge/Next.js-16.1-000000?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-New%20York-000000?style=flat-square&logo=shadcnui&logoColor=white)](https://ui.shadcn.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

</div>

---

## Overview

`niis-fe` is the frontend web application for the **niis** technical blogging platform, built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, and **Tailwind CSS v4**. It connects to the Rust/Axum backend ([`niis-be`](https://github.com/thien0709/niis-be)) via a **Backend-for-Frontend (BFF) API proxy** and **HTTP-only cookie authentication**, and integrates with **Supabase Storage** for optimized WebP image uploads.

Designed with a unified **JetBrains Mono** developer aesthetic, smooth circular light/dark theme transitions, full **Vietnamese / English (VI/EN)** bilingual support, and a unified **Chim Lạc Đông Sơn** global loading overlay across route transitions and data fetches.

---

## Table of Contents

- [Key Features](#key-features)
- [Architecture](#architecture)
- [Application Routes](#application-routes)
- [Project Structure](#project-structure)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Available Scripts](#available-scripts)
- [Deployment Checklist](#deployment-checklist)
- [Related Repository](#related-repository)
- [Author & License](#author--license)

---

## Key Features

- **Markdown Publishing Studio (`/blog/new` & `/blog/me`)**:
  - Three editing modes: **Write**, **Split Live Preview**, and **Full Preview** with GitHub Flavored Markdown (`remark-gfm`) and syntax-highlighted code blocks (`react-syntax-highlighter` + one-click Copy).
  - Starter templates, formatting toolbar, drag-and-drop / clipboard paste (`Ctrl+V`) image attachment with client-side WebP compression, `.md` file import, and automatic local draft recovery.
  - Personal dashboard (`/blog/me`) to filter, edit, publish/unpublish, and delete drafts & published articles.
- **Reading & Community Engagement (`/blog`, `/blog/[slug]`, `/blog/saved`)**:
  - Multi-layout post browser (**Grid**, **List**, **Horizontal Carousel**), category filter pills, live search, and pagination.
  - Sticky interactive toolbar on article pages: optimistic **Like**, **Bookmark/Save**, **Share** (Copy link, Facebook, X, LinkedIn, Native Web Share), and **Reddit-style nested comment drawer** with reply threading, lazy-loaded children, and compressed image attachments.
  - Dedicated **Saved Posts** reading list (`/blog/saved`).
- **Developer Profile & Public Author Pages (`/profile` & `/u/[username]`)**:
  - 2-column profile workspace with avatar upload (compressed & stored on Supabase Storage), display name & bio editing, account ID copy, and post/like/saved analytics.
  - Public author profile pages (`/u/[username]`) displaying bio, join date, aggregated stats, and paginated published articles.
- **Full Bilingual Support (VI / EN)**:
  - Cookie-persisted locale (`niis_locale`) synced between Server Components (`<T />`) and Client Components (`useLanguage()`), switching smoothly without jarring full-page reloads.
- **Unified UX & Brand Identity**:
  - Single full-screen blurred **Chim Lạc Đông Sơn** loading overlay (`LoadingProvider` + `NavigationLoader` + `app/loading.tsx`) that stays seamless across route transitions, language switches, and page-level API fetches.
  - Light / Dark mode toggle powered by `next-themes` with View Transitions API circular reveal animation.
  - Mobile-first responsive navigation drawer and unified **JetBrains Mono** typography (Latin + Vietnamese).
- **Security-First BFF Layer**:
  - JWT tokens are stored exclusively in `HttpOnly`, `SameSite=Lax` cookies via Next.js Server Actions (`src/lib/auth-actions.ts`).
  - Client requests flow through `/api/[...path]`, which attaches the `Authorization: Bearer <token>` header server-side before forwarding to `niis-be`—preventing client-side token exposure.
  - Supabase Storage keys remain strictly server-side inside `/api/upload/*` route handlers.

---

## Architecture

```mermaid
flowchart LR
    Browser["Browser (React 19 UI)"] -->|"Client Requests (/api/*)"| BFF["Next.js Route Handlers\n(/api/[...path] · /api/upload/*)"]
    Browser -->|"Server Actions (Login/Register/Logout)"| Actions["Next.js Server Actions\n(HttpOnly JWT Cookie)"]
    Browser -->|"SSR / RSC Navigation"| Pages["App Router Server Components\n(serverApi.ts)"]
    BFF -->|"Bearer JWT Forwarded"| Backend["niis-be\n(Rust + Axum API)"]
    Actions --> Backend
    Pages --> Backend
    BFF -->|"Service Key (Server-Only)"| Storage[("Supabase Storage\n(Avatars & Comment Images)")]
```

---

## Application Routes

| Route | Rendering | Auth | Description |
| :--- | :--- | :--- | :--- |
| `/` | SSR (`force-dynamic`) | Public | Landing page with hero, category strip, featured post, and recent posts |
| `/blog` | SSR + Client | Public | Paginated blog feed with search, category filter, and Grid/List/Carousel modes |
| `/blog/[slug]` | SSR | Public / Optional | Full Markdown article view, sticky action toolbar, and nested comment drawer |
| `/blog/new` | SSR Guard + Client | Authenticated | Full-featured Markdown editor (write, split preview, templates, `.md` import) |
| `/blog/me` | SSR Guard + Client | Authenticated | Personal article management (published & drafts) |
| `/blog/saved` | SSR Guard + Client | Authenticated | Bookmarked posts reading list |
| `/category` | SSR + Client | Public / Admin | Browse posts by category; Admin CRUD dialogs for categories |
| `/profile` | Client | Authenticated | 2-column account settings, avatar upload, bio editor, and stats |
| `/u/[username]` | SSR (`force-dynamic`) | Public | Public author profile and paginated published posts |
| `/about` | Static / SSR | Public | Developer biography and tech stack overview |
| `/auth/login`, `/auth/register` | Client | Public | Authentication forms backed by Server Actions |
| `/api/[...path]` | Route Handler | BFF Proxy | Forwards client API calls to `niis-be` with server-attached JWT cookie |
| `/api/upload/avatar` | Route Handler | Authenticated | Validates & uploads compressed avatars to Supabase Storage |
| `/api/upload/comment-image` | Route Handler | Authenticated | Validates & uploads compressed comment images to Supabase Storage |

---

## Project Structure

```text
niis-fe/
├── public/
│   └── images/
│       └── chim-lac.png             # Transparent Đông Sơn Chim Lạc emblem for loader
├── src/
│   ├── app/
│   │   ├── layout.tsx               # Root layout: JetBrains Mono, Theme/Language/Loading/Auth providers
│   │   ├── loading.tsx              # Root Suspense fallback (integrated with LoadingProvider)
│   │   ├── globals.css              # Tailwind v4 theme tokens & Chim Lạc keyframes
│   │   ├── page.tsx                 # Home page
│   │   ├── sitemap.ts               # XML sitemap (/, /about, /blog)
│   │   ├── favicon.ico / icon.png / apple-icon.png
│   │   ├── api/
│   │   │   ├── [...path]/route.ts   # BFF proxy to niis-be
│   │   │   └── upload/              # Server-side Supabase Storage upload handlers
│   │   ├── auth/                    # Login & Register pages
│   │   ├── blog/                    # Feed, [slug], new, me, saved
│   │   ├── category/                # Category directory & admin management
│   │   ├── profile/                 # Private 2-column profile dashboard
│   │   ├── u/[username]/            # Public author profile page
│   │   └── about/                   # About page
│   ├── components/
│   │   ├── auth/                    # LoginForm, RegisterForm
│   │   ├── blog/                    # PostEditor, PostListView, PostCard, MyPostsView, SavedPostsView,
│   │   │                            # PostActionToolbar, CommentSection, MarkdownRenderer, CodeBlock
│   │   ├── category/                # CategoryView
│   │   ├── providers/               # AuthProvider, LanguageProvider, LoadingProvider
│   │   ├── shared/                  # Header, ChimLacLoader, NavigationLoader, LanguageSwitcher, ThemeToggle, T
│   │   └── ui/                      # Radix / shadcn UI primitives
│   ├── lib/
│   │   ├── auth-actions.ts          # Server Actions for login/register/logout & cookie sync
│   │   ├── clientApi.ts             # Axios client targeting /api BFF proxy
│   │   ├── serverApi.ts             # Server-side fetch helpers targeting niis-be
│   │   ├── i18n.ts                  # VI / EN translation dictionary
│   │   ├── locale-server.ts         # Server-side locale cookie reader
│   │   └── image-utils.ts           # Client-side canvas WebP/JPEG compression
│   └── types/                       # Shared TypeScript interfaces matching niis-be contracts
├── .env.example                     # Environment variable template
├── components.json                  # shadcn/ui configuration (new-york style)
├── next.config.ts
├── package.json
└── tsconfig.json
```

---

## Tech Stack

| Category | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Framework** | Next.js (App Router) | `16.1.6` | SSR, RSC, Server Actions, BFF API Route Handlers |
| **UI Library** | React | `19.2.3` | Component architecture & transitions |
| **Language** | TypeScript | `5` | End-to-end static type safety |
| **Styling** | Tailwind CSS + `tw-animate-css` | `v4` | Utility-first styling & custom animations |
| **UI Components** | shadcn/ui (Radix UI) + `lucide-react` | `1.4.3` / `0.563.0` | Accessible dialogs, dropdowns, avatars, icons |
| **Markdown** | `react-markdown` + `remark-gfm` + `react-syntax-highlighter` | `10.1` / `4.0` / `16.1` | Rich technical article rendering & syntax highlighting |
| **HTTP Client** | `axios` | `1.13.6` | Client-side API requests through `/api` BFF proxy |
| **Theming** | `next-themes` | `0.4.6` | Light/Dark/System theme persistence |

---

## Getting Started

### Prerequisites

- **Node.js 20+** and **npm** (or pnpm/bun)
- A running instance of [`niis-be`](https://github.com/thien0709/niis-be) (default: `http://localhost:8080`)
- *(Optional, for avatar & comment image uploads)* A **Supabase Storage** public bucket (default name: `comment-images`)

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/thien0709/niis-fe.git
cd niis-fe
npm install
```

### 2. Configure Environment Variables

```bash
cp .env.example .env
```

Edit `.env` with your local `niis-be` URL and Supabase Storage credentials (see table below).

### 3. Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Environment Variables

See [`.env.example`](.env.example) for the template.

| Variable | Required | Default | Scope | Description |
| :--- | :---: | :--- | :--- | :--- |
| `NEXT_PUBLIC_BACKEND_URL` | **Yes** | — | Server (SSR, Server Actions, BFF Proxy) | Base URL of `niis-be` including `/api/v1` (e.g., `http://localhost:8080/api/v1`) |
| `SUPABASE_URL` | Optional* | — | Server-only | Supabase project URL (`https://<project-ref>.supabase.co`) |
| `SUPABASE_SECRET_KEY` | Optional* | — | Server-only | Supabase secret / service-role key (also falls back to `SUPABASE_SERVICE_ROLE_KEY`) |
| `SUPABASE_COMMENT_BUCKET` | No | `comment-images` | Server-only | Public Supabase Storage bucket name for comment images & user avatars |

*\*Required only if you want to enable avatar uploads and comment image attachments.*

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Next.js development server on `http://localhost:3000` |
| `npm run build` | Build optimized production bundle |
| `npm run start` | Start production server from `.next` build |
| `npm run lint` | Run ESLint (`eslint-config-next`) |
| `npx tsc --noEmit` | Run strict TypeScript type checking |

---

## Deployment Checklist

- Set `NEXT_PUBLIC_BACKEND_URL` to your production `niis-be` endpoint (e.g., `https://api.niis.is-a.dev/api/v1`).
- Ensure your production frontend origin (e.g., `https://niis.is-a.dev`) is included in `niis-be`'s `CORS_ORIGINS`.
- Configure `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, and `SUPABASE_COMMENT_BUCKET` as encrypted server-side environment secrets in Vercel / your hosting provider—never expose `SUPABASE_SECRET_KEY` with a `NEXT_PUBLIC_` prefix.
- Verify `npm run build` and `npx tsc --noEmit` pass with zero errors before deploying.

---

## Related Repository

- **Backend API (Rust + Axum + PostgreSQL)**: [`thien0709/niis-be`](https://github.com/thien0709/niis-be)

---

## Author & License

Built & maintained by **Bach Xuan Thien** ([@thien0709](https://github.com/thien0709)) · [niis.is-a.dev](https://niis.is-a.dev)

Licensed under the [MIT License](LICENSE).
