"use client";

import { ArrowUp, CircleAlert, Loader } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { site } from "../../content";
import { useEntrance } from "../use-entrance";
import { isEmail } from "./is-email";
import { useTypedExamples } from "./use-typed-examples";

/** The questions, in order. "done" is after the last one. */
type Step = "email" | "name" | "message" | "done";
type Status = "asking" | "thinking" | "sending" | "sent" | "failed";

const THOUGHT_MS = 1800; // how long each line shows while the visitor waits
const WORD_MS = 45; // between the words of a bubble
const WORDS_MAX_MS = 700; // however long the text is

/** What the visitor reads while they wait, in order. Made from what they have just told us. */
const thoughts = {
  email: (email: string) => [
    "Thinking",
    `Admiring your ${email.split("@").pop()} address`,
    "Pretending to be an AI",
  ],
  name: (name: string) => [
    "Thinking",
    `Practising how to say ${name}`,
    `Telling my rubber duck about ${name}`,
    "Warming up my one brain cell",
  ],
  message: (name: string) => [
    "Reading it twice",
    `Nodding along with ${name}`,
    "Folding it into a paper plane",
    `Aiming for ${site.name}’s inbox`,
  ],
};

// Shown one after another in the empty message field. Short enough to fit it on a phone.
const EXAMPLES = {
  email: ["Enter your email here"],
  name: ["Your name"],
  message: ["A site for my startup", "A dashboard that feels fast", "An AI feature for my app", "A role on our team"],
};

/** What is wrong with an answer, or nothing if it is fine. */
function problemWith(name: keyof typeof EXAMPLES, value: string) {
  if (name === "name") return value.trim() ? "" : "Tell me what to call you first.";
  if (name === "message") return value.trim() ? "" : "Write a few words first.";
  if (!value.trim()) return "Enter your email first.";
  if (!value.includes("@")) return "That’s missing an @, like name@example.com.";
  return isEmail(value) ? "" : "That doesn’t look complete. Try name@example.com.";
}

async function sendLead(lead: { name: string; email: string; message: string; website: string }) {
  try {
    const response = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(lead),
    });
    return response.ok;
  } catch {
    return false; // Offline, or the server could not be reached.
  }
}

const delay = (ms: number) => ({ "--entrance-delay": `${ms}ms` }) as CSSProperties;
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const theirs =
  "w-fit max-w-[min(85%,42rem)] rounded-[20px] rounded-bl-[4px] bg-surface px-4 py-2.5 text-pretty wrap-anywhere";
const mine =
  "ml-auto w-fit max-w-[min(85%,42rem)] rounded-[20px] rounded-br-[4px] bg-accent-soft text-[#1a1a1a]";
const link = "cursor-pointer text-accent-text underline decoration-1 underline-offset-[5px]";

/** Text that comes out of a blur word by word. */
function Words({ children: text }: { children: string }) {
  const parts = text.split(/(\s+)/); // Keeps the spaces and line breaks, as every second part.
  return parts.map((part, i) =>
    i % 2 ? (
      part
    ) : (
      <span
        key={i}
        className="chat-in inline-block"
        style={delay(150 + (i / 2) * Math.min(WORD_MS, (WORDS_MAX_MS * 2) / parts.length))}
      >
        {part}
      </span>
    ),
  );
}

/** Anything passed as children follows the last word. */
function Reply({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <p className={`chat-in mt-4 ${theirs}`}>
      <Words>{text}</Words>
      {children && (
        <>
          {" "}
          <span className="chat-in inline-block" style={delay(150 + text.split(" ").length * WORD_MS)}>
            {children}
          </span>
        </>
      )}
    </p>
  );
}

function Answer({ children }: { children: string }) {
  return (
    <p className={`chat-in mt-6 px-4 py-2.5 wrap-anywhere whitespace-pre-wrap ${mine}`}>
      <Words>{children}</Words>
    </p>
  );
}

