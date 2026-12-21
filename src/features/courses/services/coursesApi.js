import apiClient from "../../../services/apiClient";
import { getSiteLanguage } from "../../../services/siteLanguage";

const FALLBACK_LANG = "en";

/**
 * `request(lang)` in the language of the visitor, and in English when it finds nothing there:
 * the API leaves out every course and lesson that has no text in the asked language.
 * `isEmpty(result)` tells whether it found nothing; a 404 counts too.
 */
const withFallback = async (lang, request, isEmpty = () => false) => {
	try {
		const result = await request(lang);
		if (lang === FALLBACK_LANG || !isEmpty(result)) return result;
	} catch (error) {
		if (lang === FALLBACK_LANG || error.response?.status !== 404) throw error;
	}
	return request(FALLBACK_LANG);
};

/**
 * Fetch list of courses with cursor pagination and translation support.
 *
 * @param {Object} options
 * @param {string|null} options.cursor - Cursor for pagination
 * @param {string|null} options.translation - Language code for translation (defaults to site language)
 * @param {string|null} options.search - Optional search keyword
 * @param {string|null} options.type - Optional course level filter (e.g. 'Beginner', 'Intermediate', 'Advanced')
 * The first page falls back to English when the language has no course; pass `lang` of the result to the next pages.
 * @returns {Promise<{courses: Array, lang: string, links: Object, meta: Object, nextCursor: string|null, prevCursor: string|null}>}
 */
export const getCourses = async ({
	cursor = null,
	translation = null,
	search = null,
	type = null,
} = {}) => {
	try {
		const lang = translation || getSiteLanguage() || "en";
		const params = {
			translation: lang,
		};
		if (cursor) {
			params.cursor = cursor;
		}
		if (search && search.trim()) {
			params.search = search.trim();
		}
		if (type && type !== "All") {
			params.type = type;
		}

		const load = async (translation) => {
			const response = await apiClient.get("/courses", {
				params: { ...params, translation },
			});
			return { ...response.data, lang: translation };
		};
		const resData = cursor
			? await load(lang)
			: await withFallback(lang, load, (result) => !result.data?.length);

		return {
			courses: Array.isArray(resData.data) ? resData.data : [],
			lang: resData.lang,
			links: resData.links || {},
			meta: resData.meta || {},
			nextCursor: resData.meta?.next_cursor || null,
			prevCursor: resData.meta?.prev_cursor || null,
		};
	} catch (error) {
		console.error("Error fetching courses list:", error);
		throw error;
	}
};

/**
 * Fetch details of a single course by slug; in English when it is not there in the language.
 * `translation.lang` of the answer is the language it came in.
 *
 * @param {string} slug - Course slug
 * @param {string|null} translation - Language code for translation (defaults to site language)
 * @returns {Promise<Object>} Course details object
 */
export const getCourseDetails = async (slug, translation = null) => {
	try {
		const lang = translation || getSiteLanguage() || "en";
		const response = await withFallback(lang, (translation) =>
			apiClient.get(`/courses/${slug}`, { params: { translation } }),
		);
		return response.data?.data || response.data;
	} catch (error) {
		console.error(`Error fetching course details for ${slug}:`, error);
		throw error;
	}
};

/**
 * Fetch details of a single lesson by slug; in English when it is not there in the language.
 *
 * @param {string} slug - Lesson slug
 * @param {string|null} translation - Language code for translation (defaults to site language)
 * @returns {Promise<Object>} Lesson details object
 */
export const getLessonDetails = async (slug, translation = null) => {
	try {
		const lang = translation || getSiteLanguage() || "en";
		const response = await withFallback(lang, (translation) =>
			apiClient.get(`/lessons/${slug}`, { params: { translation } }),
		);
		return response.data?.data || response.data;
	} catch (error) {
		console.error(`Error fetching lesson details for ${slug}:`, error);
		throw error;
	}
};
