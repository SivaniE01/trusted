import { quizQuestions } from "@/lib/content/quiz";

/** Stored quiz answers ([{ questionId, answerIndex }]) shown as the words the visitor picked. */
export function AnswerList({ answers }: { answers: unknown }) {
  const list = Array.isArray(answers) ? (answers as { questionId?: string; answerIndex?: number }[]) : [];
  return (
    <ul className="m-0 list-none p-0 text-sm leading-7">
      {list.map((answer, i) => {
        const question = quizQuestions.find((q) => q.id === answer.questionId);
        return (
          <li key={i}>
            <span className="text-muted">{question?.question ?? answer.questionId}</span>{" "}
            {question?.answers[answer.answerIndex ?? -1] ?? "—"}
          </li>
        );
      })}
    </ul>
  );
}
