import React, { useState, useEffect } from "react";
import { 
  Bell, BellOff, Volume2, VolumeX, ShieldCheck, Play, 
  Trash2, History, AlertTriangle, Clock, Sparkles, CheckCircle2
} from "lucide-react";
import { Habit, ReminderLog, ReminderSettings } from "../types";

interface RemindersTabProps {
  habits: Habit[];
  reminderLogs: ReminderLog[];
  reminderSettings: ReminderSettings;
  onUpdateSettings: (settings: Partial<ReminderSettings>) => Promise<void>;
  onTriggerNotification: (habitName: string, habitId: string) => void;
}

export default function RemindersTab({ 
  habits, 
  reminderLogs, 
  reminderSettings, 
  onUpdateSettings,
  onTriggerNotification 
}: RemindersTabProps) {
  const [permissionState, setPermissionState] = useState<string>("default");
  const [testSuccess, setTestSuccess] = useState(false);

  useEffect(() => {
    if ("Notification" in window) {
      setPermissionState(Notification.permission);
    } else {
      setPermissionState("unsupported");
    }
  }, []);

  const requestPermission = async () => {
    if (!("Notification" in window)) return;
    try {
      const result = await Notification.requestPermission();
      setPermissionState(result);
      onUpdateSettings({ permissionGranted: result === "granted" });
    } catch (err) {
      console.warn("Could not request notification permission in iframe context:", err);
      // Fall back in state
      setPermissionState("denied");
    }
  };

  const handleGlobalToggle = async () => {
    await onUpdateSettings({ globalEnabled: !reminderSettings.globalEnabled });
  };

  const handleDigestToggle = async () => {
    await onUpdateSettings({ dailyDigestEnabled: !reminderSettings.dailyDigestEnabled });
  };

  const handleDigestTimeChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    await onUpdateSettings({ dailyDigestTime: e.target.value });
  };

  const handleSoundToggle = async () => {
    await onUpdateSettings({ customSound: !reminderSettings.customSound });
  };

  // Trigger manual simulation of any active habit reminder
  const handleSimulate = (habit: Habit) => {
    onTriggerNotification(habit.name, habit.id);
    setTestSuccess(true);
    setTimeout(() => setTestSuccess(false), 3000);
  };

  // Simulated Global Digest trigger
  const handleSimulateDigest = () => {
    onTriggerNotification("Morning Routine Digest Check-in", "global_digest");
    setTestSuccess(true);
    setTimeout(() => setTestSuccess(false), 3000);
  };

  // Filter habits with reminders enabled
  const activeReminderHabits = habits.filter(h => h.reminderEnabled);

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-transparent">
      {/* Top Header */}
      <div className="px-5 py-3 border-b border-white/10 bg-white/5 backdrop-blur-md flex items-center gap-3 shrink-0">
        <div className="p-2 bg-cyan-500/15 border border-cyan-500/30 rounded-xl text-cyan-300">
          <Bell size={18} />
        </div>
        <div>
          <h1 className="text-sm font-display font-semibold text-white">Alarms & Reminders</h1>
          <p className="text-[10px] text-white/50 font-mono">Configure custom daily reminders and check-in schedules</p>
        </div>
      </div>

      {/* Main Container */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 no-scrollbar">

        {/* Permission Request Widget */}
        {permissionState !== "granted" && (
          <div className="bg-gradient-to-r from-cyan-500/10 to-purple-500/10 border border-cyan-500/20 rounded-3xl p-4 backdrop-blur-md">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-cyan-500/15 text-cyan-300 rounded-xl shrink-0">
                <AlertTriangle size={18} />
              </div>
              <div className="flex-1">
                <h3 className="text-xs font-display font-semibold text-white">Enable Device Notifications</h3>
                <p className="text-[11px] text-white/60 mt-1 leading-relaxed">
                  Receive actual browser push notifications when a habit is due. If running in an iframe, the app will fall back to beautiful internal system alerts.
                </p>
                {permissionState === "unsupported" ? (
                  <span className="inline-block text-[10px] font-mono text-white/40 bg-white/5 px-2 py-1 rounded-md mt-2.5 border border-white/5">
                    Not supported on this browser
                  </span>
                ) : (
                  <button
                    onClick={requestPermission}
                    className="mt-3 px-3 py-1.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                  >
                    Grant Permission
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Global Notifications Controls */}
        <div className="bg-white/5 border border-white/10 rounded-3xl p-4 space-y-3.5 backdrop-blur-md">
          <h2 className="text-[11px] font-mono text-white/50 uppercase tracking-widest border-b border-white/10 pb-2">
            Notification Preferences
          </h2>

          {/* Toggle 1: Global Alarms */}
          <div className="flex items-center justify-between">
            <div>
              <span className="block text-xs font-semibold text-white">All Reminder Alarms</span>
              <span className="block text-[10px] text-white/50">Receive reminders for individual habits</span>
            </div>
            <button
              onClick={handleGlobalToggle}
              className={`w-10 h-5.5 rounded-full p-0.5 transition-colors cursor-pointer ${
                reminderSettings.globalEnabled ? "bg-cyan-400" : "bg-white/10"
              }`}
            >
              <div className={`bg-slate-950 w-4.5 h-4.5 rounded-full shadow-md transform transition-transform ${
                reminderSettings.globalEnabled ? "translate-x-4.5" : "translate-x-0"
              }`}></div>
            </button>
          </div>

          {/* Toggle 2: Audio Tones */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {reminderSettings.customSound ? (
                <Volume2 size={15} className="text-cyan-300" />
              ) : (
                <VolumeX size={15} className="text-white/40" />
              )}
              <div>
                <span className="block text-xs font-semibold text-white">Audio Reminders Sound</span>
                <span className="block text-[10px] text-white/50">Play clean bell chime on triggers</span>
              </div>
            </div>
            <button
              onClick={handleSoundToggle}
              className={`w-10 h-5.5 rounded-full p-0.5 transition-colors cursor-pointer ${
                reminderSettings.customSound ? "bg-cyan-400" : "bg-white/10"
              }`}
            >
              <div className={`bg-slate-950 w-4.5 h-4.5 rounded-full shadow-md transform transition-transform ${
                reminderSettings.customSound ? "translate-x-4.5" : "translate-x-0"
              }`}></div>
            </button>
          </div>

          {/* Toggle 3: Daily Digest Summaries */}
          <div className="border-t border-white/10 pt-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="block text-xs font-semibold text-white">Morning Digest Summary</span>
                <span className="block text-[10px] text-white/50">One combined notification of all habits for today</span>
              </div>
              <button
                onClick={handleDigestToggle}
                className={`w-10 h-5.5 rounded-full p-0.5 transition-colors cursor-pointer ${
                  reminderSettings.dailyDigestEnabled ? "bg-cyan-400" : "bg-white/10"
                }`}
              >
                <div className={`bg-slate-950 w-4.5 h-4.5 rounded-full shadow-md transform transition-transform ${
                  reminderSettings.dailyDigestEnabled ? "translate-x-4.5" : "translate-x-0"
                }`}></div>
              </button>
            </div>

            {reminderSettings.dailyDigestEnabled && (
              <div className="flex items-center justify-between bg-white/5 p-2.5 rounded-2xl border border-white/10">
                <span className="text-[11px] font-mono text-white/50">Daily Digest Alarm Time:</span>
                <input
                  type="time"
                  value={reminderSettings.dailyDigestTime}
                  onChange={handleDigestTimeChange}
                  className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-xs text-white [color-scheme:dark]"
                />
              </div>
            )}
          </div>
        </div>

        {/* Active Alarms Schedule Timeline */}
        <div className="bg-white/5 border border-white/10 rounded-3xl p-4 backdrop-blur-md">
          <div className="flex justify-between items-center mb-3">
            <div>
              <span className="text-[10px] font-mono text-white/50 uppercase tracking-widest">Alarm Timeline</span>
              <h2 className="text-sm font-display font-semibold text-white mt-0.5">Habit Schedules</h2>
            </div>
            <span className="text-[10px] font-mono text-white/40">
              {activeReminderHabits.length} configured
            </span>
          </div>

          {activeReminderHabits.length === 0 ? (
            <div className="py-6 text-center text-xs text-white/40 font-mono border border-dashed border-white/10 rounded-2xl bg-white/[0.02]">
              Enable reminders on your habits to populate.
            </div>
          ) : (
            <div className="space-y-2.5">
              {activeReminderHabits.map((habit) => (
                <div 
                  key={habit.id}
                  className="flex items-center justify-between p-2.5 bg-white/5 rounded-2xl border border-white/10"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-1.5 bg-white/10 text-cyan-300 rounded-lg">
                      <Clock size={13} />
                    </div>
                    <div>
                      <span className="block text-xs font-semibold text-white/90">{habit.name}</span>
                      <span className="block text-[10px] text-white/40 font-mono">Daily alarm set at {habit.reminderTime}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleSimulate(habit)}
                    className="p-1.5 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 hover:text-cyan-200 rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer"
                    title="Simulate Reminder Alert Now"
                  >
                    <Play size={12} fill="currentColor" />
                    <span className="text-[9px] font-mono font-bold pr-1">Test</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          {reminderSettings.dailyDigestEnabled && (
            <div className="mt-3 p-2.5 bg-purple-500/5 rounded-2xl border border-purple-500/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-1.5 bg-white/10 text-purple-300 rounded-lg">
                  <Sparkles size={13} />
                </div>
                <div>
                  <span className="block text-xs font-semibold text-white/90">Daily Digest Alarm</span>
                  <span className="block text-[10px] text-white/40 font-mono">Digest set at {reminderSettings.dailyDigestTime}</span>
                </div>
              </div>

              <button
                onClick={handleSimulateDigest}
                className="p-1.5 bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 hover:text-purple-200 rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <Play size={12} fill="currentColor" />
                <span className="text-[9px] font-mono font-bold pr-1">Test</span>
              </button>
            </div>
          )}
        </div>

        {/* Past Reminder Logs History */}
        <div className="bg-white/5 border border-white/10 rounded-3xl p-4 backdrop-blur-md">
          <div className="flex items-center gap-2 mb-3">
            <History size={14} className="text-white/40" />
            <div>
              <span className="text-[10px] font-mono text-white/50 uppercase tracking-widest">Security & Audit logs</span>
              <h2 className="text-sm font-display font-semibold text-white mt-0.5">Triggered Notification Logs</h2>
            </div>
          </div>

          {reminderLogs.length === 0 ? (
            <div className="py-8 text-center text-xs text-white/40 font-mono">
              No historical reminder alarms triggered. Click "Test" to populate.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[180px] overflow-y-auto pr-1 no-scrollbar">
              {reminderLogs.map((log) => (
                <div 
                  key={log.id} 
                  className="p-2.5 bg-white/5 rounded-2xl border border-white/10 flex items-start gap-2.5"
                >
                  <div className="p-1 rounded-lg bg-cyan-500/10 text-cyan-300 shrink-0 mt-0.5">
                    <CheckCircle2 size={12} />
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-white/90 truncate">{log.habitName}</span>
                      <span className="text-[9px] font-mono text-white/40 shrink-0">{log.time}</span>
                    </div>
                    <p className="text-[10px] text-white/55 mt-0.5 line-clamp-1">
                      {log.message}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
