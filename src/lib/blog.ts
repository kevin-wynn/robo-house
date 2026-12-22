import { getCollection, type CollectionEntry } from "astro:content";

type Entry = CollectionEntry<"blog">;
export type BlogPost = Entry & { data: Extract<Entry["data"], { title: string }> };

// Filter before creating routes, including direct links and adjacent posts.
export async function getPosts() {
  const entries = await getCollection("blog");
  const posts = entries.filter((entry): entry is BlogPost =>
    "title" in entry.data && (import.meta.env.DEV || !entry.data.draft)
  );
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

const calendar = new Intl.DateTimeFormat("en-US", {
  year: "numeric", month: "short", day: "numeric", timeZone: "UTC",
});
export const postDate = (date: Date) => calendar.format(date);
