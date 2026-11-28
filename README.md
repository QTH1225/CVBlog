# CVBlog

**English** | [简体中文](README.zh-CN.md)

<!-- Project badges -->
[![Version](https://img.shields.io/badge/version-1.0.1-blue.svg)](https://github.com/QTH1225/CVBlog/releases/tag/v1.0.1)
[![License](https://img.shields.io/badge/license-CC%20BY--SA%204.0-blue.svg)](LICENSE.md)
![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A522.12.0-green.svg)
![Markdown](https://img.shields.io/badge/Markdown-Content-orange.svg)
[![GitHub Downloads](https://img.shields.io/github/downloads/QTH1225/CVBlog/total?style=flat&color=blue&label=Downloads)](https://github.com/QTH1225/CVBlog/releases)
[![GitHub Stars](https://img.shields.io/github/stars/QTH1225/CVBlog?style=flat&color=red&label=Stars)](https://github.com/QTH1225/CVBlog/stargazers)

A static personal blog with a résumé homepage, projects, work experience, honors and awards, publications, extracurricular activities, and notes. The homepage keeps a compact résumé layout: a category heading and its **View all →** label share one link to the category list, while individual project and note titles open their detail pages directly. The website itself is English-only; this documentation is available in English and Chinese.

Adapted from **Vaishanth R**'s [Resume Professional Template - Software Engineer](https://www.overleaf.com/latex/templates/resume-professional-template-software-engineer/ttwtyxskrcsz). The Overleaf template page lists [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). This project's original and adapted contributions use [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); the original material and third-party resources retain their own licenses. See the attribution section below and [LICENSE.md](LICENSE.md).

## Features

- **Edit Markdown directly.** Maintain résumé entries, projects, experience, activities, and publications in documents without editing JavaScript arrays or generating source code.
- **Site settings and drafts.** Configure preview counts, description, deployment URL, footer name, and note source downloads in `content/site.md`. Mark unfinished entries `draft: true` to exclude them from the generated website.
- **Résumé styling.** Locally bundled Charter fonts, muted blue headings, thin rules, bold titles, and right-aligned dates. Shared identity headers appear on category and detail pages. Return links sit to the right of the title: details return to their category, and categories return to the résumé.
- **Mobile layout.** Contact details balance according to their number and rendered width: three short items share a row, four use 2+2, and five use 3+2 with the last row centered when space permits. Longer labels wrap into fewer items per row. Activity dates move to their own left-aligned line on phones. Automatic number/date linking is disabled where supported, while explicit contact links stay clickable.
- **Separate previews and details.** A project's `## Summary` section supplies its homepage preview; the remaining sections form the detail page. The activity preview shows only the role, club, and date.
- **Images and mathematics.** Project bodies and notes support Markdown images, KaTeX equations, code, tables, and quotations. Equations are rendered at build time and fonts are bundled locally.
- **Static output.** Generate plain HTML/CSS and assets for static hosting, offline reading, mobile layouts, and printing, without a frontend framework or an online CDN at reading time.
- **Page transitions.** An early light background and preloaded regular, bold, and italic fonts reduce loading flashes. Supporting browsers use a short native transition between same-origin pages; reduced-motion settings disable it. Contact rows are only rebuilt when their grouping changes.
- **Validation.** Check metadata, filenames, local links, fonts, English pages, and sample mathematics. Content parser tests are included.
- **Consistent breadcrumbs.** Every category page, including Notes, shows a breadcrumb back to the résumé. Detail pages retain their breadcrumb hierarchy and return-to-category link.

The sample identity uses an anonymous name, masked phone number, and example links. Some projects, roles, publications, and activities are illustrative entries. Replace them with your own public information before using the site as a personal résumé.

## Quick Start

Use **Node.js 22.12.0 or newer** and npm, matching the package requirement and locked dependencies. LaTeX and Python are not required for everyday use.

```powershell
npm ci
npm run dev
```

Open the [local homepage](http://127.0.0.1:4173/index.html). Saved changes automatically rebuild the site and refresh the browser. Build errors appear in the preview while the last working pages remain available.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the locked dependencies |
| `npm run dev` / `npm start` | Build and start the local preview, starting at port 4173 |
| `npm run build` | Generate `dist/` without starting a server |
| `npm run check` | Check generated pages and assets |
| `npm test` | Test content, publishing, settings, drafts, and the local development server |

If port 4173 is occupied, the server automatically tries 4174, 4175, and so on, up to 20 ports. Open the actual `Local:` URL printed in the terminal. To choose a starting port manually, run `$env:PORT = '5000'` in PowerShell before `npm run dev`; `PORT=0` lets the system choose an available port. Existing services are left running. The server listens only on `127.0.0.1`. Restart it after changing its implementation.

## Where to Edit Content

Start with the [Chinese content editing guide](content/README.md), or edit the files below. Files in `content/` and `templates/` are not copied verbatim into the website; published note sources are available as public downloads unless disabled in site settings.

| Content | Source |
| --- | --- |
| Site settings and preview counts | [content/site.md](content/site.md) |
| Homepage section order | [content/home.md](content/home.md) |
| Name, phone, email, and profile links | [content/profile.md](content/profile.md) |
| Education and courses | [content/education.md](content/education.md) |
| Skills | [content/skills.md](content/skills.md) |
| Honors and competition awards | [content/honors-and-awards.md](content/honors-and-awards.md) |
| Publications | [content/publications.md](content/publications.md) |
| Projects | One Markdown file per project in `content/projects/` |
| Work experience | One Markdown file per role in `content/work-experience/` |
| Extracurricular activities | One Markdown file per activity in `content/extracurricular-activities/` |
| Notes | One Markdown file per note in `notes/` |

**Do not edit `dist/` directly.** Each build replaces this generated directory, including old pages, note sources, and assets. Store content and attachments in their source directories.

### Homepage Section Order and Visibility

Edit [content/home.md](content/home.md). Move an entire list line up or down to change the order of the homepage sections:

```markdown
- education
- skills
- projects
- work-experience
- honors-and-awards
- publications
- extracurricular-activities
- notes
```

For example, move `- publications` above `- skills` to show publications before skills. Include only the sections you want to display: delete `- skills` to hide Skills, or add it back to restore the section using the existing content. Omitting a section only hides it on the homepage; its category and detail pages remain available. An empty `home.md` hides all homepage sections while keeping the shared header and footer. Use the identifiers above at most once each; blank lines are allowed. Duplicate or unknown identifiers and malformed lines stop the build with a `content/home.md` error and preserve the last working output. Restart an older preview server once to enable live reload; subsequent saves rebuild and refresh automatically. The `order` field in individual project, work experience, and activity files controls entries within those sections. The homepage Notes section stays hidden when printing wherever it is placed.

### Site Settings

Edit [content/site.md](content/site.md); keep the settings between its `---` markers. The file is optional and omitted settings use their defaults.

| Field | Default | Purpose |
| --- | --- | --- |
| `description` | Résumé, projects, and notes | Default page description; notes use their own summary when available |
| `siteUrl` | Empty | Full deployment URL, including a subdirectory if needed, e.g. `https://example.com/resume/`; enables canonical page URLs |
| `footerName` | Empty | Footer attribution name; an empty value uses the profile name |
| `notesLimit` | `5` | Homepage note preview count |
| `honorsLimit` | `5` | Homepage honor preview count |
| `awardsLimit` | `5` | Homepage competition award preview count |
| `downloadNoteSource` | `true` | Show Markdown download links and publish note sources; `false` removes both |

Counts must be nonnegative whole numbers; `0` shows no preview entries. View all pages still show every published entry. These settings do not change the license notice or homepage section order.

### Drafts and Example Content

Add `draft: true` to the front matter of a note, project, work experience, or activity file. That entry is excluded from the homepage, category lists, detail pages, `pages.json`, and note source downloads. Remove the field or use `draft: false` to publish it on the next build. Normal required metadata still applies. Education and publication entries also accept a `draft` field under their `##` heading; skills and award-table rows do not have per-entry draft fields.

Homepage hiding and draft publishing are separate controls. Drafts are omitted from the generated website; files in a public source repository and files placed in the shared `assets/` directory remain public. A published page that links to a draft fails validation with the source filename and link.

Example notes and their sample attachments can be removed. Update links in the remaining content that refer to deleted files. Publishing checks inspect the actual generated pages and do not require a particular demo note, image, or equation. Feature tests use independent fixtures under `scripts/fixtures/`. Empty or missing category directories are treated as empty, and optional collection files may be empty or absent; keep `content/profile.md` and `content/home.md`.

## Projects, Experience, and Activities

Try editing the [existing project example](content/projects/conductive-concrete-example.md), or copy a template:

```powershell
Copy-Item templates/project.md content/projects/my-project.md
Copy-Item templates/work-experience.md content/work-experience/my-role.md
Copy-Item templates/activity.md content/extracurricular-activities/my-activity.md
```

The filename becomes the entry's URL identifier. Use lowercase letters, numbers, and hyphens. For example, `my-project.md` generates `projects/my-project/index.html`; the other categories follow the same pattern. Renaming a file changes its URL, and removing a file removes its page on the next build. Update references accordingly. Keep category directories in place; remove their files to empty a category.

A project file looks like this:

```markdown
---
title: My Project
order: 1
subtitle: Research project
dates: 2025 - 2026
---

## Summary

- A short overview for the homepage.
- Another key point.

## PROJECT OVERVIEW

Write the full introduction here.

## RESULTS

![Result illustration](assets/images/note-demo.svg)

Inline math: $\sigma = E\varepsilon$.
```

- `title` is required. `subtitle`, `dates`, `location`, and `funding` are optional.
- Lower `order` values appear first. The default is 999; ties are sorted by filename.
- `## Summary` is optional and may appear only once. It supplies homepage and category previews and is omitted from the detail body. Short bullet points work well here.
- All other sections form the detail page. Use `##` for sections and `###` for subsections, with ordinary Markdown content below them.
- The `---` header supports single-line fields rather than full YAML. Each field may appear only once. Invalid fields produce an error identifying the source file.

Work experience uses the same format. Activities additionally require `role`, `organization`, and `dates`: their homepage preview shows the bold role and club on the left and italic dates on the right. `subtitle` is used on category and detail pages and does not change the compact homepage preview.

## Profile, Education, Skills, Awards, and Publications

### Profile

Edit `content/profile.md`, preserving the opening and closing `---`:

```text
---
name: Anonymous
phone: +86 1XX-XXXX-XXXX
email: hello@example.com
website: https://example.com/
websiteLabel: example.com
github: https://github.com/
githubLabel: GitHub
---
```

Only `name` is required. Remove a contact field's entire line to omit it. The name also appears in page headers, browser titles, and footers. Masked numbers are plain text, while numeric phone numbers receive dialing links. If you change the public adapter attribution, update the license documents as well.

To add a fifth contact or more, append a `## Contacts` section **after the closing `---`** in `content/profile.md`:

```markdown
## Contacts

- [LinkedIn](https://www.linkedin.com/in/your-handle/)
- [Google Scholar](https://scholar.google.com/)
```

Each item must be a plain Markdown link using `https://`, `http://`, `mailto:`, or `tel:`. These links follow the existing phone, email, website, and GitHub fields in list order. A small locally bundled script measures the loaded font and available width to balance the rows without changing that order. On narrow screens it uses at most three contacts per row, favors even row counts, and centers every row; long addresses can wrap on their own line. Desktop and printed contacts can share one row when they fit. The links remain available with JavaScript disabled, using ordinary centered wrapping.

### Education and Skills

Use one `##` heading for each institution, in display order:

```markdown
## University

location: City
degree: Bachelor of Engineering
dates: 09 2021 - 06 2025

### Courses

- Mechanics: Statics, Dynamics
- Professional: Structural Design
```

`degree` and `dates` are required. `location` and `### Courses` are optional. Write course groups as `- Label: courses`; keep the metadata above the course list.

Skills are bullet points in `content/skills.md`:

```markdown
- **Programming Languages:** Python, MATLAB, LaTeX
- **Professional Interests:** Engineering and simulation
```

### Honors and Awards

Edit the two tables in `content/honors-and-awards.md`:

```markdown
## Honors

| Name | Date |
| --- | --- |
| First-class Scholarship | Nov. 2024 |

## Awards

| Name | Date |
| --- | --- |
| Competition Award | May 2024 |
```

Keep the `Name` and `Date` headers, and add or remove rows. Escape a vertical bar in a name as `\|`. The homepage shows up to five entries in each group by default; change `honorsLimit` and `awardsLimit` in `content/site.md` to adjust this. View all shows the complete lists.

### Publications

Use one second-level heading per paper in `content/publications.md`:

```markdown
## My Paper Title

id: my-paper
authors: **Author A**, Author B, Author C
journal: Journal Name
year: 2026
url: https://example.com/paper
```

`id`, `authors`, `journal`, and `year` are required. The identifier must be unique and contain only lowercase letters, numbers, and hyphens. Use `**Name**` to emphasize an author without creating an object. `url` is optional: titles without it link to the local detail page; titles with it link to the external paper. Publications retain the three-line format of title, authors, and journal with year, without contribution bullets.

## Notes, Images, and Equations

Copy `templates/note.md` to `notes/my-note.md`. Provide `title` and a valid `YYYY-MM-DD` `date`. `summary` and `tags` are optional: an omitted summary is extracted from the first prose paragraph, up to 160 characters. Notes are sorted newest first; `notesLimit` controls the homepage preview and View all opens the complete published list. Homepage and category lists show only titles and dates; detail pages retain summaries and tags. Set `downloadNoteSource: false` in site settings to disable Markdown downloads and exclude source files from the output.

Place images in `assets/images/`. Projects and notes use the same syntax:

```markdown
![Image description](assets/images/your-image.png)

*Figure 1. Image caption.*

Inline math: $\sigma = E\varepsilon$.

$$
\int_0^1 x^2\,\mathrm{d}x = \frac{1}{3}
$$

[Supporting note](note:media-math-test)
```

PNG, JPG, WebP, SVG, and other browser-supported formats work. Local images are recommended for offline use. Equations support KaTeX syntax, including subscripts, fractions, integrals, matrices, and `aligned`. Long equations, code blocks, and tables scroll within their own containers. Dollar signs inside code remain literal; escape an ordinary dollar sign in prose as `\$`. Raw HTML is not executed.

Links support full HTTP(S) URLs, `mailto:`, `tel:`, `assets/...`, `#anchors`, and `note:filename` without `.md`. Markdown file links resolve relative to the source file and are converted to published HTML URLs; anchors and query strings are preserved. From `notes/my-note.md`, use `[Another note](another-note.md#results)` or `[Project](../content/projects/my-project.md#results)`; from `content/projects/my-project.md`, use `[Note](../../notes/my-note.md#results)`. A leading `/` resolves from the project root, e.g. `/notes/my-note.md`. Links to collection files such as `content/publications.md` open their category page. Relative `.html` links resolve from the generated page. Missing files, draft targets, and invalid anchors stop the build before replacing the last working pages. Bare URLs are not automatically linked.

HTTP(S) text links in note bodies automatically display a small external-link icon. Internal note links, local attachments, anchors, and linked images keep their existing appearance. No extra Markdown syntax is needed; the icon is a locally bundled SVG.

### Code Blocks

Use fenced Markdown with a language name such as `python`, `javascript`, `bash`, or `json`. Supported languages receive syntax highlighting with a light GitHub theme, generated at build time by highlight.js; no browser-side highlighting script or CDN is required. Common choices include `python`/`py`, `javascript`/`js`, `typescript`/`ts`, `html`, `css`, `json`, `yaml`, `markdown`/`md`, `bash`/`sh`, `powershell`/`ps1`, `c`, `cpp`, `csharp`/`cs`, `java`, `rust`, `go`, `sql`, `latex`/`tex`, `matlab`, `r`, and `julia`. The full bundled language set is available. Language names are case-insensitive; `shell` uses Bash syntax. The language label is generated automatically; omitted languages and indented code show **Plain text**. Use `text`, `txt`, or `plaintext` to disable highlighting. Unknown language names retain their label and render as escaped plain text. The Copy button appears when hovering over the block or focusing it with the keyboard, and stays visible on touch devices. Copy includes the entire source, preserving indentation and line breaks.

Blocks longer than 20 lines initially show 12 lines, with an expand/collapse button underneath. Printing always includes the full code. Without JavaScript, syntax highlighting remains visible, long blocks remain vertically scrollable, and their text can be selected normally. Clipboard permission or browser restrictions can prevent copying; a failure message then asks the reader to copy manually. See section 8 of the [media test note](notes/media-math-test.md) for a long example and several highlighted languages. Highlighting and controls also apply to code in project and experience bodies. The generated website includes the highlighting theme and its BSD-3-Clause license under `assets/highlight/`.

### PDF Attachments

Place PDFs in `assets/documents/` and link to them from a note or project body using ordinary Markdown:

```markdown
[Open a PDF](assets/documents/pdf-link-test.pdf)
[Open an external PDF](https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf)
```

Local attachment paths can start with `assets/`, including when the Markdown file is inside `notes/` or a content category directory. The build copies the PDF and adjusts the link for the generated page. Local PDF links and external links open in a new tab, preserving the note or project page. Browsers open their PDF viewer or save the file according to their settings. This is a file link, not an embedded viewer. Try section 7 of the [media test note](notes/media-math-test.md). The development server watches nested attachment directories, including `assets/documents/`, and automatically rebuilds and refreshes when a PDF is added, replaced, or deleted.

## Styling, Builds, and Deployment

| Setting | File |
| --- | --- |
| Colors, fonts, sizes, spacing, width, mobile layout, and printing | `src/styles.css` |
| Headings, View all, and return labels | `src/labels.mjs` |
| Homepage section order | `content/home.md` |
| Preview limits, description, deployment URL, footer name, and source downloads | `content/site.md` |
| Header and footer structure | `scripts/build.mjs` |
| Favicon | `assets/favicon.svg` |

Routine content editing does not require code changes. Common settings are maintained in `content/site.md`.

The development server recursively watches `content/`, `notes/`, `assets/`, `src/`, and `scripts/`, including new directories and nested PDF/image attachments. Saves are debounced and builds run sequentially; a successful build refreshes open preview pages. Build errors appear in a preview overlay and the terminal; fixing the file resumes rebuilding. The reload client is injected only by the local server and is not included in `dist/`. Restart an older server once after updating; restart whenever changing the server implementation itself. Markdown entries still belong directly in their documented category directories, not arbitrary nested note folders.

Before publishing, run:

```powershell
npm test
npm run build
npm run check
```

Deploy **all files inside `dist/`** to static hosting, preserving asset, category, and note directories. Include the generated `.nojekyll` marker when using GitHub Pages so directories such as `notes/_sources/` are served. Relative links support hosting at a domain root or subdirectory. Node.js is not required on the web server. You can also open `dist/index.html` offline or print the page to PDF from a browser.

Charter fonts load locally. KaiTi remains a system-font fallback and is not distributed. KaTeX fonts and license notices are bundled. This is a file-based static blog without an online editor, authentication, database, or comments. Confirm that your content and attachments are suitable for public sharing, including downloadable note sources.

### Printing to PDF

Open the homepage, press **Ctrl+P** (or **Cmd+P** on macOS), and choose **Save as PDF**. Use **A4**, **100% scale**, the default margins, and turn off the browser's headers and footers. The print stylesheet keeps the locally bundled Charter fonts, uses dark text, and hides navigation, View all links, the website footer, and the homepage Notes section. It prints the other content already shown on the page; it does not expand the full category lists. Page count depends on your content. Detail pages, including individual notes, can also be printed.

Print layout is defined by `@page` and `@media print` in `src/styles.css`: A4 paper with 14 mm margins, right-aligned dates, and page-break rules that try to keep headings with their content, award lists together, and images with their captions. Long code lines wrap when printed. Mobile layout rules apply only to screens. The homepage Notes section is marked with `class="resume-notes"` in `scripts/build.mjs` and hidden only in print, so it remains visible when browsing.

The PDF preview for this update was exported with Playwright driving a local headless Microsoft Edge browser. It loaded the local preview server, waited for `document.fonts.ready`, and called `page.pdf()` with `preferCSSPageSize: true`, `scale: 1`, `displayHeaderFooter: false`, and `printBackground: true`. The browser rendered the site's HTML/CSS directly, preserving selectable text and links. Playwright was used as a verification tool; `npm run build` continues to generate the static website, and PDF export is performed separately.

### Troubleshooting

- **Changes do not appear:** put files in `content/` or `notes/`, not in the template directory. Rebuild and refresh; restart an older server to load the new watchers.
- **Metadata errors:** use the English field names from a template, keep values on one line, and retain the `---` markers. Do not paste JavaScript arrays.
- **An entry is missing:** check its `.md` extension and directory. Collection files such as education and publications use `##` headings.
- **An image is missing:** check filename casing and use `assets/images/...` consistently.
- **An equation fails:** check its delimiters and KaTeX syntax. KaTeX is not a complete LaTeX environment.

## Source, Changes, and Attribution

| Item | Details |
| --- | --- |
| Original work | Resume Professional Template - Software Engineer |
| Original author | **Vaishanth R** |
| Source | [Overleaf template page](https://www.overleaf.com/latex/templates/resume-professional-template-software-engineer/ttwtyxskrcsz) |
| Original license | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), as listed on the template page |
| Adaptation | MyCVBlog |
| Adapter attribution | Anonymous |
| Original and adapted contributions | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |

Changes include reimplementing the LaTeX résumé style in HTML/CSS, adding category and detail pages, Markdown content editing, notes, images and mathematics, static builds and checks, and replacing displayed content. The original author did not participate in these changes; attribution does not imply endorsement.

Source checked on 2026-10-15: the Overleaf license field lists CC BY 4.0, while the displayed LaTeX source header says `License : MIT`. This discrepancy is recorded here rather than treated as confirmation of dual licensing.

You may retain the following attribution when reusing the project and add your own change notice:

> MyCVBlog, adapted by Anonymous from Vaishanth R's Resume Professional Template - Software Engineer ([original work](https://www.overleaf.com/latex/templates/resume-professional-template-software-engineer/ttwtyxskrcsz), listed as CC BY 4.0 on Overleaf). This adaptation adds an English website, project detail pages, Markdown content editing, and notes. Original and adapted contributions use CC BY-SA 4.0. The original and third-party license terms continue to apply.

## License

Contributions for which the adapter holds the relevant rights, including original website implementation, styling, documentation, and example content, use **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)**. Preserve appropriate attribution, source and license links, and change notices. Share adaptations of these contributions under the applicable ShareAlike terms. Commercial use is permitted; the [full legal text](https://creativecommons.org/licenses/by-sa/4.0/legalcode.en) controls the terms.

Original material retains its original license. This notice does not replace the original CC BY 4.0 grant or restrict direct reuse under it. See the [Creative Commons guidance on adaptations](https://creativecommons.org/faq/#if-i-derive-or-adapt-material-offered-under-a-creative-commons-license-which-cc-license-can-i-apply-to-the-resulting-work).

- Charter Web fonts retain the [Bitstream license and conversion notice](assets/fonts/LICENSE.txt).
- KaTeX retains its package license, copied to `dist/assets/katex/LICENSE.txt`.
- markdown-it, markdown-it-texmath, and other dependencies retain their respective package licenses.
- Separately identified third-party images, quotations, and attachments follow their own terms and are not automatically covered by this project's license.

See [LICENSE.md](LICENSE.md) for the English project notice or its [Chinese version](LICENSE.zh-CN.md); the two files link to each other. The [English attribution notice](assets/ATTRIBUTION.md) and its [Chinese version](assets/ATTRIBUTION.zh-CN.md) also include language-switch links and are copied to `dist/assets/` with the website. Preserve the README files, both license and attribution notices, and third-party notices when redistributing the source.

## Star History

If this project is helpful to you, please consider giving it a star ⭐. Thank you!

<a href="https://star-history.com/#QTH1225/CVBlog&amp;Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=QTH1225/CVBlog&amp;type=Date&amp;theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=QTH1225/CVBlog&amp;type=Date" />
    <img alt="CVBlog Star History" src="https://api.star-history.com/svg?repos=QTH1225/CVBlog&amp;type=Date" />
  </picture>
</a>
