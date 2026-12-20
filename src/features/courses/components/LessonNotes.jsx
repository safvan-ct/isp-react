import { useState } from "react";
import { getNotes, saveNotes } from "../services/progress";

/** The visitor's own notes for a lesson, kept on this device. */
export default function LessonNotes({ courseId, lessonSlug, lessonTitle }) {
	const [notes, setNotes] = useState(() => getNotes(courseId)); // of all lessons
	const [text, setText] = useState("");

	const change = (newNotes) => {
		setNotes(newNotes);
		saveNotes(courseId, newNotes);
	};

	const add = (event) => {
		event.preventDefault();
		if (!text.trim()) return;
		change([
			{
				id: Date.now(),
				lessonSlug,
				lessonTitle,
				text: text.trim(),
				time: new Date().toLocaleDateString(),
			},
			...notes,
		]);
		setText("");
	};

	const remove = (id) => {
		if (window.confirm("Delete this note?")) change(notes.filter((note) => note.id !== id));
	};

	return (
		<>
			<form onSubmit={add}>
				<textarea
					className="form-control mb-2"
					rows="3"
					placeholder="Write a note about this lesson"
					aria-label="Note about this lesson"
					value={text}
					onChange={(event) => setText(event.target.value)}
				></textarea>
				<button
					type="submit"
					className="btn btn-desert-outline btn-sm"
					disabled={!text.trim()}
				>
					Save note
				</button>
			</form>

			{notes
				.filter((note) => note.lessonSlug === lessonSlug)
				.map((note) => (
					<div key={note.id} className="lesson-note">
						<div>
							<p>{note.text}</p>
							<small>{note.time}</small>
						</div>
						<button type="button" onClick={() => remove(note.id)} aria-label="Delete note">
							<i className="bi bi-trash" aria-hidden="true"></i>
						</button>
					</div>
				))}
		</>
	);
}
