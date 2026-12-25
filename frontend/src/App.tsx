import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import {
  Layers, LayoutDashboard, ListChecks,
  Target, GraduationCap, Dumbbell,
  Wallet, BookOpen, LogOut, Sun,
  Moon, Trash2, Plus, RefreshCw
} from "lucide-react";

import {
  login, register, clearToken,
  getDashboard, getRecords,
  addRecord, updateRecord, deleteRecord
} from "./api";

import type { User, Dashboard } from "./api";

import "./App.css";

type Page =
  | "dashboard"
  | "habits"
  | "goals"
  | "learning"
  | "fitness"
  | "transactions"
  | "journal";

type RecordItem = {
  id: number;
  [key: string]: string | number | boolean | null;
};

type Field = {
  key: string;
  label: string;
  type?: string;
  options?: string[];
  required?: boolean;
  max?: number;
};

const navigation = [
  { id: "dashboard", label: "Overview", Icon: LayoutDashboard },
  { id: "habits", label: "Habits", Icon: ListChecks },
  { id: "goals", label: "Goals", Icon: Target },
  { id: "learning", label: "Career", Icon: GraduationCap },
  { id: "fitness", label: "Fitness", Icon: Dumbbell },
  { id: "transactions", label: "Finance", Icon: Wallet },
  { id: "journal", label: "Journal", Icon: BookOpen }
] as const;

const fields: Record<string, Field[]> = {
  habits: [
    { key: "name", label: "Habit name" }
  ],
  goals: [
    { key: "title", label: "Goal title" },
    { key: "description", label: "Description", required: false },
    {
      key: "category", label: "Category",
      options: ["Personal", "Career", "Health", "Finance", "Spiritual"]
    },
    { key: "target_date", label: "Target date", type: "date", required: false }
  ],
  learning: [
    { key: "topic", label: "Learning topic" },
    { key: "duration_minutes", label: "Duration (minutes)", type: "number", max: 1440 },
    { key: "notes", label: "Notes", required: false },
    { key: "log_date", label: "Date", type: "date" }
  ],
  fitness: [
    { key: "activity", label: "Activity" },
    { key: "duration_minutes", label: "Duration (minutes)", type: "number", max: 1440 },
    { key: "notes", label: "Notes", required: false },
    { key: "log_date", label: "Date", type: "date" }
  ],
  transactions: [
    { key: "title", label: "Transaction name" },
    { key: "amount", label: "Amount (INR)", type: "number" },
    {
      key: "transaction_type", label: "Type",
      options: ["income", "expense"]
    },
    {
      key: "category", label: "Category",
      options: ["Salary", "Food", "Travel", "Shopping", "Bills", "Investment", "Other"]
    },
    { key: "transaction_date", label: "Date", type: "date" }
  ],
  journal: [
    { key: "title", label: "Entry title" },
    { key: "content", label: "Your thoughts", type: "textarea" },
    {
      key: "mood", label: "Mood",
      options: ["Happy", "Motivated", "Neutral", "Sad", "Stressed"]
    },
    { key: "entry_date", label: "Date", type: "date" }
  ]
};

function today() {
  const d = new Date();

  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0")
  ].join("-");
}

