# Editing Robo House

- [About](about.md) uses a `header` and a Markdown paragraph. Bold the opening sentence for a separate lead line.
- [Hobbies](hobbies.json) uses `header` and `content` for each hobby. Edit `gallery` for the line under “Gallery coming soon.” Use an empty string to hide the whole note.
- [Experience](experience.json) lists jobs newest first. Each job has `company`, `companyLogoUrl`, `title`, `dates`, `header`, `content` and `link`. The job `title` goes under the company and on the resume. The `header` is a separate heading above the `content` paragraph on the homepage. Use a string for one logo or an array for several. Leave a missing logo or link as `""`.
- [Projects](projects.json) contains the large prints in `features` and the other projects in `archive`. Edit `header`, `content`, `status` and `link`. A blank link leaves the title as plain text.

Keep the keys like `woodworking` and `badcatch` intact. They connect the copy to its artwork. Experience and project edits also update the resume.

For more paragraphs in a job or hobby, put `\n\n` inside the JSON string between paragraphs. In About, leave a blank line between paragraphs.

## Writing a post

Create a Markdown or MDX file in [blog](blog/). For example, `blog/first-light.md` becomes `/blog/first-light/`.

```md
---
title: "First light"
description: "A note from the morning."
date: 2026-12-22
draft: true
art: "../../assets/blog/afternoon.webp"
artAlt: "A pocket camera frames three friends sitting on a dock."
artFocus: 64
---

Write the post here.
```

Review drafts at [localhost:4321/blog/](http://localhost:4321/blog/). Files without frontmatter stay hidden. Only posts with `draft: false` appear in the production build. The homepage shows the three most recent posts.

Put a wide cover in [src/assets/blog](../assets/blog/) and point `art` to it from the post. The same file supplies the full-screen cover, thumbnails and social preview. Keep the lower left clear for the headline. Describe the image in `artAlt`. For a tighter phone crop, `artFocus` sets the horizontal focal point from 0 (left) to 100 (right), with 50 as the default. Add an optional `artPortrait` path to use a separate tall cover on phones, as in [I'm using AI](blog/im-using-ai.mdx). Omit the art fields to use the typewriter.
