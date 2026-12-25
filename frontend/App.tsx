
import { useEffect, useState } from "react";
import {
  Layers, Target, Activity, CheckCircle2,
  Clock, Plus, Trash2
} from "lucide-react";
import "./App.css";

type Habit = {
  id: string;
  name: string;
  done: boolean;
};

const initialHabits: Habit[] = [
  { id: "1", name: "Learn AWS", done: false },
  { id: "2", name: "Linux practice", done: false },
  { id: "3", name: "Meditation", done: false },
  { id: "4", name: "Workout", done: false },
];

function App() {
  const [habits, setHabits] = useState<Habit[]>(() => {
    try {
      const saved = localStorage.getItem("lifeos-habits");
      return saved ? JSON.parse(saved) : initialHabits;
    } catch {
      return initialHabits;
    }
  });

  const [name, setName] = useState("");

  useEffect(() => {
    localStorage.setItem(
      "lifeos-habits",
      JSON.stringify(habits)
    );
  }, [habits]);

  const completed = habits.filter(h => h.done).length;

  const progress = habits.length
    ? Math.round(completed / habits.length * 100)
    : 0;

  function addHabit() {
    if (!name.trim()) return;

    setHabits(previous => [
      ...previous,
      {
        id: `${Date.now()}-${Math.random()}`,
        name: name.trim(),
        done: false
      }
    ]);

    setName("");
  }

  function toggleHabit(id: string) {
    setHabits(previous =>
      previous.map(h =>
        h.id === id ? { ...h, done: !h.done } : h
      )
    );
  }

  function deleteHabit(id: string) {
    setHabits(previous =>
      previous.filter(h => h.id !== id)
    );
  }

  const stats = [
    { label: "Daily progress", value: `${progress}%`, Icon: Activity },
    { label: "Total habits", value: habits.length, Icon: Target },
    { label: "Completed", value: completed, Icon: CheckCircle2 },
    { label: "Remaining", value: habits.length - completed, Icon: Clock }
  ];

  return (
    <main className="dashboard">
      <header className="header">
        <Layers size={30} />
        <h2>LifeOS</h2>
        <span className="version">v0.1</span>
      </header>

      <section className="welcome">
        <p className="date">
          {new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
          })}
        </p>
        <h1>Welcome to LifeOS</h1>
        <p>Your life. Your goals. Your progress.</p>
      </section>

      <section className="stats">
        {stats.map(({ label, value, Icon }) => (
          <article className="card" key={label}>
            <Icon size={24} />
            <p>{label}</p>
            <h2>{value}</h2>
          </article>
        ))}
      </section>

      <section className="habit-panel">
        <h2>Daily habits</h2>
        <p>{completed} of {habits.length} completed</p>

        <div className="progress-track">
          <div
            className="progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>

        {habits.map(habit => (
          <div className="habit-row" key={habit.id}>
            <label>
              <input
                type="checkbox"
                checked={habit.done}
                onChange={() => toggleHabit(habit.id)}
              />
              <span className={habit.done ? "done" : ""}>
                {habit.name}
              </span>
            </label>

            <button
              className="delete"
              aria-label={`Delete ${habit.name}`}
              onClick={() => deleteHabit(habit.id)}
            >
              <Trash2 size={18} />
            </button>
          </div>
        ))}

        <form
          className="add-form"
          onSubmit={event => {
            event.preventDefault();
            addHabit();
          }}
        >
          <input
            value={name}
            aria-label="New habit"
            placeholder="Add a new habit..."
            onChange={e => setName(e.target.value)}
            maxLength={100}
          />
          <button type="submit">
            <Plus size={18} /> Add
          </button>
        </form>
      </section>

      <footer>
        LifeOS · Personal Growth Platform
      </footer>
    </main>
  );
}

export default App;

