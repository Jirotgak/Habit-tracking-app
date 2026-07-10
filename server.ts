import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Resolve data directory and ensure file exists for durable server-side storage
const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "database.json");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Default initial state
const defaultDbState = {
  habits: [
    {
      id: "h1",
      name: "Morning Meditation",
      description: "Sit in a quiet space, close your eyes, and focus on your breath.",
      category: "mind",
      frequency: "daily",
      reminderTime: "07:30",
      reminderEnabled: true,
      createdAt: new Date().toISOString(),
      history: {},
      streak: 0,
      bestStreak: 0
    },
    {
      id: "h2",
      name: "Daily hydration tracker",
      description: "Drink at least 8 glasses of water (approx. 2 liters) throughout the day.",
      category: "health",
      frequency: "daily",
      reminderTime: "11:00",
      reminderEnabled: true,
      createdAt: new Date().toISOString(),
      history: {},
      streak: 0,
      bestStreak: 0
    },
    {
      id: "h3",
      name: "Technical reading",
      description: "Read 10 pages of a non-fiction book or tech documentation.",
      category: "work",
      frequency: "daily",
      reminderTime: "20:30",
      reminderEnabled: false,
      createdAt: new Date().toISOString(),
      history: {},
      streak: 0,
      bestStreak: 0
    }
  ],
  reminderSettings: {
    globalEnabled: true,
    dailyDigestTime: "09:00",
    dailyDigestEnabled: true,
    customSound: false,
    permissionGranted: false
  },
  reminderLogs: []
};

function readDb() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf-8");
      return JSON.parse(raw);
    }
  } catch (error) {
    console.error("Error reading database file, resetting to default:", error);
  }
  // Write default state if file doesn't exist or is corrupted
  writeDb(defaultDbState);
  return defaultDbState;
}

function writeDb(data: any) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (error) {
    console.error("Error writing database file:", error);
  }
}

// Calculate streaks for a single habit based on its history record
function updateStreaks(habit: any) {
  const history = habit.history || {};
  const dates = Object.keys(history)
    .filter((d) => history[d] === true)
    .sort();

  if (dates.length === 0) {
    habit.streak = 0;
    return;
  }

  // Get current local date in YYYY-MM-DD
  // To keep it simple and robust, use local date calculation based on standard date offset
  const todayStr = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toLocaleDateString("en-CA");

  let streak = 0;
  let currentCheck = new Date();
  let maxStreak = habit.bestStreak || 0;

  // Let's compute current continuous streak from today or yesterday backwards
  let checkStr = todayStr;
  let hasToday = history[todayStr] === true;
  let hasYesterday = history[yesterdayStr] === true;

  if (!hasToday && !hasYesterday) {
    streak = 0;
  } else {
    let tempDate = hasToday ? new Date() : yesterday;
    let tempStr = tempDate.toLocaleDateString("en-CA");
    
    while (history[tempStr] === true) {
      streak++;
      tempDate.setDate(tempDate.getDate() - 1);
      tempStr = tempDate.toLocaleDateString("en-CA");
    }
  }

  // Calculate maximum streak historically
  let currentMax = 0;
  let sortedDates = Object.keys(history)
    .filter((d) => history[d] === true)
    .sort();
  
  if (sortedDates.length > 0) {
    let consecutive = 0;
    let prevTime: number | null = null;
    
    for (const dStr of sortedDates) {
      const currTime = new Date(dStr).getTime();
      if (prevTime === null) {
        consecutive = 1;
      } else {
        const diffDays = Math.round((currTime - prevTime) / (1000 * 60 * 60 * 24));
        if (diffDays <= 1) {
          consecutive++;
        } else {
          consecutive = 1;
        }
      }
      if (consecutive > currentMax) {
        currentMax = consecutive;
      }
      prevTime = currTime;
    }
  }

  habit.streak = streak;
  habit.bestStreak = Math.max(maxStreak, currentMax, streak);
}

// Express middlewares
app.use(express.json());

// API: Get entire state (habits, reminders, logs)
app.get("/api/state", (req, res) => {
  const db = readDb();
  // Ensure streaks are accurate for current date
  db.habits.forEach((h: any) => updateStreaks(h));
  writeDb(db);
  res.json(db);
});

