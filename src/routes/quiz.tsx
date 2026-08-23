import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { titles, type Title } from "@/data/catalog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/quiz")({
  head: () => ({
    meta: [
      { title: "Marvel Trivia Quiz — MarvelVerse" },
      {
        name: "description",
        content:
          "Ten questions drawn from 166 Marvel titles. Test your knowledge of release years, universes and casts.",
      },
      { property: "og:title", content: "Marvel Trivia Quiz — MarvelVerse" },
      {
        property: "og:description",
        content: "Ten questions on Marvel release years, universes and casts. How high can you score?",
      },
    ],
  }),
  component: Quiz,
});

interface Question {
  prompt: string;
  poster?: string | null | undefined;
  options: string[];
  answer: string;
}

const QUESTION_COUNT = 10;

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

function buildQuiz(): Question[] {
  const pool = titles.filter((t) => t.year && t.poster);
  const used = new Set<string>();
  const questions: Question[] = [];

  let guard = 0;
  while (questions.length < QUESTION_COUNT && guard++ < 500) {
    const t = pick(pool);
    if (used.has(t.slug)) continue;
    used.add(t.slug);
    questions.push(Math.random() < 0.5 ? yearQuestion(t, pool) : universeQuestion(t));
  }
  return questions;
}

function yearQuestion(t: Title, pool: Title[]): Question {
  const answer = String(t.year);
  const wrong = new Set<string>();
  while (wrong.size < 3) {
    const y = String(pick(pool).year);
    if (y !== answer) wrong.add(y);
  }
  return {
    prompt: `What year was "${t.title}" released?`,
    poster: t.poster,
    options: shuffle([answer, ...wrong]),
    answer,
  };
}

function universeQuestion(t: Title): Question {
  const answer = t.universe;
  const all = ["MCU", "Sony", "Fox", "Marvel TV", "Animated", "Legacy"];
  const wrong = shuffle(all.filter((u) => u !== answer)).slice(0, 3);
  return {
    prompt: `Which universe does "${t.title}" belong to?`,
    poster: t.poster,
    options: shuffle([answer, ...wrong]),
    answer,
  };
}

function Quiz() {
  const { user } = useAuth();
  const [questions, setQuestions] = useState<Question[]>(() => buildQuiz());
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [saved, setSaved] = useState(false);

  const q = questions[index]!;

  function choose(option: string) {
    if (picked) return;
    setPicked(option);
    if (option === q.answer) setScore((s) => s + 1);
  }

  async function next() {
    if (index + 1 >= questions.length) {
      setDone(true);
      const final = score;
      if (user && !saved) {
        const { error } = await supabase
          .from("quiz_scores")
          .insert({ user_id: user.id, score: final, total: questions.length });
        if (!error) setSaved(true);
        else toast.error("Couldn't save your score");
      }
      return;
    }
    setIndex((i) => i + 1);
    setPicked(null);
  }

  function restart() {
    setQuestions(buildQuiz());
    setIndex(0);
    setPicked(null);
    setScore(0);
    setDone(false);
    setSaved(false);
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="display-title text-4xl sm:text-5xl">Marvel trivia</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Ten questions pulled from the full catalogue. New set every round.
      </p>

      {done ? (
        <div className="panel mt-8 p-8 text-center">
          <p className="display-title text-6xl text-primary">
            {score}/{questions.length}
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            {score === questions.length
              ? "Flawless. Kevin Feige would be proud."
              : score >= 7
                ? "Strong showing, true believer."
                : "Time for a rewatch marathon."}
          </p>
          {user ? (
            saved && <p className="mt-2 text-xs text-gold">Score saved to your account</p>
          ) : (
            <p className="mt-2 text-xs text-muted-foreground">Sign in to save your scores.</p>
          )}
          <button
            onClick={restart}
            className="mt-6 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            Play again
          </button>
        </div>
      ) : (
        <div className="panel mt-8 p-6">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Question {index + 1} of {questions.length}
            </span>
            <span>Score {score}</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full bg-primary transition-all"
              style={{ width: `${((index + 1) / questions.length) * 100}%` }}
            />
          </div>

          <div className="mt-6 flex gap-4">
            {q.poster && (
              <img
                src={q.poster}
                alt=""
                width={500}
                height={750}
                className="h-32 w-22 shrink-0 rounded-md border border-border object-cover"
              />
            )}
            <h2 className="text-lg font-semibold leading-snug">{q.prompt}</h2>
          </div>

          <div className="mt-6 grid gap-2">
            {q.options.map((o) => {
              const isAnswer = o === q.answer;
              const state = picked
                ? isAnswer
                  ? "correct"
                  : o === picked
                    ? "wrong"
                    : "idle"
                : "idle";
              return (
                <button
                  key={o}
                  onClick={() => choose(o)}
                  disabled={Boolean(picked)}
                  className={cn(
                    "rounded-lg border px-4 py-3 text-left text-sm transition-colors",
                    state === "correct" && "border-primary bg-primary/20",
                    state === "wrong" && "border-destructive bg-destructive/15",
                    state === "idle" && "border-border hover:border-primary",
                  )}
                >
                  {o}
                </button>
              );
            })}
          </div>

          {picked && (
            <button
              onClick={() => void next()}
              className="mt-5 w-full rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              {index + 1 >= questions.length ? "See results" : "Next question"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