/** Goes through the lines one by one and stays on the last. */
function Waiting({ lines }: { lines: string[] }) {
  const [shown, setShown] = useState(0);
  const isLast = shown >= lines.length - 1;

  useEffect(() => {
    if (isLast) return;
    const timer = window.setTimeout(() => setShown(shown + 1), THOUGHT_MS);
    return () => window.clearTimeout(timer);
  }, [shown, isLast]);

  return (
    <div className="chat-in mt-4 flex w-fit items-center gap-2.5 py-2.5 text-muted">
      <Loader aria-hidden className="size-4 shrink-0 motion-safe:animate-[spin_1s_steps(8)_infinite]" />
      {/* The key makes each line a new element, so it comes out of its own blur. */}
      <p key={shown} className="chat-in wrap-anywhere">
        <span className="chat-shimmer">{lines[shown]}</span>
      </p>
    </div>
  );
}

type QuestionProps = {
  name: keyof typeof EXAMPLES;
  label: string;
  maxLength: number;
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  /** Waits for the reply above to finish, and takes the focus. Left out for the first question. */
  after?: string;
};

function Question({ name, label, maxLength, value, onChange, onSubmit, after }: QuestionProps) {
  const form = useRef<HTMLFormElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const [problem, setProblem] = useState("");
  const placeholder = useTypedExamples(EXAMPLES[name], !value);
  const isReply = after !== undefined;

  useEffect(() => {
    // Only if the visitor has not gone somewhere else on the page in the meantime.
    if (isReply && document.activeElement === document.body) form.current?.querySelector<HTMLElement>("[name]")?.focus();
  }, [isReply]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const found = problemWith(name, value);
    if (!found) return onSubmit();
    setProblem(found);
    form.current?.querySelector<HTMLElement>("[name]")?.focus();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    bubble.current?.animate(
      { translate: ["0", "-8px", "7px", "-5px", "3px", "0"] },
      { duration: 380, easing: "ease-out" },
    );
  }

  function change(next: string) {
    setProblem("");
    onChange(next);
  }

  function sendOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
    // On touch keyboards Enter is the only way to start a new line, so leave it alone there.
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || isTouch) return;
    event.preventDefault();
    form.current?.requestSubmit();
  }

  const field = {
    name,
    "aria-label": label,
    placeholder,
    maxLength,
    value,
    required: true,
    "aria-invalid": problem !== "",
    "aria-describedby": `${name}-problem`,
    // 16px on phones, because iOS zooms the page into any smaller field.
    className:
      "field-sizing-content max-h-60 min-w-0 flex-1 resize-none bg-transparent py-3 pl-5 text-base leading-normal caret-accent-text outline-none! placeholder:text-muted sm:text-sm",
  };

  return (
    <form
      ref={form}
      onSubmit={submit}
      noValidate // The chat says what is wrong itself, in place of the browser's own popup.
      className={`mt-6 ${isReply ? "chat-in" : ""}`}
      style={isReply ? delay(250 + after.split(" ").length * WORD_MS) : undefined}
    >
      <div
        ref={bubble}
        className="chat-composer ml-auto flex w-fit max-w-[min(100%,42rem)] min-w-[min(100%,22rem)] cursor-text rounded-[24px]"
        onClick={() => form.current?.querySelector<HTMLElement>("[name]")?.focus()}
      >
        {name === "message" ? (
          <textarea {...field} rows={1} onChange={(event) => change(event.target.value)} onKeyDown={sendOnEnter} />
        ) : (
          <input
            {...field}
            type={name === "email" ? "email" : "text"}
            autoComplete={name}
            onChange={(event) => change(event.target.value)}
          />
        )}
        <button
          type="submit"
          aria-label="Send"
          className={`relative m-1.5 grid size-9 shrink-0 cursor-pointer touch-manipulation place-items-center self-end rounded-full transition-[background-color,color,scale] duration-200 after:absolute after:-inset-1 motion-safe:active:scale-95 ${
            value.trim() ? "bg-accent text-[#1a1a1a]" : "bg-foreground/10 text-muted"
          }`}
        >
          <ArrowUp aria-hidden className="size-[18px]" />
        </button>
      </div>
      <p id={`${name}-problem`} role="alert" className="text-xs text-accent-text not-empty:mt-2">
        {problem && (
          <span className="chat-in flex items-center justify-end gap-1.5">
            <CircleAlert aria-hidden className="size-3.5 shrink-0" />
            {problem}
          </span>
        )}
      </p>
    </form>
  );
}

