import React, { useState } from "react";
import { 
  Plus, Check, Award, Flame, Calendar, Bell, Edit2, Trash2, 
  Brain, Heart, Briefcase, Users, Target, Clock, AlertCircle, Sparkles
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Habit } from "../types";

interface DashboardProps {
  habits: Habit[];
  onToggleHabit: (habitId: string, dateStr: string) => Promise<void>;
  onSaveHabit: (habit: Partial<Habit>) => Promise<void>;
  onDeleteHabit: (habitId: string) => Promise<void>;
}

// Category mappings for visual design
export const categoryConfig = {
  health: {
    color: "bg-rose-500/10 border-rose-500/20 text-rose-400 hover:bg-rose-500/20",
    solidColor: "bg-rose-500",
    icon: Heart,
    label: "Health & Body"
  },
  mind: {
    color: "bg-purple-500/10 border-purple-500/20 text-purple-400 hover:bg-purple-500/20",
    solidColor: "bg-purple-500",
    icon: Brain,
    label: "Mind & Spirit"
  },
  work: {
    color: "bg-amber-500/10 border-amber-500/20 text-amber-400 hover:bg-amber-500/20",
    solidColor: "bg-amber-500",
    icon: Briefcase,
    label: "Focus & Career"
  },
  social: {
    color: "bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20",
    solidColor: "bg-emerald-500",
    icon: Users,
    label: "Relationships"
  },
  custom: {
    color: "bg-slate-500/10 border-slate-500/20 text-slate-400 hover:bg-slate-500/20",
    solidColor: "bg-slate-500",
    icon: Target,
    label: "Personal Growth"
  }
};

