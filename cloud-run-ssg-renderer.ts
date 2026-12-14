// ==============================================================================
// Редакционный ассистент (Human-in-the-Loop): структурирование аудиозаметок в черновики на Cloud Functions и Gemini 3.5 Flash-Lite
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/cloud-run-ssg-renderer.ts
// ==============================================================================

export interface PublishedArticleRecord {
  slug: string;
  title: string;
  status: 'draft' | 'published';
  reviewedBy?: string;
}

export function isEligibleForPublicRender(doc: PublishedArticleRecord): boolean {
  return doc.status === 'published' && Boolean(doc.reviewedBy && doc.reviewedBy.trim().length > 2);
}
