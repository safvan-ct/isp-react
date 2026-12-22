import { useState } from "react";
import LessonCard from "./LessonCard";

/** Style and icon of an option; `chosen` is undefined until the question is answered. */
const getResult = (position, correct, chosen) => {
	if (chosen !== undefined && position === correct) {
		return { style: "right", icon: "bi-check-circle-fill" };
	}
	if (position === chosen) return { style: "wrong", icon: "bi-x-circle-fill" };
	return { style: "", icon: "bi-circle" };
};

/** The questions of a lesson. The answers are not saved. */
export default function LessonQuiz({ questions, lang }) {
	const [answers, setAnswers] = useState({}); // position of the chosen option, by question id

	const answered = questions.filter(({ id }) => answers[id] !== undefined).length;
	const right = questions.filter(
		({ id, correct_option }) => answers[id] === correct_option,
	).length;

	return (
		<LessonCard
			icon="bi-patch-question"
			collapsible
			title="Test yourself"
			note={`${answered} of ${questions.length} answered`}
		>
			{questions.map(({ id, question, options, correct_option, explanation }, index) => {
				const chosen = answers[id];
				const isAnswered = chosen !== undefined;
				return (
					<fieldset key={id} className="lesson-question">
						<legend lang={lang}>
							{index + 1}. {question}
						</legend>
						<div className="lesson-grid">
							{options.map((option, position) => {
								const { style, icon } = getResult(position, correct_option, chosen);
								return (
									<button
										key={position}
										type="button"
										className={`lesson-option ${style}`}
										lang={lang}
										disabled={isAnswered}
										onClick={() => setAnswers({ ...answers, [id]: position })}
									>
										<i className={`bi ${icon}`} aria-hidden="true"></i>
										{option}
									</button>
								);
							})}
						</div>
						<div role="status">
							{isAnswered && (
								<p className="lesson-answer">
									<strong>{chosen === correct_option ? "Right." : "Not right."}</strong>{" "}
									<span lang={lang}>{explanation}</span>
								</p>
							)}
						</div>
					</fieldset>
				);
			})}

			{answered === questions.length && (
				<div className="d-flex align-items-center justify-content-between gap-3">
					<span className="fw-bold">
						{right} of {questions.length} right
					</span>
					<button
						type="button"
						className="btn btn-desert-outline btn-sm"
						onClick={() => setAnswers({})}
					>
						Try again
					</button>
				</div>
			)}
		</LessonCard>
	);
}