function money(value: string | number) {
  return Number(value).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR"
  });
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [page, setPage] = useState<Page>("dashboard");
  const [theme, setTheme] = useState("dark");

  const [signup, setSignup] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [summary, setSummary] = useState<Dashboard | null>(null);
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [form, setForm] = useState<Record<string, string>>({});

  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    function expired() {
      setUser(null);
      setSummary(null);
      setRecords([]);
      setError("Session expired. Please log in again.");
    }

    window.addEventListener(
      "lifeos-session-expired", expired
    );

    return () => window.removeEventListener(
      "lifeos-session-expired", expired
    );
  }, []);

  useEffect(() => {
    if (!user) return;

    let cancelled = false;

    setLoading(true);
    setError("");
    setRecords([]);
    setSummary(null);
    setForm({});

    async function load() {
      try {
        if (page === "dashboard") {
          const data = await getDashboard();

          if (!cancelled) setSummary(data);
        } else {
          const data = await getRecords<RecordItem>(page);

          if (!cancelled) setRecords(data);
        }
      } catch (e) {
        if (!cancelled) setError(String(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [user, page]);

  async function authenticate(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");

    try {
      if (signup) {
        await register(name.trim(), email.trim(), password);
      }

      const profile = await login(email.trim(), password);

      setUser(profile);
      setPage("dashboard");
      setPassword("");
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    clearToken();
    setUser(null);
    setRecords([]);
    setSummary(null);
    setPassword("");
    setForm({});
    setError("");
  }

  async function refresh() {
    if (page === "dashboard") {
      setSummary(await getDashboard());
    } else {
      setRecords(await getRecords<RecordItem>(page));
    }
  }

  async function run(action: () => Promise<void>) {
    if (busy || loading) return;

    setBusy(true);
    setError("");

    try {
      await action();
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }

  async function submitRecord(e: FormEvent) {
    e.preventDefault();

    await run(async () => {
      const data: Record<string, string | number | null> = {};

      for (const field of fields[page] || []) {
        const value = form[field.key] ??
          (field.type === "date" && field.required !== false
            ? today()
            : field.options?.[0] ?? "");

        if (field.type === "number") {
          data[field.key] = Number(value);
        } else if (field.type === "date") {
          data[field.key] = value || null;
        } else {
          data[field.key] = value.trim();
        }
      }

      await addRecord(page, data);
      setForm({});
      await refresh();
    });
  }

  function remove(id: number) {
    if (!window.confirm("Delete this record?")) return;

    void run(async () => {
      await deleteRecord(page, id);
      await refresh();
    });
  }

  function toggleHabit(record: RecordItem) {
    void run(async () => {
      await updateRecord("habits", record.id, {
        done: !record.done
      });

      await refresh();
    });
  }

  function updateGoal(record: RecordItem, progress: number) {
    void run(async () => {
      await updateRecord("goals", record.id, {
        progress
      });

      await refresh();
    });
  }

  const progress = summary?.total_habits
    ? Math.round(
        summary.completed_habits /
        summary.total_habits * 100
      )
    : 0;

  const stats = summary ? [
    {
      label: "Habits completed",
      value: `${summary.completed_habits}/${summary.total_habits}`,
      Icon: ListChecks
    },
    {
      label: "Goals completed",
      value: `${summary.completed_goals}/${summary.total_goals}`,
      Icon: Target
    },
    {
      label: "Learning hours",
      value: (summary.learning_minutes / 60).toFixed(1),
      Icon: GraduationCap
    },
    {
      label: "Fitness hours",
      value: (summary.fitness_minutes / 60).toFixed(1),
      Icon: Dumbbell
    },
    {
      label: "Net balance",
      value: money(summary.balance),
      Icon: Wallet
    },
    {
      label: "Journal entries",
      value: summary.journal_entries,
      Icon: BookOpen
    }
  ] : [];

  if (!user) {
    return (
      <div className={`lifeos ${theme} auth-screen`}>
        <form className="auth-card" onSubmit={authenticate}>
          <div className="brand">
            <Layers size={34} />
            <h1>LifeOS</h1>
          </div>

          <p>Your personal growth platform</p>

          <h2>{signup ? "Create account" : "Welcome back"}</h2>

          {error && <div className="error">{error}</div>}

          {signup && (
            <input
              placeholder="Your name"
              aria-label="Your name"
              value={name}
              onChange={e => setName(e.target.value)}
              maxLength={100}
              required
            />
          )}

          <input
            type="email"
            placeholder="Email address"
            aria-label="Email address"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Password"
            aria-label="Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            minLength={signup ? 12 : 1}
            maxLength={128}
            required
          />

          <button className="primary" disabled={busy}>
            {busy ? "Please wait..." : signup ? "Register" : "Login"}
          </button>

          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={() => {
              setSignup(!signup);
              setError("");
            }}
          >
            {signup ? "Already registered? Login" : "Create an account"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className={`lifeos ${theme}`}>
      <aside className="sidebar">
        <div className="brand">
          <Layers size={28} />
          <h2>LifeOS</h2>
        </div>

        <p className="version">PERSONAL WORKSPACE</p>

        <nav>
          {navigation.map(({ id, label, Icon }) => (
            <button
              key={id}
              disabled={busy}
              className={page === id ? "nav active" : "nav"}
              onClick={() => setPage(id)}
            >
              <Icon size={20} />
              {label}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <button className="nav" onClick={() =>
            setTheme(theme === "dark" ? "light" : "dark")
          }>
            {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
            Change theme
          </button>

          <button className="nav" disabled={busy} onClick={logout}>
            <LogOut size={20} /> Logout
          </button>
        </div>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <div>
            <span className="muted">{today()}</span>
            <h2>{navigation.find(n => n.id === page)?.label}</h2>
          </div>

          <div className="avatar">
            {user.name.charAt(0).toUpperCase()}
          </div>
        </header>

        {error && <div className="error">{error}</div>}

        {loading && <p>Loading your workspace...</p>}

        {!loading && page === "dashboard" && summary && (
          <>
            <section className="hero">
              <h1>Welcome back, {user.name}</h1>
              <p>Build a better version of yourself every day.</p>
            </section>

            <section className="stats-grid">
              {stats.map(({ label, value, Icon }) => (
                <article className="stat-card" key={label}>
                  <Icon size={25} />
                  <p>{label}</p>
                  <h2>{value}</h2>
                </article>
              ))}
            </section>

            <section className="panel">
              <h2>Habit completion</h2>
              <h1>{progress}%</h1>

              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </section>

            <section className="panel">
              <h2>Financial overview</h2>
              <div className="finance-grid">
                <div>
                  <p>Income</p>
                  <h2 className="positive">{money(summary.income)}</h2>
                </div>
                <div>
                  <p>Expenses</p>
                  <h2 className="negative">{money(summary.expenses)}</h2>
                </div>
              </div>
            </section>
          </>
        )}

        {!loading && page !== "dashboard" && (
          <>
            <section className="panel">
              <h2>Add new record</h2>

              <form className="module-form" onSubmit={submitRecord}>
                {(fields[page] || []).map(field => {
                  const value = form[field.key] ??
                    (field.type === "date" && field.required !== false
                      ? today()
                      : field.options?.[0] ?? "");

                  const change = (v: string) =>
                    setForm(old => ({ ...old, [field.key]: v }));

                  return (
                    <label key={field.key}>
                      {field.label}

                      {field.options ? (
                        <select
                          value={value}
                          onChange={e => change(e.target.value)}
                        >
                          {field.options.map(option => (
                            <option key={option}>{option}</option>
                          ))}
                        </select>
                      ) : field.type === "textarea" ? (
                        <textarea
                          value={value}
                          onChange={e => change(e.target.value)}
                          required={field.required !== false}
                          maxLength={20000}
                        />
                      ) : (
                        <input
                          type={field.type || "text"}
                          value={value}
                          onChange={e => change(e.target.value)}
                          required={field.required !== false}
                          min={field.type === "number"
                            ? field.key === "amount" ? 0.01 : 1
                            : undefined}
                          max={field.max}
                          step={field.key === "amount" ? "0.01" : "1"}
                        />
                      )}
                    </label>
                  );
                })}

                <button className="primary" disabled={busy}>
                  <Plus size={18} /> Add record
                </button>
              </form>
            </section>

            <section className="panel">
              <div className="section-heading">
                <h2>Your records ({records.length})</h2>
                <button
                  className="secondary"
                  disabled={busy}
                  onClick={() => void run(refresh)}
                >
                  <RefreshCw size={16} />
                </button>
              </div>

              {records.length === 0 && <p>No records yet.</p>}

              {records.map(record => (
                <article className="record" key={record.id}>
                  <div className="record-content">
                    <h3>
                      {String(
                        record.name ??
                        record.title ??
                        record.topic ??
                        record.activity ??
                        "Record"
                      )}
                    </h3>

                    {page === "habits" && (
                      <label className="habit-check">
                        <input
                          type="checkbox"
                          checked={Boolean(record.done)}
                          disabled={busy}
                          onChange={() => toggleHabit(record)}
                        />
                        Completed
                      </label>
                    )}

                    {page === "goals" && (
                      <>
                        <p>{String(record.description || "")}</p>
                        <p>{String(record.category)} · {record.progress}%</p>
                        <p>Target: {String(record.target_date || "Not set")}</p>

                        <div className="progress-track">
                          <div
                            className="progress-fill"
                            style={{ width: `${record.progress}%` }}
                          />
                        </div>

                        <div className="record-actions">
                          <button
                            disabled={busy}
                            onClick={() => updateGoal(
                              record,
                              Math.min(100, Number(record.progress) + 10)
                            )}
                          >
                            +10%
                          </button>

                          <button
                            disabled={busy}
                            onClick={() => updateGoal(record, 100)}
                          >
                            Complete
                          </button>
                        </div>
                      </>
                    )}

                    {(page === "learning" || page === "fitness") && (
                      <>
                        <p>{record.duration_minutes} minutes · {record.log_date}</p>
                        <p>{String(record.notes || "")}</p>
                      </>
                    )}

                    {page === "transactions" && (
                      <>
                        <h3 className={
                          record.transaction_type === "income"
                            ? "positive" : "negative"
                        }>
                          {money(String(record.amount))}
                        </h3>
                        <p>{record.transaction_type} · {record.category}</p>
                        <p>{record.transaction_date}</p>
                      </>
                    )}

                    {page === "journal" && (
                      <>
                        <p>{record.mood} · {record.entry_date}</p>
                        <p className="journal-content">
                          {record.content}
                        </p>
                      </>
                    )}
                  </div>

                  <button
                    className="delete-button"
                    aria-label="Delete record"
                    disabled={busy}
                    onClick={() => remove(record.id)}
                  >
                    <Trash2 size={19} />
                  </button>
                </article>
              ))}
            </section>
          </>
        )}

        <footer>LifeOS · Personal Growth Platform · v1.0 MVP</footer>
      </main>
    </div>
  );
}

export default App;