export default function Chat() {
  const chat = useEntrance<HTMLDivElement>(350);
  const trap = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>("email");
  const [status, setStatus] = useState<Status>("asking");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  const firstName = name.trim().split(/\s+/)[0];
  // Only ever read while waiting, for the answer that was just given.
  const lines = {
    email: [],
    name: thoughts.email(email),
    message: thoughts.name(firstName),
    done: thoughts.message(firstName),
  };

  async function next(to: "name" | "message") {
    setStep(to);
    setStatus("thinking");
    await pause(lines[to].length * THOUGHT_MS);
    setStatus("asking");
  }

  async function send() {
    setStep("done");
    setStatus("sending");
    const [sent] = await Promise.all([
      sendLead({ name, email, message, website: trap.current?.value ?? "" }),
      pause(lines.done.length * THOUGHT_MS),
    ]);
    setStatus(sent ? "sent" : "failed");
  }

  const askName = "Got it. What should I call you?";
  const askMessage = `Nice to meet you, ${name.trim()}. What are you working on?`;
  const thanks = `Soooo, ${firstName}. I’ve got your message. We’ll email you at`;
  const sorry = "Sorry, that didn’t send.";

  const hasEmail = step !== "email";
  const hasName = step === "message" || step === "done";
  const isAsking = status === "asking";

  // What a screen reader hears. The bubbles themselves are split into words.
  const spoken = {
    asking: { email: "", name: askName, message: askMessage, done: "" }[step],
    thinking: "Thinking",
    sending: "Sending",
    sent: `${thanks} ${email}.`,
    failed: sorry,
  }[status];

  const draft = `mailto:${site.email}?subject=${encodeURIComponent("Hello from your portfolio")}&body=${encodeURIComponent(message)}`;

  return (
    <div ref={chat} className="chat mt-8 font-secondary text-sm leading-normal font-normal sm:mt-10">
      <p className={theirs}>I’m currently open for new projects.</p>
      <p className={`mt-1.5 ${theirs}`}>
        Just leave me a message if you have one in mind.{" "}
        <span className="text-muted">Your details are only used to reply to you.</span>
      </p>

      {step === "email" && (
        <Question
          name="email"
          label="Your email"
          maxLength={254}
          value={email}
          onChange={setEmail}
          onSubmit={() => next("name")}
        />
      )}

      {hasEmail && <Answer>{email}</Answer>}
      {hasEmail && isAsking && (
        <button
          type="button"
          onClick={() => setStep("email")}
          className="mt-1 ml-auto block cursor-pointer py-1 text-xs text-muted underline decoration-1 underline-offset-[5px] transition-colors hover:text-foreground"
        >
          Change email
        </button>
      )}

      {hasEmail && (hasName || isAsking) && <Reply text={askName} />}
      {step === "name" && isAsking && (
        <Question
          name="name"
          label="Your name"
          maxLength={100}
          value={name}
          onChange={setName}
          onSubmit={() => next("message")}
          after={askName}
        />
      )}

      {hasName && <Answer>{name.trim()}</Answer>}
      {hasName && (step === "done" || isAsking) && <Reply text={askMessage} />}
      {step === "message" && isAsking && (
        <Question
          name="message"
          label="Your message"
          maxLength={4000}
          value={message}
          onChange={setMessage}
          onSubmit={send}
          after={askMessage}
        />
      )}

      {step === "done" && <Answer>{message.trim()}</Answer>}
      {(status === "thinking" || status === "sending") && <Waiting key={step} lines={lines[step]} />}
      {status === "sent" && (
        <Reply text={thanks}>
          <span className="text-accent-text">{email}</span>.
        </Reply>
      )}
      {status === "failed" && (
        <Reply text={sorry}>
          <button type="button" onClick={send} className={link}>
            Try again
          </button>{" "}
          or{" "}
          <a href={draft} className={link}>
            email me directly
          </a>
          .
        </Reply>
      )}

      <p role="status" className="sr-only">
        {spoken}
      </p>
      {/* Hidden from people; bots tend to fill it in. */}
      <input ref={trap} name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
    </div>
  );
}
