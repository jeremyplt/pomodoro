"use client";

import { useState, useEffect, useRef, useCallback } from "react";

type Mode = "work" | "short_break" | "long_break";

const DURATIONS: Record<Mode, number> = {
  work: 25 * 60,
  short_break: 5 * 60,
  long_break: 15 * 60,
};

const MODE_LABELS: Record<Mode, string> = {
  work: "Focus",
  short_break: "Short Break",
  long_break: "Long Break",
};

const MODE_COLORS: Record<Mode, string> = {
  work: "from-red-500 to-orange-500",
  short_break: "from-green-500 to-emerald-500",
  long_break: "from-blue-500 to-indigo-500",
};

interface Session {
  mode: Mode;
  duration: number;
  completedAt: string;
  task?: string;
}

export default function Home() {
  const [mode, setMode] = useState<Mode>("work");
  const [timeLeft, setTimeLeft] = useState(DURATIONS.work);
  const [isRunning, setIsRunning] = useState(false);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [pomodoroCount, setPomodoroCount] = useState(0);
  const [task, setTask] = useState("");
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Load from localStorage
  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem("pomo_sessions") || "[]");
    setSessions(stored);
    const todaySessions = stored.filter((s: Session) =>
      s.mode === "work" && s.completedAt.startsWith(new Date().toISOString().slice(0, 10))
    );
    setPomodoroCount(todaySessions.length);
  }, []);

  const switchMode = useCallback((newMode: Mode) => {
    setMode(newMode);
    setTimeLeft(DURATIONS[newMode]);
    setIsRunning(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
  }, []);

  useEffect(() => {
    if (!isRunning) return;
    intervalRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          // Timer complete
          clearInterval(intervalRef.current!);
          setIsRunning(false);

          // Save session
          const session: Session = {
            mode,
            duration: DURATIONS[mode],
            completedAt: new Date().toISOString(),
            task: task || undefined,
          };
          const updated = [...sessions, session];
          setSessions(updated);
          localStorage.setItem("pomo_sessions", JSON.stringify(updated));

          if (mode === "work") {
            const newCount = pomodoroCount + 1;
            setPomodoroCount(newCount);
            // Auto-switch to break
            if (newCount % 4 === 0) {
              switchMode("long_break");
            } else {
              switchMode("short_break");
            }
          } else {
            switchMode("work");
          }

          // Try to play notification sound
          try { new Audio("data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgA").play(); } catch {}

          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isRunning, mode, sessions, pomodoroCount, task, switchMode]);

  // Update page title
  useEffect(() => {
    const m = Math.floor(timeLeft / 60);
    const s = timeLeft % 60;
    document.title = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")} - ${MODE_LABELS[mode]}`;
  }, [timeLeft, mode]);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const progress = ((DURATIONS[mode] - timeLeft) / DURATIONS[mode]) * 100;

  const todaySessions = sessions.filter(
    (s) => s.mode === "work" && s.completedAt.startsWith(new Date().toISOString().slice(0, 10))
  );
  const todayMinutes = todaySessions.length * 25;

  return (
    <main className={`min-h-screen bg-gradient-to-br ${MODE_COLORS[mode]} flex items-center justify-center transition-all duration-500`}>
      <div className="max-w-md w-full text-center space-y-8 p-6">
        {/* Mode tabs */}
        <div className="flex gap-2 justify-center">
          {(["work", "short_break", "long_break"] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => switchMode(m)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                mode === m ? "bg-white/30 text-white" : "text-white/60 hover:text-white/80"
              }`}
            >
              {MODE_LABELS[m]}
            </button>
          ))}
        </div>

        {/* Timer */}
        <div className="relative">
          <div className="w-64 h-64 mx-auto rounded-full border-4 border-white/20 flex items-center justify-center relative">
            {/* Progress ring */}
            <svg className="absolute inset-0 w-full h-full -rotate-90">
              <circle cx="128" cy="128" r="122" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="4" />
              <circle
                cx="128" cy="128" r="122" fill="none" stroke="white" strokeWidth="4"
                strokeDasharray={`${2 * Math.PI * 122}`}
                strokeDashoffset={`${2 * Math.PI * 122 * (1 - progress / 100)}`}
                strokeLinecap="round"
                className="transition-all duration-1000"
              />
            </svg>
            <div>
              <p className="text-6xl font-mono font-bold text-white">
                {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
              </p>
              <p className="text-white/60 text-sm mt-1">{MODE_LABELS[mode]}</p>
            </div>
          </div>
        </div>

        {/* Task input */}
        <input
          type="text"
          value={task}
          onChange={(e) => setTask(e.target.value)}
          placeholder="What are you working on?"
          className="w-full bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/40 text-center focus:outline-none focus:ring-2 focus:ring-white/30"
        />

        {/* Controls */}
        <div className="flex gap-4 justify-center">
          <button
            onClick={() => setIsRunning(!isRunning)}
            className="px-8 py-3 bg-white text-gray-900 rounded-xl font-bold text-lg hover:bg-white/90 transition-all transform hover:scale-105"
          >
            {isRunning ? "Pause" : "Start"}
          </button>
          <button
            onClick={() => switchMode(mode)}
            className="px-4 py-3 bg-white/10 text-white rounded-xl hover:bg-white/20 transition-all"
          >
            Reset
          </button>
        </div>

        {/* Stats */}
        <div className="flex gap-4 justify-center text-white/80">
          <div className="bg-white/10 backdrop-blur-sm rounded-xl px-4 py-3">
            <p className="text-2xl font-bold">{pomodoroCount}</p>
            <p className="text-xs text-white/60">Pomodoros today</p>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-xl px-4 py-3">
            <p className="text-2xl font-bold">{todayMinutes}m</p>
            <p className="text-xs text-white/60">Focus time</p>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-xl px-4 py-3">
            <p className="text-2xl font-bold">{sessions.filter((s) => s.mode === "work").length}</p>
            <p className="text-xs text-white/60">All time</p>
          </div>
        </div>
      </div>
    </main>
  );
}
