// ==============================================================================
// Семантическая таксономия контента и Schema.org на Cloud Run + Gemini 3.5 Flash-Lite для контентных порталов
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/chameleon-gam-contextual-slot-orchestrator.ts
// ==============================================================================

export interface ArticleSeoPayload {
  title: string;
  canonicalUrl: string;
  publishedIso: string;
  authorName: string;
  rubric: string;
  tags: string[];
}

export function buildValidatedArticleJsonLd(payload: ArticleSeoPayload): string {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: payload.title,
    url: payload.canonicalUrl,
    datePublished: payload.publishedIso,
    articleSection: payload.rubric,
    keywords: payload.tags.join(', '),
    author: {
      '@type': 'Person',
      name: payload.authorName
    }
  };
  return JSON.stringify(schema).replace(/</g, '\u003c');
}
