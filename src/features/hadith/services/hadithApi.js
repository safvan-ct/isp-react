import apiClient from '../../../services/apiClient';
import { getSiteLanguage } from '../../../services/siteLanguage';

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

/** The language of the visitor, English, or the first one. */
const pickTranslation = (translations = []) =>
  translations.find((t) => t.lang === getSiteLanguage()) ||
  translations.find((t) => t.lang === 'en') ||
  translations[0];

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
    return items.map((item) => ({
      id: item.id,
      slug: item.slug,
      number: item.number || '',
      name: pickTranslation(item.translations)?.name || item.name,
      originalName: item.name,
      chapterCount: item.chapter_count || 0,
      hadithCount: item.hadith_count || 0,
    }));
  } catch (error) {
    console.error('Error fetching Hadith books:', error);
    throw error;
  }
};

export const getHadithChapters = async (bookSlug, cursor = null) => {
  try {
    const params = cursor ? { cursor } : {};
    const response = await apiClient.get(`/hadith/books/${bookSlug}/chapters`, { params });
    return {
      book: response.data.book,
      chapters: response.data.chapters?.data || [],
      nextCursor: response.data.chapters?.meta?.next_cursor || null
    };
  } catch (error) {
    console.error(`Error fetching chapters for book ${bookSlug}:`, error);
    throw error;
  }
};

export const getHadiths = async (bookSlug, chapterSlug, cursor = null) => {
  try {
    const params = cursor ? { cursor } : {};
    const response = await apiClient.get(`/hadith/books/${bookSlug}/chapters/${chapterSlug}/hadiths`, { params });
    const resData = response.data;
    const verses = resData.verses?.data ?? resData.data ?? resData ?? [];
    const nextCursor = resData.verses?.meta?.next_cursor ?? null;
    return {
      hadiths: Array.isArray(verses) ? verses : [],
      nextCursor,
      book: resData.book ?? null,
      chapter: resData.chapter ?? null,
    };
  } catch (error) {
    console.error(`Error fetching hadiths for ${bookSlug} chapter ${chapterSlug}:`, error);
    throw error;
  }
};

export const searchHadithChapters = async (bookSlug, chapterName) => {
  try {
    const params = { chapter_name: chapterName };
    const response = await apiClient.get(`/hadith/books/${bookSlug}/chapters`, { params });
    const chapters = response.data.chapters?.data || response.data.chapters || response.data.data || [];
    return {
      book: response.data.book,
      chapters: Array.isArray(chapters) ? chapters : [],
      nextCursor: response.data.chapters?.meta?.next_cursor || null
    };
  } catch (error) {
    console.error(`Error searching chapters for book ${bookSlug}:`, error);
    throw error;
  }
};

export const getHadithByNumber = async (bookSlug, hadithNumber) => {
  try {
    const response = await apiClient.get(`/hadith/books/${bookSlug}/hadiths/${hadithNumber}`);
    const resData = response.data;
    const versesList = resData.verses?.data ?? resData.verses ?? resData.data;
    const hadithObj = Array.isArray(versesList)
      ? versesList[0]
      : (resData.hadith || (resData.id || resData.text ? resData : null));
    return {
      hadith: hadithObj || null,
      book: resData.book || hadithObj?.book || null,
      chapter: resData.chapter || hadithObj?.chapter || null,
    };
  } catch (error) {
    console.error(`Error fetching hadith #${hadithNumber} for ${bookSlug}:`, error);
    throw error;
  }
};

export const getHadithChaptersMinimal = async (bookSlug) => {
  try {
    const params = { all: 1, minimal: 1 };
    const response = await apiClient.get(`/hadith/books/${bookSlug}/chapters`, { params });
    const resData = response.data;
    const chaptersList = resData.chapters?.data || resData.chapters || resData.data || [];
    return {
      book: resData.book || null,
      chapters: Array.isArray(chaptersList) ? chaptersList : [],
    };
  } catch (error) {
    console.error(`Error fetching minimal chapters for book ${bookSlug}:`, error);
    throw error;
  }
};
