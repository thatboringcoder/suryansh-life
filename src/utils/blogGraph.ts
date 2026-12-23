import type { CollectionEntry } from "astro:content";
import { getImage } from "astro:assets";
import { clip_markdown } from "@/utils/clip";
import { withBase } from "@/utils/url";

export type BlogGraphEdgeKind = "date" | "tag" | "link";

export interface BlogGraphNode {
  id: string;
  title: string;
  href: string;
  date: string;
  excerpt: string;
  image: string | null;
  tags: string[];
}

export interface BlogGraphEdge {
  a: string;
  b: string;
  kind: BlogGraphEdgeKind;
}

export interface BlogGraphData {
  nodes: BlogGraphNode[];
  edges: BlogGraphEdge[];
}

async function imageSrc(image: CollectionEntry<"blog">["data"]["heroImage"]): Promise<string | null> {
  if (!image) return null;
  if (typeof image === "string") return image;
  const preview = await getImage({ src: image, width: 480, format: "webp" });
  return preview.src;
}

function linkedIds(body: string, ids: Set<string>): string[] {
  const found = new Set<string>();
  const pattern = /\/blog\/([A-Za-z0-9._-]+)/g;
  let match = pattern.exec(body);
  while (match) {
    if (ids.has(match[1])) found.add(match[1]);
    match = pattern.exec(body);
  }
  return [...found];
}

export async function buildBlogGraph(posts: CollectionEntry<"blog">[]): Promise<BlogGraphData> {
  const visible = posts
    .filter((post) => !post.data.project)
    .sort((a, b) => a.data.pubDate.valueOf() - b.data.pubDate.valueOf() || a.id.localeCompare(b.id));
  const ids = new Set(visible.map((post) => post.id));
  const nodes: BlogGraphNode[] = await Promise.all(
    visible.map(async (post) => ({
      id: post.id,
      title: post.data.title,
      href: withBase(`/blog/${post.id}`),
      date: post.data.pubDate.toISOString().slice(0, 10),
      excerpt: post.data.description?.trim()
        ? clip_markdown(post.data.description, 140)
        : post.body
          ? clip_markdown(post.body, 140)
          : post.data.title,
      image: await imageSrc(post.data.heroImage),
      tags: [...(post.data.tags ?? [])].sort((a, b) => a.localeCompare(b)),
    })),
  );

  const edges: BlogGraphEdge[] = [];
  const seen = new Set<string>();
  const add = (a: string, b: string, kind: BlogGraphEdgeKind): void => {
    if (a === b) return;
    const key = a < b ? `${a}|${b}|${kind}` : `${b}|${a}|${kind}`;
    if (seen.has(key)) return;
    seen.add(key);
    edges.push({ a, b, kind });
  };

  for (let i = 0; i < visible.length - 1; i += 1) {
    add(visible[i].id, visible[i + 1].id, "date");
  }

  for (let i = 0; i < visible.length; i += 1) {
    const tags = new Set(visible[i].data.tags ?? []);
    if (tags.size === 0) continue;
    for (let j = i + 1; j < visible.length; j += 1) {
      if ((visible[j].data.tags ?? []).some((tag) => tags.has(tag))) {
        add(visible[i].id, visible[j].id, "tag");
      }
    }
  }

  for (const post of visible) {
    for (const target of linkedIds(post.body ?? "", ids)) {
      add(post.id, target, "link");
    }
  }

  return { nodes, edges };
}