// API: Add or update habit
app.post("/api/habits", (req, res) => {
  const db = readDb();
  const habitData = req.body;

  if (!habitData.name) {
    return res.status(400).json({ error: "Habit name is required" });
  }

  let index = db.habits.findIndex((h: any) => h.id === habitData.id);
  
  if (index !== -1) {
    // Update existing habit
    db.habits[index] = {
      ...db.habits[index],
      ...habitData,
    };
    updateStreaks(db.habits[index]);
  } else {
    // Create new habit
    const newHabit = {
      id: "h_" + Math.random().toString(36).substr(2, 9),
      name: habitData.name,
      description: habitData.description || "",
      category: habitData.category || "custom",
      frequency: habitData.frequency || "daily",
      reminderTime: habitData.reminderTime || "08:00",
      reminderEnabled: habitData.reminderEnabled ?? true,
      createdAt: new Date().toISOString(),
      history: {},
      streak: 0,
      bestStreak: 0,
    };
    db.habits.push(newHabit);
  }

  writeDb(db);
  res.json({ success: true, habits: db.habits });
});

// API: Delete a habit
app.delete("/api/habits/:id", (req, res) => {
  const db = readDb();
  const habitId = req.params.id;
  db.habits = db.habits.filter((h: any) => h.id !== habitId);
  writeDb(db);
  res.json({ success: true, habits: db.habits });
});

// API: Toggle completion status for a custom date
app.post("/api/habits/:id/toggle", (req, res) => {
  const db = readDb();
  const habitId = req.params.id;
  const { date } = req.body; // format YYYY-MM-DD
  
  if (!date) {
    return res.status(400).json({ error: "Date parameter is required" });
  }

  const habit = db.habits.find((h: any) => h.id === habitId);
  if (!habit) {
    return res.status(404).json({ error: "Habit not found" });
  }

  if (!habit.history) {
    habit.history = {};
  }

  habit.history[date] = !habit.history[date];
  updateStreaks(habit);
  
  writeDb(db);
  res.json({ success: true, habit });
});

// API: Save reminder settings
app.post("/api/reminders/settings", (req, res) => {
  const db = readDb();
  db.reminderSettings = {
    ...db.reminderSettings,
    ...req.body
  };
  writeDb(db);
  res.json({ success: true, settings: db.reminderSettings });
});

// API: Save/log reminder triggers (for simulator history)
app.post("/api/reminders/log", (req, res) => {
  const db = readDb();
  const { habitId, habitName, message } = req.body;
  
  const newLog = {
    id: "l_" + Math.random().toString(36).substr(2, 9),
    habitId: habitId || "global",
    habitName: habitName || "General Reminder",
    time: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
    triggeredAt: new Date().toISOString(),
    message: message || "Time to complete your habit!"
  };
  
  db.reminderLogs = [newLog, ...(db.reminderLogs || [])].slice(0, 50); // limit to last 50 logs
  writeDb(db);
  res.json({ success: true, log: newLog, logs: db.reminderLogs });
});

// API: AI Coach with high thinking model "gemini-3.1-pro-preview"
let aiClient: GoogleGenAI | null = null;

function getAi(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is required. Configure this in Settings > Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

app.post("/api/ai/coach", async (req, res) => {
  const { messages } = req.body;
  
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Messages array is required" });
  }

  try {
    const ai = getAi();
    
    // Convert client message history format to @google/genai format
    const contents = messages.map((m: any) => ({
      role: m.role,
      parts: [{ text: m.content }]
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents,
      config: {
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.HIGH,
        },
        systemInstruction: `You are an expert behavior change scientist, habit coach, and motivational guide.
Your purpose is to help the user build highly sustainable, positive daily habits, break destructive patterns, set smart goals, and stay inspired.
You use evidence-based psychological tools like:
1. Habit Stacking (attaching a new habit to an existing one)
2. Temptation Bundling (pairing an activity you *should* do with one you *want* to do)
3. Environment Design (minimizing friction for good habits, maximizing friction for bad habits)
4. Two-Minute Rule (simplifying habits to take under two minutes to start)
5. Micro-rewards and Identity-based habit framing.

Since you are running with high-cognitive reasoning (ThinkingLevel.HIGH), deeply analyze their questions, obstacles, and excuses. 
Offer detailed, analytical, and tailored strategies. Break down complex habit routines into actionable tiny steps.
Address their psychological friction, procrastination, and lack of motivation directly with science-backed solutions.
Format your response using beautifully styled Markdown with bullet points, bold key concepts, and clear headers to make it easy to read inside a mobile screen. Keep paragraphs relatively concise but rich in wisdom.`
      }
    });

    res.json({
      role: "model",
      content: response.text || "I was unable to formulate a strategy. Let me think again.",
    });
  } catch (error: any) {
    console.error("Gemini AI API Error:", error);
    res.status(500).json({
      error: error.message || "An error occurred while calling the AI Coach. Make sure your Gemini API key is configured correctly."
    });
  }
});

// Vite middleware configuration for serving the client
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
