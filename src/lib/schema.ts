/**
 * JSON-LD (schema.org) builders. Only facts the site already states are used:
 * no job titles, profiles or sameAs links until a human supplies them.
 */
import { SITE } from "./site";

const ORIGIN = "https://www.aonghusflynn.com";
const PERSON_ID = `${ORIGIN}/#person`;

export type JsonLd = Record<string, unknown>;

/** The site owner. Same @id everywhere so search engines treat it as one entity. */
export function person(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": PERSON_ID,
    name: SITE.name,
    url: `${ORIGIN}/`,
  };
}

interface PostingInput {
  title: string;
  description: string;
  url: string;
  pubDate: Date;
  updatedDate?: Date;
  image?: string;
}

export function blogPosting(p: PostingInput): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: p.title,
    description: p.description,
    url: p.url,
    mainEntityOfPage: p.url,
    datePublished: p.pubDate.toISOString(),
    dateModified: (p.updatedDate ?? p.pubDate).toISOString(),
    ...(p.image ? { image: p.image } : {}),
    author: { "@type": "Person", "@id": PERSON_ID, name: SITE.name, url: `${ORIGIN}/` },
    inLanguage: SITE.lang,
  };
}
