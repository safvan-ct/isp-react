import apiClient from '../../../services/apiClient';
import { getSiteLanguage } from '../../../services/siteLanguage';
import { splitNarrator } from './splitNarrator';

/** All pages of a list, so that search and counts in the browser are complete. */
const getAllPages = async (url, params = {}) => {
  const items = [];
  let cursor = null;
  do {
    const response = await apiClient.get(url, {
      params: { ...params, per_page: 100, ...(cursor && { cursor }) },
    });
    items.push(...(response.data.data || []));
    cursor = response.data.meta?.next_cursor || null;
  } while (cursor);
  return items;
};

/** The language of the visitor, English, or the first one. Never Arabic: that is shown beside it. */
const pickTranslation = (translations = []) =>
  translations.find((t) => t.lang === getSiteLanguage()) ||
  translations.find((t) => t.lang === 'en') ||
  translations.find((t) => t.lang !== 'ar');

const toBook = (item) => ({
  id: item.id,
  slug: item.slug,
  number: item.number || '',
  name: pickTranslation(item.translations)?.name || item.name,
  originalName: item.name,
  arabicName: item.translations?.find((t) => t.lang === 'ar')?.name || '', // only with all languages
  collection: item.collection || null,
  chapterCount: item.chapter_count || 0,
  hadithCount: item.hadith_count || 0,
});

/** Words that already say that somebody passed the hadith on. */
const NARRATION = /narrat|report|relat|said|says|told|authority|transmit|heard|quot|asked|inform/i;

/** "Narrated 'Umar bin Al-Khattab:" without the colon; a bare name becomes "Narrated by ...". */
const cleanNarrator = (text) => {
  const narrator = (text || '').replace(/[\s:,]+$/, '').trim();
  return !narrator || NARRATION.test(narrator) ? narrator : `Narrated by ${narrator}`;
};

const toHadith = (item) => {
  const translation = pickTranslation(item.translations);
  const { narrator, text } =
    translation?.lang === 'en' && !translation.narrator && translation.text
      ? splitNarrator(translation.text)
      : { narrator: translation?.narrator, text: translation?.text };

  return {
    id: item.id,
    chapterId: item.hadith_chapter_id,
    chapterNumber: item.chapter_number,
    number: item.hadith_number || '',
    volume: item.volume,
    grade: translation?.status || item.status || '',
    lang: translation?.lang || 'en', // of the narrator, heading and translation
    heading: item.heading || '',
    text: item.text || '',
    narrator: cleanNarrator(narrator),
    translatedHeading: translation?.heading || '',
    translation: text || '',
  };
};

/**
 * Collections that have books here, such as Sahih al-Bukhari.
 * The same slug can exist in two types (sources), so a collection is known by type and slug.
 */
export const getHadithCollections = async (type = null) => {
  try {
    const items = await getAllPages('/hadith/collections', type ? { type } : {});
    return items
      .filter((item) => item.book_count > 0)
      .map((item) => {
        const translation = pickTranslation(item.translations);
        return {
          id: item.id,
          type: item.type,
          slug: item.slug,
          name: translation?.name || item.name,
          originalName: item.name,
          writer: translation?.writer || item.writer || '',
          description: translation?.description || '',
          bookCount: item.book_count,
          hadithCount: item.available_hadith || item.total_hadith || 0,
        };
      });
  } catch (error) {
    console.error('Error fetching Hadith collections:', error);
    throw error;
  }
};

/** All books of one collection, such as "Revelation" in Sahih al-Bukhari. */
export const getHadithBooks = async (type, collectionSlug) => {
  try {
    const items = await getAllPages('/hadith/books', { type, collection: collectionSlug });
    return items.map(toBook);
  } catch (error) {
    console.error('Error fetching Hadith books:', error);
    throw error;
  }
};

/**
 * Hadiths of a whole book in the order of the source, with or without chapters.
 * In all languages, because the Arabic name of the book is a translation.
 */
export const getBookHadiths = async (bookSlug, cursor = null, perPage = 20) => {
  try {
    const response = await apiClient.get(`/hadith/books/${bookSlug}/hadiths`, {
      params: { per_page: perPage, translation: null, ...(cursor && { cursor }) },
    });
    const { book, verses } = response.data;
    return {
      book: toBook(book),
      hadiths: verses.data.map(toHadith),
      nextCursor: verses.meta?.next_cursor || null,
    };
  } catch (error) {
    console.error(`Error fetching hadiths of book ${bookSlug}:`, error);
    throw error;
  }
};

/**
 * One hadith of a book. A number is text, such as "8 a"; when it repeats, the first one.
 * In all languages, so that English is there when the language of the visitor is not.
 */
export const getHadith = async (bookSlug, number) => {
  try {
    const response = await apiClient.get(
      `/hadith/books/${bookSlug}/hadiths/${encodeURIComponent(number)}`,
      { params: { translation: null } }
    );
    const { book, verses } = response.data;
    return { book: toBook(book), hadith: toHadith(verses.data[0]) };
  } catch (error) {
    console.error(`Error fetching hadith #${number} of book ${bookSlug}:`, error);
    throw error;
  }
};

/**
 * Find a hadith in any book of a collection, or null. A number is text, such as "8 a".
 * When several books have the number, the book `bookSlug` comes first.
 *
 * @returns {Promise<{id: number, bookSlug: string}|null>}
 */
export const findHadith = async (collection, number, bookSlug) => {
  try {
    const response = await apiClient.get(
      `/hadith/collections/${collection.type}/${collection.slug}/hadiths/${encodeURIComponent(number)}`,
      { params: { book: bookSlug } }
    );
    const { book, verses } = response.data;
    return { id: verses.data[0].id, bookSlug: book.slug };
  } catch (error) {
    if (error.response?.status === 404) return null;
    console.error(`Error fetching hadith #${number} of ${collection.slug}:`, error);
    throw error;
  }
};

/**
 * All chapters of a book, with the Arabic texts beside the translation.
 * Empty for a book without chapters. A text that the chapter does not have is ''.
 */
export const getHadithChapters = async (bookSlug) => {
  try {
    const params = { all: 1, translation: null };
    const response = await apiClient.get(`/hadith/books/${bookSlug}/chapters`, { params });
    const chapters = response.data.chapters?.data || response.data.chapters || [];
    return chapters.map((item) => {
      const translations = item.translations || [];
      const arabic = translations.find((t) => t.lang === 'ar');
      const translation = pickTranslation(translations.filter((t) => t.lang !== 'ar'));
      return {
        id: item.id,
        slug: item.slug,
        number: item.chapter_number || '',
        lang: translation?.lang || 'en', // of the name and introduction
        name: translation?.name || (arabic?.name ? '' : item.name),
        intro: translation?.description || '',
        arabicName: arabic?.name || '',
        arabicIntro: arabic?.description || '',
        hadithCount: item.hadith_count || 0,
      };
    });
  } catch (error) {
    console.error(`Error fetching chapters for book ${bookSlug}:`, error);
    throw error;
  }
};
