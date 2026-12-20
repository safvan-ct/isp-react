import { useState, useEffect, useRef } from 'react';
import {
  getHadithCollections,
  getHadithBooks,
  getBookHadiths,
  getHadithChapters,
} from '../services/hadithApi';

export function useHadithCollections() {
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let ignore = false;
    getHadithCollections()
      .then((items) => !ignore && setCollections(items))
      .catch((err) => !ignore && setError(err))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, []);

  return { collections, loading, error };
}

/** One collection with its books. `collection` is null when there is none with this address. */
export function useHadithCollectionBooks(type, collectionSlug) {
  const key = `${type}/${collectionSlug}`;
  const [result, setResult] = useState({ key: null, collection: null, books: [], error: null });

  useEffect(() => {
    let ignore = false;
    const show = (data) => {
      if (!ignore) setResult({ key, collection: null, books: [], error: null, ...data });
    };
    Promise.all([getHadithCollections(type), getHadithBooks(type, collectionSlug)])
      .then(([collections, books]) =>
        show({ collection: collections.find((c) => c.slug === collectionSlug) || null, books })
      )
      .catch((error) => show({ error }));
    return () => {
      ignore = true;
    };
  }, [key, type, collectionSlug]);

  // An answer for another collection does not count
  return { ...result, loading: result.key !== key };
}

/**
 * The books before and after this one in its collection; null at the ends.
 * `isAvailable` is false until the list of books is there, and when there is only one book.
 * The list is loaded once per collection, not again for each book.
 */
export function useBookNeighbours(book) {
  const { type, slug } = book?.collection || {};
  const [books, setBooks] = useState([]);

  useEffect(() => {
    if (!type || !slug) return; // also while the next book loads: keep the list
    let ignore = false;
    getHadithBooks(type, slug)
      .then((items) => !ignore && setBooks(items))
      .catch(() => {}); // logged by the service; the book is readable without it
    return () => {
      ignore = true;
    };
  }, [type, slug]);

  const index = book ? books.findIndex((b) => b.id === book.id) : -1;
  return {
    previous: books[index - 1] || null,
    next: (index >= 0 && books[index + 1]) || null,
    isAvailable: index >= 0 && books.length > 1,
  };
}

/** The chapters of a book. Empty while loading, on an error, and for a book without chapters. */
export function useHadithChapters(bookSlug) {
  const [result, setResult] = useState({ slug: null, chapters: [] });

  useEffect(() => {
    let ignore = false;
    getHadithChapters(bookSlug)
      .then((chapters) => !ignore && setResult({ slug: bookSlug, chapters }))
      .catch(() => {}); // logged by the service; the hadiths are readable without it
    return () => {
      ignore = true;
    };
  }, [bookSlug]);

  return result.slug === bookSlug ? result.chapters : [];
}

/**
 * Load the next page into the session, or join the load that is already running.
 * A session holds what is loaded of one book; it lives outside React state, so that
 * loadUntil() can load many pages and show them in one go.
 */
const loadPage = (session, perPage) => {
  session.pending ??= getBookHadiths(session.slug, session.cursor, perPage)
    .then((page) => {
      const ids = new Set(session.hadiths.map((h) => h.id));
      session.hadiths = [...session.hadiths, ...page.hadiths.filter((h) => !ids.has(h.id))];
      session.book = page.book;
      session.cursor = page.nextCursor;
      session.isComplete = !page.nextCursor;
    })
    .finally(() => {
      session.pending = null;
    });
  return session.pending;
};

const toResult = (session, error = null) => ({
  slug: session.slug,
  hadiths: session.hadiths,
  book: session.book,
  hasMore: !session.isComplete,
  error,
});

/**
 * The hadiths of a whole book, loaded in pages.
 * `loadUntil(test)` loads on until a hadith passes the test, and returns it (null: not in this book).
 */
export function useBookHadiths(bookSlug) {
  const [result, setResult] = useState({ slug: null, hadiths: [], book: null, hasMore: false, error: null });
  const [loadingMore, setLoadingMore] = useState(false);
  const sessionRef = useRef(null);

  useEffect(() => {
    const session = {
      slug: bookSlug,
      hadiths: [],
      book: null,
      cursor: null,
      isComplete: false,
      pending: null,
      closed: false,
    };
    sessionRef.current = session;
    const show = (error) => {
      if (!session.closed) setResult(toResult(session, error));
    };
    loadPage(session).then(() => show(), show);
    return () => {
      session.closed = true;
    };
  }, [bookSlug]);

  /** Load pages until `isDone()`, or to the end of the book, and then show them all at once. */
  const load = async (session, isDone, perPage) => {
    let error = null;
    setLoadingMore(true);
    try {
      do {
        await loadPage(session, perPage);
      } while (!isDone() && !session.isComplete && !session.closed);
    } catch (err) {
      error = err;
    }
    setLoadingMore(false);
    if (!session.closed) setResult(toResult(session, error));
    if (error) throw error;
  };

  const loadUntil = async (test) => {
    const session = sessionRef.current;
    if (!session.isComplete && !session.hadiths.some(test)) {
      await load(session, () => session.hadiths.some(test), 100);
    }
    return (!session.closed && session.hadiths.find(test)) || null;
  };

  /** One more page. A failure is in `error`, with the loaded hadiths still there. */
  const loadMore = () => {
    const session = sessionRef.current;
    if (session.pending || session.isComplete) return;
    load(session, () => true, 20).catch(() => {});
  };

  const isCurrent = result.slug === bookSlug;
  return {
    hadiths: isCurrent ? result.hadiths : [],
    book: isCurrent ? result.book : null,
    hasMore: isCurrent && result.hasMore,
    error: isCurrent ? result.error : null,
    loading: !isCurrent,
    loadingMore,
    loadUntil,
    loadMore,
  };
}