export default function Dashboard({ habits, onToggleHabit, onSaveHabit, onDeleteHabit }: DashboardProps) {
  const todayStr = new Date().toLocaleDateString("en-CA");
  const [selectedDateStr, setSelectedDateStr] = useState<string>(todayStr);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Partial<Habit> | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  // Form states
  const [formName, setFormName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formCategory, setFormCategory] = useState<'health' | 'mind' | 'work' | 'social' | 'custom'>("custom");
  const [formFrequency, setFormFrequency] = useState<'daily' | 'weekly'>("daily");
  const [formReminderTime, setFormReminderTime] = useState("08:00");
  const [formReminderEnabled, setFormReminderEnabled] = useState(true);

  // Week generator
  const getWeekDays = () => {
    const today = new Date();
    const currentDay = today.getDay(); // 0 Sunday, 1 Monday, etc.
    const distance = currentDay === 0 ? -6 : 1 - currentDay; // Distance to Monday
    const monday = new Date(today);
    monday.setDate(today.getDate() + distance);

    const days = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(monday);
      day.setDate(monday.getDate() + i);
      days.push(day);
    }
    return days;
  };

  const weekDays = getWeekDays();

  // Stats calculation for SELECTED date
  const selectedDateHabits = habits; // Show all active habits
  const completedCount = habits.filter(h => h.history?.[selectedDateStr]).length;
  const totalCount = habits.length;
  const completionPercentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  // Streak calculations
  const totalStreak = habits.reduce((sum, h) => sum + (h.streak || 0), 0);
  const maxStreak = habits.reduce((max, h) => Math.max(max, h.streak || 0), 0);

  const openAddModal = () => {
    setEditingHabit(null);
    setFormName("");
    setFormDescription("");
    setFormCategory("custom");
    setFormFrequency("daily");
    setFormReminderTime("08:00");
    setFormReminderEnabled(true);
    setIsModalOpen(true);
  };

  const openEditModal = (habit: Habit) => {
    setEditingHabit(habit);
    setFormName(habit.name);
    setFormDescription(habit.description);
    setFormCategory(habit.category);
    setFormFrequency(habit.frequency);
    setFormReminderTime(habit.reminderTime);
    setFormReminderEnabled(habit.reminderEnabled);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    await onSaveHabit({
      id: editingHabit?.id,
      name: formName.trim(),
      description: formDescription.trim(),
      category: formCategory,
      frequency: formFrequency,
      reminderTime: formReminderTime,
      reminderEnabled: formReminderEnabled
    });

    setIsModalOpen(false);
  };

  const handleToggle = async (habitId: string) => {
    setLoadingId(habitId);
    try {
      await onToggleHabit(habitId, selectedDateStr);
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-transparent">
      {/* Top Welcome / Header */}
      <div className="px-5 pt-4 pb-2 bg-white/5 backdrop-blur-md border-b border-white/10 shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-display font-semibold tracking-tight text-white flex items-center gap-2">
              Daily Journey <Sparkles size={16} className="text-cyan-400" />
            </h1>
            <p className="text-[11px] text-white/60 font-mono tracking-tight mt-0.5">
              Make 1% progress every single day
            </p>
          </div>
          <button 
            onClick={openAddModal}
            className="p-2 rounded-xl bg-gradient-to-tr from-cyan-400 to-purple-500 text-white font-bold hover:brightness-110 active:scale-95 transition-all shadow-lg flex items-center justify-center cursor-pointer border border-white/10"
          >
            <Plus size={18} strokeWidth={2.5} />
          </button>
        </div>

        {/* Quick Stats Banner */}
        <div className="grid grid-cols-3 gap-2.5 mt-4">
          <div className="bg-white/5 border border-white/10 backdrop-blur-lg rounded-2xl p-2.5 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] font-mono text-white/50 uppercase tracking-widest">Done Today</span>
            <div className="flex items-baseline gap-0.5 mt-0.5">
              <span className="text-lg font-display font-bold text-white">{completedCount}</span>
              <span className="text-xs text-white/40">/{totalCount}</span>
            </div>
            <div className="w-full h-1 bg-white/10 rounded-full mt-2 overflow-hidden">
              <div 
                className="h-full bg-cyan-400 transition-all duration-500 shadow-[0_0_8px_rgba(34,211,238,0.5)]" 
                style={{ width: `${completionPercentage}%` }}
              ></div>
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 backdrop-blur-lg rounded-2xl p-2.5 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] font-mono text-white/50 uppercase tracking-widest">Active Streak</span>
            <div className="flex items-center gap-1 mt-0.5 text-cyan-300">
              <Flame size={16} className="fill-cyan-300/10 text-cyan-400" />
              <span className="text-lg font-display font-bold">{totalStreak}d</span>
            </div>
            <span className="text-[9px] text-white/40 font-mono mt-1">Cumulate count</span>
          </div>

          <div className="bg-white/5 border border-white/10 backdrop-blur-lg rounded-2xl p-2.5 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] font-mono text-white/50 uppercase tracking-widest">Best Flame</span>
            <div className="flex items-center gap-1 mt-0.5 text-purple-400">
              <Award size={16} className="fill-purple-400/10 text-purple-400" />
              <span className="text-lg font-display font-bold">{maxStreak}d</span>
            </div>
            <span className="text-[9px] text-white/40 font-mono mt-1">Single habit peak</span>
          </div>
        </div>

        {/* Weekly Calendar Horizontal Strip */}
        <div className="flex justify-between items-center mt-4 bg-white/5 border border-white/10 p-1.5 rounded-2xl backdrop-blur-md">
          {weekDays.map((day) => {
            const dateStr = day.toLocaleDateString("en-CA");
            const isSelected = dateStr === selectedDateStr;
            const isToday = dateStr === todayStr;
            const dayNum = day.getDate();
            const weekdayInitial = day.toLocaleDateString("en-US", { weekday: "short" }).substring(0, 1);
            
            // Completion rate for this day
            const isAllCompleted = habits.length > 0 && habits.every(h => h.history?.[dateStr]);
            const isSomeCompleted = habits.length > 0 && habits.some(h => h.history?.[dateStr]);

            return (
              <button
                key={dateStr}
                onClick={() => setSelectedDateStr(dateStr)}
                className={`flex flex-col items-center justify-center py-1.5 w-10 rounded-xl transition-all relative cursor-pointer ${
                  isSelected 
                    ? "bg-cyan-400 text-slate-950 font-semibold shadow-lg shadow-cyan-400/25" 
                    : "text-white/60 hover:text-white"
                }`}
              >
                <span className={`text-[9px] uppercase tracking-wider ${isSelected ? "text-slate-950 font-bold" : "text-white/40"}`}>
                  {weekdayInitial}
                </span>
                <span className="text-sm font-display font-semibold mt-0.5">
                  {dayNum}
                </span>
                
                {/* Dot markers representing activity */}
                {!isSelected && isSomeCompleted && (
                  <span className={`absolute bottom-1 w-1 h-1 rounded-full ${isAllCompleted ? "bg-cyan-300" : "bg-white/40"}`}></span>
                )}
                {isToday && !isSelected && (
                  <span className="absolute top-1 right-1 w-1 h-1 rounded-full bg-purple-500"></span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Habits List */}
      <div className="flex-1 overflow-y-auto px-5 py-4 no-scrollbar bg-transparent">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[13px] font-display font-medium text-white/50 flex items-center gap-1.5 uppercase tracking-wider">
            <Calendar size={13} />
            Habits for {new Date(selectedDateStr + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", weekday: "short" })}
          </h2>
          {selectedDateStr === todayStr && (
            <span className="text-[10px] font-mono text-cyan-300 bg-cyan-500/20 border border-cyan-500/35 px-1.5 py-0.5 rounded-full font-semibold">
              Today
            </span>
          )}
        </div>

        {selectedDateHabits.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center px-4 bg-white/5 backdrop-blur-md rounded-3xl border border-dashed border-white/10">
            <AlertCircle className="text-white/30 mb-2.5" size={32} />
            <h3 className="text-sm font-semibold text-white/80">No habits added yet</h3>
            <p className="text-xs text-white/40 mt-1 max-w-[240px]">
              Click the "+" icon above to schedule your first habit check-in.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {selectedDateHabits.map((habit) => {
              const isCompleted = habit.history?.[selectedDateStr] === true;
              const config = categoryConfig[habit.category] || categoryConfig.custom;
              const CatIcon = config.icon;

              return (
                <div 
                  key={habit.id}
                  className={`border rounded-2xl p-3.5 flex items-center justify-between transition-all duration-300 relative overflow-hidden group backdrop-blur-md ${
                    isCompleted 
                      ? "bg-white/20 border-white/30 shadow-lg ring-1 ring-white/20 opacity-90" 
                      : "bg-white/10 border-white/20 hover:bg-white/15 shadow-md"
                  }`}
                >
                  {/* Left content */}
                  <div className="flex items-start gap-3.5 flex-1 pr-3">
                    <div className={`p-2.5 rounded-xl border shrink-0 mt-0.5 ${config.color} backdrop-blur-sm`}>
                      <CatIcon size={16} />
                    </div>

                    <div className="overflow-hidden">
                      <h3 className={`font-semibold text-sm tracking-tight truncate ${
                        isCompleted ? "line-through text-white/40" : "text-white"
                      }`}>
                        {habit.name}
                      </h3>
                      {habit.description && (
                        <p className={`text-[11px] mt-0.5 line-clamp-1 ${
                          isCompleted ? "text-white/30" : "text-white/60"
                        }`}>
                          {habit.description}
                        </p>
                      )}
                      
                      <div className="flex items-center gap-2 mt-2">
                        {/* Habit stats */}
                        {habit.streak > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-mono font-semibold text-cyan-300 bg-cyan-500/20 border border-cyan-500/30 px-1.5 py-0.5 rounded-md">
                            <Flame size={10} className="fill-cyan-400/10 text-cyan-400" />
                            {habit.streak}d streak
                          </span>
                        )}
                        {habit.reminderEnabled && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-mono text-white/60 bg-white/5 border border-white/10 px-1.5 py-0.5 rounded-md">
                            <Clock size={10} />
                            {habit.reminderTime}
                          </span>
                        )}
                        <span className="text-[10px] text-white/40 font-mono capitalize">
                          {habit.category}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions right */}
                  <div className="flex items-center gap-2.5 shrink-0">
                    {/* Tiny Edit/Delete on Hover / Press */}
                    <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-opacity">
                      <button 
                        onClick={() => openEditModal(habit)}
                        className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 cursor-pointer"
                        title="Edit Habit"
                      >
                        <Edit2 size={12} />
                      </button>
                      <button 
                        onClick={() => onDeleteHabit(habit.id)}
                        className="p-1.5 rounded-lg text-white/50 hover:text-rose-400 hover:bg-white/10 cursor-pointer"
                        title="Delete Habit"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>

                    {/* Animated Checkbox Container */}
                    <button
                      onClick={() => handleToggle(habit.id)}
                      disabled={loadingId === habit.id}
                      className={`w-11 h-11 rounded-full border-2 flex items-center justify-center cursor-pointer transition-all ${
                        isCompleted 
                          ? `bg-cyan-400 border-transparent text-slate-950 scale-95 shadow-lg shadow-cyan-400/25` 
                          : "border-white/20 bg-white/5 text-transparent hover:border-white/40"
                      }`}
                    >
                      {loadingId === habit.id ? (
                        <div className="w-4 h-4 border-2 border-white/40 border-t-transparent rounded-full animate-spin"></div>
                      ) : isCompleted ? (
                        <motion.div
                          initial={{ scale: 0, rotate: -45 }}
                          animate={{ scale: 1, rotate: 0 }}
                          transition={{ type: "spring", stiffness: 300, damping: 20 }}
                        >
                          <Check size={18} strokeWidth={3} className="text-slate-950" />
                        </motion.div>
                      ) : (
                        <div className="w-2.5 h-2.5 rounded-full bg-white/10 group-hover:bg-white/30 transition-colors"></div>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Habit Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md flex flex-col justify-end z-50">
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="bg-slate-900/90 border-t border-white/20 rounded-t-[32px] p-6 max-h-[85%] overflow-y-auto no-scrollbar shadow-2xl backdrop-blur-2xl"
            >
              <div className="flex justify-between items-center mb-5 border-b border-white/10 pb-3">
                <h3 className="text-base font-display font-semibold text-white">
                  {editingHabit ? "Edit Habit" : "Create Daily Habit"}
                </h3>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="text-white/60 hover:text-white text-xs font-mono bg-white/10 px-2.5 py-1 rounded-lg cursor-pointer border border-white/5"
                >
                  Cancel
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Habit Name */}
                <div>
                  <label className="block text-[11px] font-mono text-white/50 uppercase tracking-widest mb-1.5">
                    Habit Name *
                  </label>
                  <input 
                    type="text" 
                    required
                    placeholder="E.g., Read technical articles, stretch, stay hydrated..."
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-cyan-400/50"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-[11px] font-mono text-white/50 uppercase tracking-widest mb-1.5">
                    How will you achieve this?
                  </label>
                  <textarea 
                    placeholder="E.g., Right after brewing morning espresso, sit at desk..."
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    rows={2}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-cyan-400/50"
                  />
                </div>

                {/* Category selectors */}
                <div>
                  <label className="block text-[11px] font-mono text-white/50 uppercase tracking-widest mb-1.5">
                    Habit Category
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {(Object.keys(categoryConfig) as Array<keyof typeof categoryConfig>).map((cat) => {
                      const isSelected = formCategory === cat;
                      const conf = categoryConfig[cat];
                      const Icon = conf.icon;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setFormCategory(cat)}
                          className={`flex flex-col items-center justify-center p-2 rounded-xl border text-center transition-all cursor-pointer ${
                            isSelected 
                              ? `bg-cyan-400 border-transparent text-slate-950 font-semibold scale-105 shadow-md`
                              : "bg-white/5 border-white/10 text-white/60 hover:border-white/20"
                          }`}
                        >
                          <Icon size={16} />
                          <span className="text-[8px] mt-1 font-sans truncate w-full uppercase tracking-tight">{cat}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Frequency & Reminders */}
                <div className="grid grid-cols-2 gap-3.5 pt-1">
                  <div>
                    <label className="block text-[11px] font-mono text-white/50 uppercase tracking-widest mb-1.5">
                      Frequency
                    </label>
                    <div className="flex bg-white/5 p-1 rounded-xl border border-white/10">
                      <button
                        type="button"
                        onClick={() => setFormFrequency("daily")}
                        className={`flex-1 text-center py-1.5 text-xs rounded-lg transition-colors cursor-pointer ${
                          formFrequency === "daily" ? "bg-white/10 text-white font-medium" : "text-white/40"
                        }`}
                      >
                        Daily
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormFrequency("weekly")}
                        className={`flex-1 text-center py-1.5 text-xs rounded-lg transition-colors cursor-pointer ${
                          formFrequency === "weekly" ? "bg-white/10 text-white font-medium" : "text-white/40"
                        }`}
                      >
                        Weekly
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono text-white/50 uppercase tracking-widest mb-1.5">
                      Reminder Time
                    </label>
                    <div className="relative">
                      <input 
                        type="time" 
                        value={formReminderTime}
                        onChange={(e) => setFormReminderTime(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-1.5 text-sm text-white focus:outline-none focus:border-cyan-400/50 [color-scheme:dark]"
                      />
                    </div>
                  </div>
                </div>

                {/* Reminder toggle */}
                <div className="flex items-center justify-between bg-white/5 p-3 rounded-xl border border-white/10">
                  <div className="flex items-center gap-2.5">
                    <Bell size={16} className={formReminderEnabled ? "text-cyan-400" : "text-white/45"} />
                    <div>
                      <span className="block text-xs font-semibold text-white">Daily Reminder Alerts</span>
                      <span className="block text-[10px] text-white/40">Trigger simulated or system alerts</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormReminderEnabled(!formReminderEnabled)}
                    className={`w-10 h-5.5 rounded-full p-0.5 transition-colors cursor-pointer ${
                      formReminderEnabled ? "bg-cyan-400" : "bg-white/10"
                    }`}
                  >
                    <div className={`bg-slate-950 w-4.5 h-4.5 rounded-full shadow-md transform transition-transform ${
                      formReminderEnabled ? "translate-x-4.5" : "translate-x-0"
                    }`}></div>
                  </button>
                </div>

                <div className="pt-2 flex gap-3">
                  {editingHabit && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (confirm("Are you sure you want to delete this habit?")) {
                          await onDeleteHabit(editingHabit.id!);
                          setIsModalOpen(false);
                        }
                      }}
                      className="px-4 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-semibold border border-rose-500/20 transition-all cursor-pointer"
                    >
                      Delete
                    </button>
                  )}
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-tr from-cyan-400 to-purple-500 text-white hover:brightness-110 font-bold text-sm shadow-lg shadow-cyan-500/10 active:scale-[0.98] transition-all cursor-pointer border border-white/10"
                  >
                    {editingHabit ? "Save Changes" : "Activate Habit"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
