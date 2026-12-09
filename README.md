# Smith's SME — smithsme.com

**Strategy · Marketing · Execution.** A bilingual (Thai / English) blog built with [Astro](https://astro.build) and hosted on [Netlify](https://www.netlify.com).

## เขียนโพสต์ใหม่ (Write a new post)

Every post is one Markdown file in `src/content/posts/`. The file name becomes the link:
`src/content/posts/my-new-idea.md` → `smithsme.com/posts/my-new-idea/`.

### A short note (like a Facebook post)

```markdown
---
date: 2026-12-10
type: note
lang: th
topics: ["AI"]
---

เขียนสั้นๆ ตรงนี้ได้เลยครับ ไม่ต้องมีหัวข้อ
```

### An essay

```markdown
---
title: "หัวข้อบทความ"
date: 2026-12-10
type: essay            # essay | note | book
section: strategy      # strategy | marketing | execution
lang: th               # th | en | both
topics: ["Business", "Economy"]   # Business, Books, Economy, FTI, AI
tags: ["Family Business"]
cover: /images/posts/my-new-idea/01.jpg   # optional
---

เนื้อหา…
```

- **Book notes:** use `type: book` and add `book: "Book title"` and `bookAuthor: "Author"`.
- **Thai + English versions of one post:** give both files the same `translationKey: some-key`. Each one then shows a "Read in English / อ่านภาษาไทย" button.
- **Images:** put them in `public/images/posts/<post-name>/` and write `![](/images/posts/<post-name>/01.jpg)`.
- **Hide a post:** add `draft: true`.

You can edit files right on GitHub (open the file → pencil icon → Commit). Netlify rebuilds the site in about a minute.

## Run on your computer

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # builds to dist/
```

## Deploy on Netlify (one time)

1. Netlify → **Add new site → Import an existing project → GitHub** → choose `songalo555/smithsme`.
2. Build settings are read from `netlify.toml` (command `npm run build`, folder `dist`).
3. **Domain:** Site settings → Domain management → add `www.smithsme.com`, then point the domain's DNS to Netlify (Netlify shows the exact records). Do this last, once you are happy with the preview link.
4. **Newsletter sign-ups** appear under **Forms → newsletter** in Netlify.

## Old Blogger links keep working

`scripts/import_blogger.py` imported all 28 Blogger posts (2014–2020), cleaned the Word formatting, downloaded the images, and wrote `public/_redirects`, so links like `/2019/07/passing-baton.html` go to the new page with a 301 redirect.

## Things to fill in

- `public/images/smith.jpg` — your photo (then change `photo` in `src/lib/site.ts`)
- `src/pages/about.astro` and `src/pages/now.astro` — text in [brackets]
- `facebook` link in `src/lib/site.ts`
- Section and topic of each imported post were set as a first pass — change them in each file's front matter.
