/** What a visitor saved on this device for a course. `courseId` is the slug of the course. */

const read = (key) => {
	try {
		const saved = JSON.parse(localStorage.getItem(key));
		return Array.isArray(saved) ? saved : [];
	} catch {
		return [];
	}
};

const write = (key, value) => {
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch (error) {
		console.error("Could not save on this device:", error);
	}
};

/** Slugs of the finished lessons. */
export const getCompletedLessons = (courseId) => read(`completed_lessons_${courseId}`);
export const saveCompletedLessons = (courseId, slugs) =>
	write(`completed_lessons_${courseId}`, slugs);

/** Notes of all lessons: {id, lessonSlug, lessonTitle, text, time}, the newest first. */
export const getNotes = (courseId) => read(`saved_notes_${courseId}`);
export const saveNotes = (courseId, notes) => write(`saved_notes_${courseId}`, notes);
