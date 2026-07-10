import React, { useState, useEffect } from "react";
import { 
  CheckSquare, Brain, BarChart2, Bell, Sparkles, Smartphone,
  Wifi, Battery, ShieldAlert, CheckCircle2, ChevronRight, RefreshCw
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import MobileFrame from "./components/MobileFrame";
import Dashboard from "./components/Dashboard";
import AICoach from "./components/AICoach";
import ProgressHub from "./components/ProgressHub";
import RemindersTab from "./components/RemindersTab";
import { Habit, ReminderLog, ReminderSettings } from "./types";

export default function App() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [reminderLogs, setReminderLogs] = useState<ReminderLog[]>([]);
  const [reminderSettings, setReminderSettings] = useState<ReminderSettings>({
    globalEnabled: true,
    dailyDigestTime: "09:00",
    dailyDigestEnabled: true,
    customSound: true,
    permissionGranted: false
  });

  const [currentTab, setCurrentTab] = useState<"dashboard" | "coach" | "progress" | "alarms">("dashboard");
  const [isSyncing, setIsSyncing] = useState(false);
  const [activeNotification, setActiveNotification] = useState<{
    id: string;
    title: string;
    body: string;
    time: string;
  } | null>(null);

  // Synthesize soft, elegant bell sound with Web Audio API (zero external asset dependencies)
  const playChime = () => {
    if (!reminderSettings.customSound) return;
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const now = ctx.currentTime;
      
      const playNote = (freq: number, start: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);
        
        gainNode.gain.setValueAtTime(0, start);
        gainNode.gain.linearRampToValueAtTime(0.12, start + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.001, start + duration - 0.05);
        
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        
        osc.start(start);
        osc.stop(start + duration);
      };

      // Play soft arpeggiated bells: A5 -> C#6 -> E6
      playNote(880, now, 0.5);
      playNote(1109, now + 0.08, 0.6);
      playNote(1318, now + 0.16, 0.75);
    } catch (err) {
      console.warn("Audio Context blocked or not allowed by user interaction policy:", err);
    }
  };

  // Sync state with custom full-stack backend
  const syncState = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch("/api/state");
      if (res.ok) {
        const data = await res.json();
        setHabits(data.habits || []);
        setReminderLogs(data.reminderLogs || []);
        if (data.reminderSettings) {
          setReminderSettings(data.reminderSettings);
        }
      }
    } catch (error) {
      console.error("Failed to sync client state with server:", error);
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    syncState();
  }, []);

  // API Call: Toggle completion status
  const handleToggleHabit = async (habitId: string, dateStr: string) => {
    // Optimistic UI state update
    const updatedHabits = habits.map(h => {
      if (h.id === habitId) {
        const currentHistory = h.history || {};
        const isCurrentlyCompleted = currentHistory[dateStr] === true;
        const newHistory = { ...currentHistory, [dateStr]: !isCurrentlyCompleted };
        
        // Simple client-side estimate of streaks
        let currentStreak = h.streak || 0;
        if (!isCurrentlyCompleted) {
          currentStreak += 1;
        } else {
          currentStreak = Math.max(0, currentStreak - 1);
        }

        return { 
          ...h, 
          history: newHistory,
          streak: currentStreak,
          bestStreak: Math.max(h.bestStreak || 0, currentStreak)
        };
      }
      return h;
    });
    setHabits(updatedHabits);

    try {
      const res = await fetch(`/api/habits/${habitId}/toggle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: dateStr })
      });
      if (!res.ok) throw new Error("Server error toggling completion status");
      
      // Sync in background to make sure exact streak logic is computed on server
      const data = await res.json();
      setHabits(prev => prev.map(h => h.id === habitId ? data.habit : h));
    } catch (err) {
      console.error(err);
      // Revert if error
      syncState();
    }
  };

  // API Call: Save/Update habit
  const handleSaveHabit = async (habitData: Partial<Habit>) => {
    try {
      const res = await fetch("/api/habits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(habitData)
      });
      if (res.ok) {
        const data = await res.json();
        setHabits(data.habits);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // API Call: Delete habit
  const handleDeleteHabit = async (habitId: string) => {
    try {
      const res = await fetch(`/api/habits/${habitId}`, {
        method: "DELETE"
      });
      if (res.ok) {
        const data = await res.json();
        setHabits(data.habits);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // API Call: Save reminder preferences
  const handleUpdateSettings = async (settings: Partial<ReminderSettings>) => {
    const updated = { ...reminderSettings, ...settings };
    setReminderSettings(updated);

    try {
      const res = await fetch("/api/reminders/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings)
      });
      if (res.ok) {
        const data = await res.json();
        setReminderSettings(data.settings);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Trigger high-fidelity notification sequence
  const handleTriggerNotification = async (habitName: string, habitId: string) => {
    if (!reminderSettings.globalEnabled) return;

    const message = `Time for your scheduled check-in: "${habitName}". Consistency compounds daily!`;

    // 1. Synthesize audio cue
    playChime();

    // 2. Fire actual HTML5 browser notification if permission is active
    if (reminderSettings.permissionGranted && "Notification" in window) {
      try {
        new Notification("Habit Reminder Alert", {
          body: message,
          icon: "/favicon.ico"
        });
      } catch (e) {
        console.warn("Could not fire system push notification:", e);
      }
    }

    // 3. Register log entry to backend database
    try {
      const res = await fetch("/api/reminders/log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ habitId, habitName, message })
      });
      if (res.ok) {
        const data = await res.json();
        setReminderLogs(data.logs || []);
      }
    } catch (err) {
      console.error("Could not register notification log:", err);
    }

    // 4. Trigger in-app floating banner slide animation
    setActiveNotification({
      id: "n_" + Math.random().toString(36).substr(2, 9),
      title: "Habit Tracker Alarm",
      body: message,
      time: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })
    });
  };

  // Automatically clear active notifications after 4.5 seconds
  useEffect(() => {
    if (activeNotification) {
      const timer = setTimeout(() => {
        setActiveNotification(null);
      }, 4500);
      return () => clearTimeout(timer);
    }
  }, [activeNotification]);

  return (
    <MobileFrame>
      {/* Floating Simulated Push Notification (slides down from top of device frame) */}
      <AnimatePresence>
        {activeNotification && (
          <motion.div
            initial={{ y: -100, opacity: 0, scale: 0.95 }}
            animate={{ y: 12, opacity: 1, scale: 1 }}
            exit={{ y: -100, opacity: 0, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
            className="absolute top-0 inset-x-4 bg-slate-900/95 border border-slate-800/80 p-3.5 rounded-2xl shadow-2xl backdrop-blur-md z-[60] flex items-start gap-3 cursor-pointer"
            onClick={() => setActiveNotification(null)}
          >
            <div className="p-2 bg-amber-500 text-slate-950 rounded-xl shadow-md shrink-0">
              <Bell size={16} strokeWidth={2.5} className="animate-bounce" />
            </div>
            <div className="flex-1 overflow-hidden pr-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-display font-semibold tracking-tight text-white">
                  {activeNotification.title}
                </span>
                <span className="text-[9px] font-mono text-slate-500">{activeNotification.time}</span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                {activeNotification.body}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Tab Rendering Switcher */}
      <div className="flex-1 flex flex-col overflow-hidden w-full h-full pb-16">
        {currentTab === "dashboard" && (
          <Dashboard 
            habits={habits}
            onToggleHabit={handleToggleHabit}
            onSaveHabit={handleSaveHabit}
            onDeleteHabit={handleDeleteHabit}
          />
        )}
        {currentTab === "coach" && (
          <AICoach />
        )}
        {currentTab === "progress" && (
          <ProgressHub habits={habits} />
        )}
        {currentTab === "alarms" && (
          <RemindersTab 
            habits={habits}
            reminderLogs={reminderLogs}
            reminderSettings={reminderSettings}
            onUpdateSettings={handleUpdateSettings}
            onTriggerNotification={handleTriggerNotification}
          />
        )}
      </div>

      {/* Persistent OS Mobile Bottom Navigation Bar */}
      <div className="absolute bottom-0 inset-x-0 h-[68px] bg-slate-900/95 border-t border-slate-800/80 px-6 pb-2 pt-1.5 flex items-center justify-between text-slate-400 z-40 select-none">
        
        {/* Tab Button 1: Habits */}
        <button
          onClick={() => setCurrentTab("dashboard")}
          className={`flex flex-col items-center justify-center flex-1 py-1 cursor-pointer transition-all ${
            currentTab === "dashboard" ? "text-amber-400 scale-105" : "hover:text-slate-200"
          }`}
        >
          <CheckSquare size={18} className={currentTab === "dashboard" ? "stroke-[2.5]" : "stroke-[2]"} />
          <span className="text-[9px] font-display font-medium mt-1">My Habits</span>
        </button>

        {/* Tab Button 2: Coach */}
        <button
          onClick={() => setCurrentTab("coach")}
          className={`flex flex-col items-center justify-center flex-1 py-1 cursor-pointer transition-all ${
            currentTab === "coach" ? "text-amber-400 scale-105" : "hover:text-slate-200"
          }`}
        >
          <Brain size={18} className={currentTab === "coach" ? "stroke-[2.5]" : "stroke-[2]"} />
          <span className="text-[9px] font-display font-medium mt-1">AI Coach</span>
        </button>

        {/* Tab Button 3: Progress */}
        <button
          onClick={() => setCurrentTab("progress")}
          className={`flex flex-col items-center justify-center flex-1 py-1 cursor-pointer transition-all ${
            currentTab === "progress" ? "text-amber-400 scale-105" : "hover:text-slate-200"
          }`}
        >
          <BarChart2 size={18} className={currentTab === "progress" ? "stroke-[2.5]" : "stroke-[2]"} />
          <span className="text-[9px] font-display font-medium mt-1">Progress</span>
        </button>

        {/* Tab Button 4: Alarms */}
        <button
          onClick={() => setCurrentTab("alarms")}
          className={`flex flex-col items-center justify-center flex-1 py-1 cursor-pointer transition-all ${
            currentTab === "alarms" ? "text-amber-400 scale-105" : "hover:text-slate-200"
          }`}
        >
          <div className="relative">
            <Bell size={18} className={currentTab === "alarms" ? "stroke-[2.5]" : "stroke-[2]"} />
            {reminderSettings.globalEnabled && habits.some(h => h.reminderEnabled) && (
              <span className="absolute top-0 right-0 w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping"></span>
            )}
          </div>
          <span className="text-[9px] font-display font-medium mt-1">Alarms</span>
        </button>

      </div>
    </MobileFrame>
  );
}
