import React, { useEffect, useMemo, useRef, useState } from "react";
import DarkVeil from './DarkVeil';
<div className="relative w-full h-[600px]">
  <DarkVeil />
</div>


const WORD_BANK = `time year people way day man thing woman life child world school state family student group country problem hand part place case week company system program question work government number night point home water room mother area money story fact month lot right study book eye job word business issue side kind head house service friend father power hour game line end member law car city community name president team minute idea kid body information back parent face others level office door health person art war history party result change morning reason research girl guy moment air teacher force education foot boy age policy everything process music market sense service`
  .split(/\s+/)
  .filter(Boolean);

const QUOTES = [
  "Simplicity is the soul of efficiency.",
  "Code is like humor. When you have to explain it, it’s bad.",
  "Premature optimization is the root of all evil.",
  "Programs must be written for people to read.",
  "First, solve the problem. Then, write the code.",
  "Talk is cheap. Show me the code.",
  "Make it work, make it right, make it fast.",
  "The only way to learn a new programming language is by writing programs in it.",
];

function makeWords(count = 50) {
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push(WORD_BANK[Math.floor(Math.random() * WORD_BANK.length)]);
  }
  return out.join(" ");
}

function classNames(...xs) {
  return xs.filter(Boolean).join(" ");
}

export default function TypingSpeedMaster() {
  const [mode, setMode] = useState("words");
  const [wordCount, setWordCount] = useState(50);
  const [duration, setDuration] = useState(60);
  const [timed, setTimed] = useState(true);

  const [rawText, setRawText] = useState("");
  const [index, setIndex] = useState(0);
  const [errors, setErrors] = useState(0);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(duration);
  const [elapsed, setElapsed] = useState(0);

  const [showCustom, setShowCustom] = useState(false);
  const [customText, setCustomText] = useState("");

  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(true);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const finishedOnceRef = useRef(false);

  const inputRef = useRef(null);
  const tickRef = useRef(null);

  // Load history from localStorage
  useEffect(() => {
    const data = localStorage.getItem("typing_history");
    if (data) setHistory(JSON.parse(data));
  }, []);

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem("typing_history", JSON.stringify(history));
  }, [history]);

  // Initialize text
  useEffect(() => {
    if (mode === "quote") {
      applyPassage(QUOTES[Math.floor(Math.random() * QUOTES.length)], true);
    } else if (mode === "words") {
      applyPassage(makeWords(wordCount), true);
    }
  }, [mode, wordCount]);

  useEffect(() => setTimeLeft(duration), [duration]);

  // Timer
  useEffect(() => {
    if (!started || finished || !timed) return;
    tickRef.current && clearInterval(tickRef.current);
    tickRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(tickRef.current);
          setFinished(true);
          return 0;
        }
        return t - 1;
      });
      setElapsed((e) => e + 1);
    }, 1000);
    return () => clearInterval(tickRef.current);
  }, [started, finished, timed]);

  // Save history when finished
  useEffect(() => {
    if (finished && !finishedOnceRef.current && rawText.length > 0) {
      saveHistory();
      finishedOnceRef.current = true;
    }
    if (!finished) finishedOnceRef.current = false;
  }, [finished]);

  function applyPassage(text, keepMode = false) {
    setRawText(text);
    setIndex(0);
    setErrors(0);
    setStarted(false);
    setFinished(false);
    setTimeLeft(duration);
    setElapsed(0);
    if (!keepMode) setMode("custom");
    setTimeout(() => inputRef.current?.focus(), 50);
  }

  function handleKey(e) {
    if (showCustom) return;
    if (finished) return;
    const key = e.key;
    if (!started && key.length === 1) setStarted(true);

    if (key === "Backspace") {
      e.preventDefault();
      if (index > 0) setIndex((i) => i - 1);
      return;
    }

    if (key.length === 1) {
      e.preventDefault();
      const expected = rawText[index] || "";
      setIndex((i) => i + 1);
      if (key !== expected) setErrors((er) => er + 1);
      if (!timed && index + 1 === rawText.length) setFinished(true);
    }
  }

  function resetAll() {
    if (mode === "custom") {
      setIndex(0);
      setErrors(0);
      setStarted(false);
      setFinished(false);
      setTimeLeft(duration);
      setElapsed(0);
      inputRef.current?.focus();
    } else {
      const text =
        mode === "quote"
          ? QUOTES[Math.floor(Math.random() * QUOTES.length)]
          : makeWords(wordCount);
      applyPassage(text, true);
    }
  }

  function saveHistory() {
    const minutes = Math.max(elapsed, 1) / 60;
    const correct = index - errors;
    const wpm = minutes > 0 ? Math.round((correct / 5) / minutes) : 0;
    const cpm = minutes > 0 ? Math.round(correct / minutes) : 0;
    const acc = index > 0 ? Math.round((correct / index) * 100) : 100;

    const record = {
      id: Date.now(),
      date: new Date().toLocaleString(),
      mode,
      wpm,
      cpm,
      acc,
      errors,
      duration,
      timed,
      chars: rawText.length,
      words: rawText.split(/\s+/).filter(Boolean).length,
    };
    setHistory((h) => [record, ...h]);
  }

  function downloadCSV(records = history) {
    if (!records.length) return;
    const headers = [
      "Date",
      "Mode",
      "WPM",
      "CPM",
      "Accuracy",
      "Errors",
      "Duration(s)",
      "Timed",
      "Chars",
      "Words",
    ];
    const rows = records.map((r) =>
      [
        r.date,
        r.mode,
        r.wpm,
        r.cpm,
        r.acc + "%",
        r.errors,
        r.duration,
        r.timed ? "Yes" : "No",
        r.chars,
        r.words,
      ].join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "typing_results.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const minutes = Math.max(elapsed, started ? 1 : 0) / 60;
  const correctChars = index - errors;
  const wpm = minutes > 0 ? Math.round((correctChars / 5) / minutes) : 0;
  const cpm = minutes > 0 ? Math.round(correctChars / minutes) : 0;
  const accuracy = index > 0 ? Math.round(((index - errors) / index) * 100) : 100;

  const progress = timed
    ? Math.max(0, 100 - (timeLeft / duration) * 100)
    : Math.min(100, (index / Math.max(1, rawText.length)) * 100);

  return (
    <div className="relative min-h-screen w-full bg-zinc-950 text-zinc-100 overflow-hidden" onClick={() => !showCustom && inputRef.current?.focus()}>
    {/* Animated OGL Background */}
    <div className="absolute inset-0 -z-0 pointer-events-none">
      <DarkVeil
        hueShift={15}
        noiseIntensity={0.03}
        scanlineIntensity={0.15}
        scanlineFrequency={3.0}
        warpAmount={0.1}
        speed={0.5}
        resolutionScale={1}
      />
    </div>

      <div className="relative z-10 mx-auto max-w-4xl px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-3xl font-bold tracking-tight">Typing Speed Master</h1>
          <button
            onClick={resetAll}
            className="rounded-2xl bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white shadow hover:bg-indigo-500"
          >
            Restart
          </button>
        </div>

        {/* Top Controls */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {/* Mode card */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3 shadow-sm backdrop-blur-sm">
            <label className="block text-xs uppercase tracking-wide opacity-70">Mode</label>
            <div className="mt-1 flex flex-wrap gap-2">
              {["words", "quote", "custom"].map((m) => (
                <button
                  key={m}
                  className={classNames(
                    "rounded-xl px-3 py-1 text-sm",
                    mode === m ? "bg-indigo-600 text-white" : "bg-zinc-800"
                  )}
                  onClick={() => (m === "custom" ? setShowCustom(true) : setMode(m))}
                >
                  {m.charAt(0).toUpperCase() + m.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Words count */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3 shadow-sm backdrop-blur-sm">
            <label className="block text-xs uppercase tracking-wide opacity-70">Words</label>
            <div className="mt-1 flex flex-wrap gap-2">
              {[25, 50, 100].map((n) => (
                <button
                  key={n}
                  className={classNames(
                    "rounded-xl px-3 py-1 text-sm",
                    wordCount === n ? "bg-indigo-600 text-white" : "bg-zinc-800"
                  )}
                  onClick={() => {
                    setWordCount(n);
                    setMode("words");
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {/* Timer */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3 shadow-sm backdrop-blur-sm">
            <label className="block text-xs uppercase tracking-wide opacity-70">Timer</label>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <div className="flex gap-2">
                {[15, 30, 60, 120].map((s) => (
                  <button
                    key={s}
                    className={classNames(
                      "rounded-xl px-3 py-1 text-sm",
                      duration === s ? "bg-indigo-600 text-white" : "bg-zinc-800"
                    )}
                    onClick={() => setDuration(s)}
                  >
                    {s}s
                  </button>
                ))}
              </div>
              <label className="ml-auto inline-flex cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" checked={timed} onChange={(e) => setTimed(e.target.checked)} />
                <span>Timed</span>
              </label>
            </div>
          </div>
        </div>

        {/* Progress */}
        <div className="mt-6 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-[width]"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Typing Box */}
        <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 shadow-sm backdrop-blur">
          <div className="italic text-sm opacity-70 mb-2">
            {timed ? `Time left: ${timeLeft}s` : `Remaining: ${rawText.length - index} chars`}
          </div>
          <div
            className="min-h-[140px] select-none whitespace-pre-wrap rounded-xl p-4 leading-8 text-lg tracking-wide outline-none"
            role="textbox"
            tabIndex={0}
            ref={inputRef}
            onKeyDown={handleKey}
          >
            {rawText.split("").map((ch, i) => (
              <span
                key={i}
                className={
                  i < index
                    ? "text-emerald-500"
                    : "text-zinc-400"
                }
              >
                {ch}
              </span>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="WPM" value={wpm} />
          <Stat label="Accuracy" value={`${accuracy}%`} />
          <Stat label="CPM" value={cpm} />
          <Stat label="Errors" value={errors} />
        </div>

        {/* History Section */}
        <div className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 shadow-sm backdrop-blur transition-all duration-500">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">History</h2>
            <div className="flex gap-2">
              <button
                onClick={() => setShowHistory((s) => !s)}
                className="rounded-xl px-3 py-1.5 text-sm bg-zinc-800"
              >
                {showHistory ? "Hide" : "Show"}
              </button>
              <button
                onClick={() => downloadCSV()}
                className="rounded-xl px-3 py-1.5 text-sm bg-blue-600 text-white disabled:opacity-50"
                disabled={!history.length}
              >
                Download All (CSV)
              </button>
              <button
                onClick={() => setShowClearConfirm(true)}
                className="rounded-xl px-3 py-1.5 text-sm bg-rose-600 text-white disabled:opacity-50"
                disabled={!history.length}
              >
                Clear History
              </button>
            </div>
          </div>

          <div className={`overflow-hidden transition-all duration-500 ${showHistory ? "max-h-[500px] opacity-100" : "max-h-0 opacity-0"}`}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left opacity-70">
                  <tr>
                    <th>Date</th><th>Mode</th><th>WPM</th><th>CPM</th><th>Accuracy</th>
                    <th>Errors</th><th>Duration</th><th>Timed</th><th>Chars</th><th>Words</th><th>CSV</th>
                  </tr>
                </thead>
                <tbody>
                  {history.length === 0 ? (
                    <tr><td colSpan={11} className="py-3 text-center opacity-60">No results yet.</td></tr>
                  ) : (
                    history.map((r) => (
                      <tr key={r.id} className="border-t border-zinc-800">
                        <td>{r.date}</td><td>{r.mode}</td><td>{r.wpm}</td><td>{r.cpm}</td>
                        <td>{r.acc}%</td><td>{r.errors}</td><td>{r.duration}s</td>
                        <td>{r.timed ? "Yes" : "No"}</td><td>{r.chars}</td><td>{r.words}</td>
                        <td><button onClick={() => downloadCSV([r])} className="rounded px-2 py-1 text-xs bg-zinc-800">CSV</button></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Custom Text Modal */}
      {showCustom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowCustom(false)} />
          <div className="relative w-full max-w-2xl rounded-2xl border border-zinc-800 bg-zinc-900 shadow-xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
              <h2 className="text-lg font-semibold">Use your own paragraph</h2>
              <button className="text-sm opacity-70 hover:opacity-100" onClick={() => setShowCustom(false)}>
                ✕
              </button>
            </div>
            <div className="p-4">
              <textarea
                className="w-full min-h-[180px] rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-zinc-100 outline-none"
                placeholder="Paste your paragraph here..."
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
              />
              <div className="mt-3 flex items-center justify-between text-xs opacity-70">
                <span>{customText.trim().length} characters</span>
                <span>Press Esc to close</span>
              </div>
            </div>
            <div className="flex justify-end gap-2 px-4 py-3 border-t border-zinc-800">
              <button className="rounded-xl px-3 py-1.5 text-sm bg-zinc-800" onClick={() => setShowCustom(false)}>
                Cancel
              </button>
              <button
                className="rounded-xl px-3 py-1.5 text-sm bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-50"
                onClick={() => {
                  if (customText.trim()) {
                    applyPassage(customText.trim(), false);
                    setShowCustom(false);
                  }
                }}
                disabled={!customText.trim()}
              >
                Use this text
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear History Modal */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowClearConfirm(false)} />
          <div className="relative w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-xl">
            <h2 className="text-lg font-semibold mb-3">Clear all history?</h2>
            <p className="text-sm opacity-80 mb-4">This will permanently delete all saved test results.</p>
            <div className="flex justify-end gap-2">
              <button className="rounded-xl px-3 py-1.5 text-sm bg-zinc-800" onClick={() => setShowClearConfirm(false)}>
                Cancel
              </button>
              <button
                className="rounded-xl px-3 py-1.5 text-sm bg-rose-600 text-white hover:bg-rose-500"
                onClick={() => {
                  setHistory([]);
                  setShowClearConfirm(false);
                }}
              >
                Clear
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 text-center shadow-sm backdrop-blur">
      <div className="text-xs uppercase tracking-wide opacity-70">{label}</div>
      <div className="mt-2 text-3xl font-semibold tabular-nums">{value}</div>
    </div>
  );
}
