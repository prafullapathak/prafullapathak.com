# How to publish a new blog post

Each post is one text file in the `posts` folder. When you save it on GitHub,
Vercel rebuilds the site and the post appears on the blog, the home page,
the sitemap and gets its own share link. You never need to touch posts.js.

## 1. Add the cover image (optional but recommended)
GitHub → open the `covers` folder → Add file → Upload files.
Use a JPG or WebP about 1600 × 1000 pixels, e.g. `covers/port-reform.jpg`.

## 2. Create the post
GitHub → Add file → Create new file.
Name it:  posts/port-reform.md   (any name, ending in .md)
Copy the contents of posts/_TEMPLATE.md, then fill in:

    ---
    title: India Needs Faster Ports
    date: 2026-12-20
    summary: One or two sentences with the core argument.
    cover: covers/port-reform.jpg
    ---

    First paragraph...

    Second paragraph...

## 3. Commit
Click "Commit changes". Wait about a minute for Vercel. The post is live at
prafullapathak.com/blog/india-needs-faster-ports (made from the title).

## Writing rules
- Blank line between paragraphs.
- Subheading: start the line with  ## 
- Quotation:  start the line with  > 
- Link:       [text](https://address)
- Bold / italics:  **bold**   *italics*
- Image or chart:  ![caption](covers/chart.jpg)   (upload the image first)

## Extras
- Schedule:   add  publish: 2027-01-15  under the date — it appears on that day.
- Hide:       add  draft: yes  — it stays offline until you remove that line.
- Edit later: open the file on GitHub, click the pencil, change, commit.
- Remove:     delete the file.

## Unpublished essays
Finished essays that are not yet live are kept in `drafts.js`. That file is
never copied to the live site. To publish one, move its whole block from
`drafts.js` to the top of the list in `posts.js`, set its date, and upload both files.

## PDFs on phones
Phones and in-app browsers (X, LinkedIn, WhatsApp) cannot print a page, so
"Download PDF" on a phone gives them a ready-made file from the `pdf` folder,
named after the essay's address (e.g. pdf/duty-drawback-1989-rule.pdf).
A new essay without one still works: phones fall back to the browser's own
print-to-PDF. Ask for a PDF to be made whenever you publish or edit an essay.

## Newsletter, replies, RSS, chart downloads and topics

- **Email sign-up.** Each essay ends with a sign-up box, and the blog page has one too. Until a newsletter exists, a sign-up arrives as an email to contact@prafullapathak.com. To connect a free Substack newsletter, open `blog.html`, find `window.NEWS=''` and put the Substack name between the quotes (for thefineprint.substack.com, write `window.NEWS='thefineprint'`).
- **Reply.** The "Write a reply" button opens an email to contact@prafullapathak.com with the essay's title as the subject.
- **RSS.** The feed at prafullapathak.com/feed.xml updates by itself whenever an essay is published.
- **Chart downloads.** Chart images live in the `figs` folder as `<slug>-1.png`, `-2.png` and so on. An essay with no images there simply shows no "Save chart" buttons.
- **Topics.** Give each essay one broad `topic` in posts.js (for example Trade, Finance, Defence, Urban development, Energy). The blog page lists the topics, and prafullapathak.com/blog?topic=trade opens one topic directly.

## Research (working papers and reports)

The Research section on the home page is in `index.html`, under `<!-- RESEARCH -->`. The cover image goes in the `research` folder as `research/sbr-wp-01-2026.jpg`. NFPRC's website doesn't let other sites show its images, so each cover has to be saved here. Until a cover is there, a plain green cover with the title is shown instead.
