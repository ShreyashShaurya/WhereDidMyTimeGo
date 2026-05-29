import React, { useState, useEffect, useRef } from "react";
import {
  ChevronDown,
  DownloadCloud,
  Moon,
  Sun,
  Trash2,
  Plus,
  BarChart3,
  TrendingUp,
  Clock,
  Settings,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const ACTIVITIES = [
  { id: "sleep", label: "Sleep", color: "#6366f1", icon: "😴" },
  { id: "work", label: "Work", color: "#f59e0b", icon: "💼" },
  { id: "exercise", label: "Exercise", color: "#10b981", icon: "💪" },
  { id: "social", label: "Social", color: "#ec4899", icon: "👥" },
  { id: "learning", label: "Learning", color: "#8b5cf6", icon: "📚" },
  { id: "leisure", label: "Leisure", color: "#06b6d4", icon: "🎮" },
  { id: "eating", label: "Eating", color: "#f97316", icon: "🍽️" },
  { id: "commute", label: "Commute", color: "#14b8a6", icon: "🚗" },
];

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export default function TimeAudit() {
  const [darkMode, setDarkMode] = useState(true);
  const [blocks, setBlocks] = useState([]);
  const [activities, setActivities] = useState(ACTIVITIES);
  const [newActivityName, setNewActivityName] = useState("");
  const [selectedDay, setSelectedDay] = useState(
    DAYS[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1],
  );
  const [draggedBlockId, setDraggedBlockId] = useState(null);
  const [dragOffset, setDragOffset] = useState(0);
  const [viewMode, setViewMode] = useState("daily");
  const [weeklySelectedDay, setWeeklySelectedDay] = useState("Monday");
  const timelineRef = useRef(null);

  // Load data from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("timeAuditData");
    if (saved) {
      try {
        const data = JSON.parse(saved);
        setBlocks(data.blocks || []);
        setSelectedDay(data.selectedDay || "Monday");
      } catch (e) {
        console.error("Failed to load data:", e);
      }
    }
  }, []);

  // Save data to localStorage
  useEffect(() => {
    localStorage.setItem(
      "timeAuditData",
      JSON.stringify({ blocks, selectedDay }),
    );
  }, [blocks, selectedDay]);

  const addBlock = (activityId) => {
    const currentQuarter =
      Math.round((new Date().getHours() + new Date().getMinutes() / 60) * 4) /
      4;

    const newBlock = {
      id: `${Date.now()}-${Math.random()}`,
      activityId,
      day: selectedDay,
      startHour: currentQuarter,
      duration: 0.5,
    };

    setBlocks((prev) => {
      const updated = [...prev, newBlock];
      return [...updated];
    });
  };

  const updateBlock = (id, updates) => {
    setBlocks(blocks.map((b) => (b.id === id ? { ...b, ...updates } : b)));
  };

  const deleteBlock = (id) => {
    setBlocks(blocks.filter((b) => b.id !== id));
  };

  const clearAllData = () => {
    if (
      window.confirm("Are you sure? This will delete all your data forever.")
    ) {
      setBlocks([]);
      localStorage.removeItem("timeAuditData");
    }
  };

  const getDayBlocks = () =>
    blocks
      .filter((b) => b.day === selectedDay)
      .sort((a, b) => a.startHour - b.startHour);

  const getActivity = (id) => activities.find((a) => a.id === id);

  const getTotalByActivity = () => {
    const dayBlocks = getDayBlocks();
    const totals = {};

    activities.forEach((a) => {
      totals[a.id] = dayBlocks
        .filter((b) => b.activityId === a.id)
        .reduce((sum, b) => sum + b.duration, 0);
    });

    return Object.entries(totals)
      .filter(([_, hours]) => hours > 0)
      .map(([id, hours]) => ({
        name: getActivity(id)?.label || "Unknown",
        value: hours,
        color: getActivity(id)?.color || "#ccc",
      }))
      .sort((a, b) => b.value - a.value);
  };

  const getWeeklyData = () => {
    return DAYS.map((day) => {
      const dayBlocks = blocks.filter((b) => b.day === day);
      const total = dayBlocks.reduce((sum, b) => sum + b.duration, 0);
      return { day: day.slice(0, 3), total: parseFloat(total.toFixed(1)) };
    });
  };

  const getWeeklySummary = () => {
    const totals = {};

    activities.forEach((activity) => {
      totals[activity.id] = 0;
    });

    blocks.forEach((block) => {
      totals[block.activityId] =
        (totals[block.activityId] || 0) + block.duration;
    });

    return Object.entries(totals)
      .filter(([_, hours]) => hours > 0)
      .map(([id, hours]) => ({
        id,
        name: getActivity(id)?.label || "Unknown",
        value: parseFloat(hours.toFixed(2)),
        color: getActivity(id)?.color || "#ccc",
      }))
      .sort((a, b) => b.value - a.value);
  };

  const handleBlockMouseDown = (e, blockId) => {
    e.preventDefault();
    if (e.target.closest("button")) return;

    setDraggedBlockId(blockId);
    const block = e.currentTarget;
    const timelineContainer = block.closest("[data-timeline]");
    if (timelineContainer) {
      const rect = block.getBoundingClientRect();

      setDragOffset(e.clientY - rect.top);
    }
  };

  const handleMouseMove = (e) => {
    if (!draggedBlockId || !timelineRef.current) return;

    const rect = timelineRef.current.getBoundingClientRect();
    const scrollTop = timelineRef.current.scrollTop;
    const relativeY = e.clientY - rect.top + scrollTop - dragOffset;
    const hourHeight = 80;
    const newHour = Math.max(
      0,
      Math.min(23.75, Math.round((relativeY / hourHeight) * 4) / 4),
    );

    const currentBlock = blocks.find((b) => b.id === draggedBlockId);

    const cappedHour = Math.min(newHour, 24 - currentBlock.duration);

    updateBlock(draggedBlockId, {
      startHour: cappedHour,
    });
  };

  const handleMouseUp = () => {
    setDraggedBlockId(null);
  };

  const formatHour = (hour) => {
    const normalizedHour = ((hour % 24) + 24) % 24;

    const h = Math.floor(normalizedHour);
    const minutes = Math.round((normalizedHour - h) * 60);

    const period = h >= 12 ? "PM" : "AM";

    const formattedHour = h % 12 || 12;

    return `${formattedHour}:${String(minutes).padStart(2, "0")} ${period}`;
  };

  const formatDuration = (duration) => {
    const totalMinutes = Math.round(duration * 60);

    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (hours === 0) {
      return `${minutes} mins`;
    }

    if (minutes === 0) {
      return `${hours} hr${hours > 1 ? "s" : ""}`;
    }

    return `${hours} hr ${minutes} min`;
  };

  const weeklychartData = getWeeklyData();
  const weeklySummary = getWeeklySummary();
  const getWeeklySelectedDayBlocks = () =>
    blocks
      .filter((b) => b.day === weeklySelectedDay)
      .sort((a, b) => a.startHour - b.startHour);
  const getWeeklyTotalByActivity = () => {
    const totals = {};

    activities.forEach((a) => {
      totals[a.id] = blocks
        .filter((b) => b.activityId === a.id)
        .reduce((sum, b) => sum + b.duration, 0);
    });

    return Object.entries(totals)
      .filter(([_, hours]) => hours > 0)
      .map(([id, hours]) => ({
        name: getActivity(id)?.label || "Unknown",
        value: hours,
        color: getActivity(id)?.color || "#ccc",
      }))
      .sort((a, b) => b.value - a.value);
  };

  const dailyBarData = getTotalByActivity().map((item) => ({
    name: item.name,
    hours: parseFloat(item.value.toFixed(2)),
    color: item.color,
  }));

  const piechartData =
    viewMode === "daily" ? getTotalByActivity() : getWeeklyTotalByActivity();

  const totalHours = getDayBlocks().reduce((sum, b) => sum + b.duration, 0);

  return (
    <div
      className={`min-h-screen transition-all duration-500 ${
        darkMode
          ? "bg-gradient-to-br from-slate-950 via-purple-950 to-slate-950 text-white"
          : "bg-gradient-to-br from-blue-50 via-white to-purple-50 text-slate-900"
      }`}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Animated Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div
          className={`absolute -top-40 -left-40 w-80 h-80 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse ${
            darkMode ? "bg-purple-500" : "bg-purple-200"
          }`}
        ></div>
        <div
          className={`absolute -bottom-40 -right-40 w-80 h-80 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse ${
            darkMode ? "bg-blue-500" : "bg-blue-200"
          }`}
          style={{ animationDelay: "2s" }}
        ></div>
        <div
          className={`absolute top-1/2 left-1/2 w-80 h-80 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse ${
            darkMode ? "bg-pink-500" : "bg-pink-200"
          }`}
          style={{ animationDelay: "4s" }}
        ></div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=Inter:wght@400;500;600;700&display=swap');
        
        * {
          font-family: 'Inter', sans-serif;
        }

        h1, h2, h3 {
          font-family: 'Space Grotesk', sans-serif;
        }

        .glass {
          background: ${darkMode ? "rgba(15, 23, 42, 0.7)" : "rgba(255, 255, 255, 0.8)"};
          backdrop-filter: blur(10px);
          border: 1px solid ${darkMode ? "rgba(148, 163, 184, 0.1)" : "rgba(79, 70, 229, 0.15)"};
        }

        .time-block {
          cursor: grab;
          transition: all 0.3s ease;
          user-select: none;
        }

        .time-block:hover {
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5) !important;
        }

        .time-block:active {
          cursor: grabbing;
          transform: scale(0.98);
        }

        .control-btn {
          opacity: 1;
          transition: all 0.2s ease;
        }

        .activity-btn {
          transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        .activity-btn:hover {
          transform: translateY(-4px);
          box-shadow: 0 15px 35px rgba(0, 0, 0, 0.4);
        }

        .activity-btn:active {
          transform: translateY(-2px);
        }

        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-slide-in {
          animation: slideIn 0.5s ease-out forwards;
        }

        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-15px) rotate(5deg); }
        }

        .animate-float {
          animation: float 4s ease-in-out infinite;
        }

        .gradient-text {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .fade-in {
          opacity: 0;
          animation: slideIn 0.5s ease-out forwards;
        }

        .stats-card {
          background: ${darkMode ? "linear-gradient(135deg, rgba(99, 102, 241, 0.2) 0%, rgba(236, 72, 153, 0.2) 100%)" : "linear-gradient(135deg, rgba(167, 139, 250, 0.3) 0%, rgba(236, 72, 153, 0.3) 100%)"};
        }

        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }

        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>

      <div className="relative z-10">
        {/* Header */}
        <header
          className={`sticky top-0 backdrop-blur-xl border-b transition-all duration-300 ${
            darkMode
              ? "bg-slate-950/80 border-purple-500/20"
              : "bg-white/80 border-purple-200/50"
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="relative animate-float">
                  <Clock className="w-12 h-12 text-purple-500" />
                </div>
                <div>
                  <h1 className="text-4xl font-bold gradient-text">
                    Where Did My Time Go?
                  </h1>
                  <p
                    className={`text-sm mt-1 ${darkMode ? "text-purple-300/70" : "text-purple-600/70"}`}
                  >
                    Visual time audit & productivity analytics
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setViewMode("daily")}
                  className={`px-4 py-2 rounded-xl font-semibold transition ${
                    viewMode === "daily"
                      ? "bg-purple-500 text-white"
                      : darkMode
                        ? "bg-slate-800 text-slate-300"
                        : "bg-white text-slate-700"
                  }`}
                >
                  Daily View
                </button>

                <button
                  onClick={() => setViewMode("weekly")}
                  className={`px-4 py-2 rounded-xl font-semibold transition ${
                    viewMode === "weekly"
                      ? "bg-purple-500 text-white"
                      : darkMode
                        ? "bg-slate-800 text-slate-300"
                        : "bg-white text-slate-700"
                  }`}
                >
                  Weekly View
                </button>
              </div>
              <button
                onClick={() => setDarkMode(!darkMode)}
                className={`p-3 rounded-full transition-all duration-300 transform hover:scale-110 active:scale-95 ${
                  darkMode
                    ? "bg-purple-500/20 text-yellow-400 hover:bg-purple-500/30"
                    : "bg-blue-100 text-blue-600 hover:bg-blue-200"
                }`}
              >
                {darkMode ? (
                  <Sun className="w-6 h-6" />
                ) : (
                  <Moon className="w-6 h-6" />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Main Layout */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
            {/* Left Sidebar */}
            <div className="lg:col-span-1 space-y-6 h-fit sticky top-24 max-h-[calc(100vh-120px)] overflow-y-auto scrollbar-hide pr-2">
              {/* Activities Section */}
              <div className="glass rounded-2xl p-6 animate-slide-in">
                <h2 className="text-xl font-bold mb-4 text-center">
                  Activities
                </h2>

                <div className="space-y-3">
                  {activities.map((activity, idx) => (
                    <button
                      key={activity.id}
                      onClick={() => addBlock(activity.id)}
                      className="activity-btn w-full px-4 py-3 rounded-xl font-semibold text-white flex items-center justify-between group"
                      style={{
                        backgroundColor: activity.color,
                        animationDelay: `${idx * 0.05}s`,
                        opacity: 0,
                        animation: "slideIn 0.5s ease-out forwards",
                      }}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="flex items-center gap-2 text-sm">
                          <span className="text-lg">{activity.icon}</span>
                          {activity.label}
                        </span>

                        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          {activity.custom && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();

                                setActivities((prev) =>
                                  prev.filter((a) => a.id !== activity.id),
                                );

                                setBlocks((prev) =>
                                  prev.filter(
                                    (b) => b.activityId !== activity.id,
                                  ),
                                );
                              }}
                              className="w-5 h-5 rounded bg-red-500/70 hover:bg-red-500 text-white text-xs flex items-center justify-center"
                            >
                              ×
                            </button>
                          )}

                          <Plus className="w-4 h-4 opacity-0 group-hover:opacity-100" />
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => {
                    if (!newActivityName.trim()) return;

                    setActivities((prev) => [
                      ...prev,
                      {
                        id: Date.now().toString(),
                        label: newActivityName,
                        color: `hsl(${Math.random() * 360}, 70%, 55%)`,
                        icon: "✨",
                        custom: true,
                      },
                    ]);

                    setNewActivityName("");
                  }}
                  className="w-full mt-4 px-4 py-3 rounded-xl border border-purple-500/30 text-purple-300 hover:bg-purple-500/10 transition-all font-semibold"
                >
                  + Create Activity
                  <input
                    type="text"
                    value={newActivityName}
                    onChange={(e) => setNewActivityName(e.target.value)}
                    placeholder="Enter activity name"
                    className={`w-full mb-3 px-4 py-2 text-sm rounded-xl border outline-none ${
                      darkMode
                        ? "bg-slate-900/60 border-purple-500/30 text-white placeholder:text-slate-400"
                        : "bg-white border-purple-200 text-slate-900"
                    }`}
                  />
                </button>
              </div>

              {/* Day Selector */}
              <div
                className="glass rounded-2xl p-6 animate-slide-in"
                style={{ animationDelay: "0.1s" }}
              >
                <h3 className="text-sm font-bold uppercase tracking-wider mb-4 opacity-60">
                  Select Day
                </h3>
                <select
                  value={selectedDay}
                  onChange={(e) => setSelectedDay(e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl font-semibold appearance-none transition-all cursor-pointer ${
                    darkMode
                      ? "bg-purple-500/20 border-purple-500/50 text-white hover:bg-purple-500/30"
                      : "bg-blue-50 border-blue-200 text-slate-900 hover:bg-blue-100"
                  } border focus:outline-none focus:ring-2 focus:ring-purple-500`}
                >
                  {DAYS.map((day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ))}
                </select>
              </div>

              {/* Stats Card */}
              <div
                className={`glass rounded-2xl p-8 animate-slide-in stats-card ${darkMode ? "border-purple-500/30" : "border-purple-200"}`}
                style={{ animationDelay: "0.2s" }}
              >
                <div
                  className={`text-sm mb-2 ${darkMode ? "text-purple-300/70" : "text-purple-600/70"}`}
                >
                  {viewMode === "daily"
                    ? "Total Hours Today"
                    : "Total Hours This Week"}
                </div>
                <div className="text-[1.9rem] leading-none font-bold gradient-text whitespace-nowrap">
                  {viewMode === "daily"
                    ? formatDuration(totalHours)
                    : formatDuration(
                        weeklySummary.reduce((sum, a) => sum + a.value, 0),
                      )}
                </div>
                <div
                  className={`text-xs mt-3 ${darkMode ? "text-slate-400" : "text-slate-500"}`}
                >
                  {viewMode === "daily"
                    ? `${getDayBlocks().length} activities logged`
                    : `${blocks.length} activities logged this week`}
                </div>
              </div>

              {/* Clear Button */}
              <button
                onClick={clearAllData}
                className={`w-full px-4 py-3 rounded-xl font-semibold transition-all duration-300 flex items-center justify-center gap-2 animate-slide-in hover:scale-105 active:scale-95 ${
                  darkMode
                    ? "bg-red-500/20 text-red-400 hover:bg-red-500/40 border border-red-500/30"
                    : "bg-red-100 text-red-600 hover:bg-red-200 border border-red-200"
                }`}
                style={{ animationDelay: "0.3s" }}
              >
                <Trash2 className="w-4 h-4" />
                Clear All Data
              </button>
            </div>

            {/* Main Content */}
            <div className="lg:col-span-4 space-y-8">
              {/* Timeline */}
              {viewMode === "daily" ? (
                <div className="glass rounded-2xl p-8 animate-slide-in">
                  <h2 className="text-2xl font-bold mb-8 flex items-center gap-3">
                    <Clock className="w-7 h-7 text-purple-500" />
                    24-Hour Timeline - {selectedDay}
                  </h2>

                  <div
                    ref={timelineRef}
                    data-timeline
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    className="relative bg-gradient-to-b from-transparent via-transparent to-transparent rounded-xl border border-purple-500/20 overflow-y-auto"
                    style={{ height: "600px" }}
                  >
                    {/* Hours Grid */}
                    <div
                      className="relative"
                      style={{ height: `${24 * 80}px` }}
                    >
                      {/* Hour Rows */}
                      {Array.from({ length: 24 }).map((_, hour) => (
                        <div
                          key={hour}
                          className={`flex border-t ${
                            darkMode
                              ? "border-slate-700/50"
                              : "border-blue-200/50"
                          }`}
                          style={{ height: "80px" }}
                        >
                          {/* Time Label */}
                          <div
                            className={`w-40 shrink-0 px-4 flex items-center text-sm font-semibold border-r ${
                              darkMode
                                ? "border-slate-700/50 text-slate-400"
                                : "border-blue-200/50 text-slate-500"
                            }`}
                          >
                            {`${hour % 12 || 12}${hour < 12 ? "AM" : "PM"} - ${
                              (hour + 1) % 12 || 12
                            }${hour + 1 < 12 || hour + 1 === 24 ? "AM" : "PM"}`}
                          </div>

                          {/* Empty Timeline Space */}
                          <div className="flex-1"></div>
                        </div>
                      ))}

                      {/* Timeline Blocks */}
                      {getDayBlocks().map((block) => {
                        const activity = getActivity(block.activityId);

                        return (
                          <div
                            key={block.id}
                            className="time-block absolute left-40 right-4 rounded-xl p-3 text-white group overflow-visible"
                            style={{
                              top: `${block.startHour * 80}px`,
                              height: `${block.duration * 80}px`,
                              minHeight: `${block.duration * 80}px`,
                              backgroundColor: activity?.color,
                              boxShadow: `0 4px 20px ${activity?.color}40`,
                              opacity: draggedBlockId === block.id ? 0.8 : 1,
                            }}
                            onMouseDown={(e) =>
                              handleBlockMouseDown(e, block.id)
                            }
                          >
                            <div className="relative h-full">
                              <div className="absolute inset-y-0 right-2 flex items-center gap-1 z-[999] pointer-events-auto">
                                <button
                                  onClick={() =>
                                    updateBlock(block.id, {
                                      duration: Math.max(
                                        0.25,
                                        block.duration - 0.25,
                                      ),
                                    })
                                  }
                                  className="control-btn w-6 h-6 bg-white/20 hover:bg-white/40 rounded"
                                >
                                  −
                                </button>

                                <button
                                  onClick={() =>
                                    updateBlock(block.id, {
                                      duration: Math.min(
                                        24 - block.startHour,
                                        block.duration + 0.25,
                                      ),
                                    })
                                  }
                                  className="control-btn w-6 h-6 bg-white/20 hover:bg-white/40 rounded"
                                >
                                  +
                                </button>

                                <button
                                  onClick={() => deleteBlock(block.id)}
                                  className="control-btn w-6 h-6 bg-red-500/70 rounded"
                                >
                                  ✕
                                </button>
                              </div>
                              <div className="absolute inset-0 overflow-visible min-w-0 flex items-center pr-32">
                                {block.duration <= 0.25 ? (
                                  // 15 mins → everything in ONE line
                                  <div className="flex items-center gap-2 text-sm font-semibold whitespace-nowrap overflow-visible">
                                    <span className="shrink-0">
                                      {activity?.icon} {activity?.label}
                                    </span>

                                    <span className="truncate pr-2">
                                      {formatHour(block.startHour)} -{" "}
                                      {formatHour(
                                        block.startHour + block.duration,
                                      )}{" "}
                                      • {formatDuration(block.duration)}
                                    </span>
                                  </div>
                                ) : block.duration <= 0.5 ? (
                                  // 30 mins → everything in ONE line
                                  <div className="flex items-center gap-2 text-sm font-semibold whitespace-nowrap overflow-visible">
                                    <span className="shrink-0">
                                      {activity?.icon} {activity?.label}
                                    </span>

                                    <span className="truncate">
                                      {formatHour(block.startHour)} -{" "}
                                      {formatHour(
                                        block.startHour + block.duration,
                                      )}{" "}
                                      • {formatDuration(block.duration)}
                                    </span>
                                  </div>
                                ) : block.duration < 1 ? (
                                  // 45 mins → TWO lines
                                  <div className="flex flex-col justify-center leading-tight overflow-hidden">
                                    <div className="font-bold flex items-center gap-2 truncate">
                                      <span>{activity?.icon}</span>
                                      <span className="truncate">
                                        {activity?.label}
                                      </span>
                                    </div>

                                    <div className="text-xs truncate mt-1">
                                      {formatHour(block.startHour)} -{" "}
                                      {formatHour(
                                        block.startHour + block.duration,
                                      )}{" "}
                                      • {formatDuration(block.duration)}
                                    </div>
                                  </div>
                                ) : (
                                  // 1 hour or more → THREE lines
                                  <div className="flex flex-col justify-center leading-tight overflow-hidden">
                                    <div className="font-bold flex items-center gap-2 truncate">
                                      <span>{activity?.icon}</span>
                                      <span className="truncate">
                                        {activity?.label}
                                      </span>
                                    </div>

                                    <div className="text-sm truncate mt-1">
                                      {formatHour(block.startHour)} -{" "}
                                      {formatHour(
                                        block.startHour + block.duration,
                                      )}
                                    </div>

                                    <div className="text-xs opacity-80 truncate mt-1">
                                      {formatDuration(block.duration)}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="glass rounded-2xl p-8 animate-slide-in">
                  <h2 className="text-2xl font-bold mb-8 flex items-center gap-3">
                    <TrendingUp className="w-7 h-7 text-purple-500" />
                    Weekly Summary
                  </h2>

                  {/* Weekly Totals */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
                    {weeklySummary.map((item) => (
                      <div
                        key={item.id}
                        className={`rounded-xl p-5 ${
                          darkMode
                            ? "bg-slate-900/60 border border-slate-700"
                            : "bg-white border border-slate-200"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="font-semibold">{item.name}</div>

                          <div
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                        </div>

                        <div className="text-3xl font-bold mt-3 text-purple-500">
                          {formatDuration(item.value)}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Day Explorer */}
                  <div className="mt-8">
                    <h3 className="text-xl font-bold mb-4">Day Explorer</h3>

                    <select
                      value={weeklySelectedDay}
                      onChange={(e) => setWeeklySelectedDay(e.target.value)}
                      className={`mb-6 px-4 py-3 rounded-xl ${
                        darkMode
                          ? "bg-slate-900 border border-slate-700"
                          : "bg-white border border-slate-300"
                      }`}
                    >
                      {DAYS.map((day) => (
                        <option key={day} value={day}>
                          {day}
                        </option>
                      ))}
                    </select>

                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr>
                            <th className="text-left p-3">Activity</th>
                            <th className="text-left p-3">Start</th>
                            <th className="text-left p-3">End</th>
                            <th className="text-left p-3">Duration</th>
                          </tr>
                        </thead>

                        <tbody>
                          {getWeeklySelectedDayBlocks().map((block) => {
                            const activity = getActivity(block.activityId);

                            return (
                              <tr
                                key={block.id}
                                className="border-t border-slate-700/30"
                              >
                                <td className="p-3">
                                  {activity?.icon} {activity?.label}
                                </td>

                                <td className="p-3">
                                  {formatHour(block.startHour)}
                                </td>

                                <td className="p-3">
                                  {formatHour(block.startHour + block.duration)}
                                </td>

                                <td className="p-3">
                                  {formatDuration(block.duration)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>

                      {getWeeklySelectedDayBlocks().length === 0 && (
                        <div className="text-center opacity-60 py-8">
                          No activities logged for {weeklySelectedDay}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Charts Section */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Pie Chart */}
                <div
                  className="glass rounded-2xl p-6 animate-slide-in"
                  style={{ animationDelay: "0.4s" }}
                >
                  <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-purple-500" />
                    Time Distribution
                  </h3>
                  {piechartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie
                          data={piechartData}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={80}
                          paddingAngle={3}
                          dataKey="value"
                          animationBegin={0}
                          animationDuration={800}
                        >
                          {piechartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: darkMode
                              ? "rgba(15, 23, 42, 0.95)"
                              : "rgba(255, 255, 255, 0.95)",
                            border: `2px solid ${darkMode ? "#6366f1" : "#a5b4fc"}`,
                            borderRadius: "8px",
                            color: darkMode ? "#e2e8f0" : "#1e293b",
                          }}
                          formatter={(value) => `${value}h`}
                          cursor={{ fill: "rgba(99, 102, 241, 0.1)" }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-64 flex items-center justify-center opacity-50">
                      <p>Add activities to see distribution</p>
                    </div>
                  )}
                </div>

                {viewMode === "daily" && (
                  <div
                    className="glass rounded-2xl p-6 animate-slide-in"
                    style={{ animationDelay: "0.5s" }}
                  >
                    <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                      <BarChart3 className="w-5 h-5 text-purple-500" />
                      Daily Activity Summary
                    </h3>

                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={dailyBarData}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke={darkMode ? "#334155" : "#e2e8f0"}
                        />

                        <XAxis
                          dataKey="name"
                          stroke={darkMode ? "#94a3b8" : "#64748b"}
                        />

                        <YAxis stroke={darkMode ? "#94a3b8" : "#64748b"} />

                        <Tooltip
                          contentStyle={{
                            backgroundColor: darkMode
                              ? "rgba(15, 23, 42, 0.95)"
                              : "rgba(255,255,255,0.95)",
                            border: `2px solid ${
                              darkMode ? "#6366f1" : "#a5b4fc"
                            }`,
                            borderRadius: "8px",
                            color: darkMode ? "#e2e8f0" : "#1e293b",
                          }}
                          formatter={(value) => `${value}h`}
                        />

                        <Bar
                          dataKey="hours"
                          fill="#667eea"
                          radius={[8, 8, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
                {viewMode === "weekly" && (
                  <div
                    className="glass rounded-2xl p-6 animate-slide-in"
                    style={{ animationDelay: "0.5s" }}
                  >
                    <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-purple-500" />
                      Weekly Overview
                    </h3>
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={weeklychartData}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke={darkMode ? "#334155" : "#e2e8f0"}
                        />
                        <XAxis
                          dataKey="day"
                          stroke={darkMode ? "#94a3b8" : "#64748b"}
                        />
                        <YAxis stroke={darkMode ? "#94a3b8" : "#64748b"} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: darkMode
                              ? "rgba(15, 23, 42, 0.95)"
                              : "rgba(255, 255, 255, 0.95)",
                            border: `2px solid ${darkMode ? "#6366f1" : "#a5b4fc"}`,
                            borderRadius: "8px",
                            color: darkMode ? "#e2e8f0" : "#1e293b",
                          }}
                          formatter={(value) => `${value}h`}
                          cursor={{ fill: "rgba(99, 102, 241, 0.1)" }}
                        />
                        <Bar
                          dataKey="total"
                          fill="#667eea"
                          radius={[8, 8, 0, 0]}
                          animationDuration={800}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              {/* Activity Breakdown */}
              {piechartData.length > 0 && (
                <div
                  className="glass rounded-2xl p-6 animate-slide-in"
                  style={{ animationDelay: "0.6s" }}
                >
                  <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                    <Settings className="w-5 h-5 text-purple-500" />
                    Activity Breakdown
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {piechartData.map((item, idx) => (
                      <div
                        key={item.name}
                        className={`rounded-lg p-4 text-center transition-all hover:scale-105 cursor-pointer ${
                          darkMode
                            ? "bg-purple-500/10 hover:bg-purple-500/20"
                            : "bg-purple-100/50 hover:bg-purple-100"
                        }`}
                        style={{
                          opacity: 0,
                          animation: "slideIn 0.5s ease-out forwards",
                          animationDelay: `${0.6 + idx * 0.05}s`,
                        }}
                      >
                        <div
                          className="w-3 h-3 rounded-full mx-auto mb-2"
                          style={{ backgroundColor: item.color }}
                        ></div>
                        <div className="font-semibold text-sm">{item.name}</div>
                        <div className="text-2xl font-bold text-purple-500 mt-1">
                          {formatDuration(item.value)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Export Button */}
              <button
                onClick={() => {
                  const weeklyReportHtml = `
  <div style="page-break-before: always;"></div>

  <div>
    <h1>Where Did My Time Go?</h1>

  <div class="card">
    <h2>Weekly Report</h2>

    <div class="total">
      ${formatDuration(weeklySummary.reduce((sum, a) => sum + a.value, 0))}
    </div>
  </div>

  <div class="card">
    <h2>Weekly Activity Breakdown</h2>

    ${weeklySummary
      .map(
        (item) => `
          <div class="activity">
            <span>${item.name}</span>
            <span>${formatDuration(item.value)}</span>
          </div>
        `,
      )
      .join("")}
  </div>

  <div class="card">
    <h2>Weekly Statistics</h2>

    <div class="activity">
      <span>Total Activities Logged</span>
      <span>${blocks.length}</span>
    </div>

    <div class="activity">
      <span>Days With Activity</span>
      <span>${
        DAYS.filter((day) => blocks.filter((b) => b.day === day).length > 0)
          .length
      } / 7</span>
    </div>

    <div class="activity">
      <span>Most Time Spent On</span>
      <span>${weeklySummary.length > 0 ? weeklySummary[0].name : "N/A"}</span>
    </div>
        </div>

  </div>
`;

                  const reportHtml = `
    <html>
      <head>
        <title>Time Audit Report</title>
        <style>
  @page {
  size: auto;
  margin: 0;
  background: #020617;
}

  html,
body {
  margin: 0;
  padding: 0;
  min-height: 100%;
  background-color: #020617 !important;
  background-image:
    radial-gradient(circle at top left, rgba(168,85,247,0.28), transparent 32%),
    radial-gradient(circle at bottom right, rgba(59,130,246,0.22), transparent 30%),
    linear-gradient(135deg, #020617 0%, #2e1065 50%, #020617 100%) !important;

  -webkit-print-color-adjust: exact !important;
  print-color-adjust: exact !important;
}

body {
  padding: 24px;
  color: white;
  font-family: Arial, sans-serif;
}

  h1 {
    font-size: 34px;
    margin-bottom: 6px;
    color: #c084fc;
  }

  h2 {
    margin-top: 0;
    margin-bottom: 16px;
    color: #d8b4fe;
    font-size: 20px;
  }

  .card {
    background: rgba(15, 23, 42, 0.82);
    border: 1px solid rgba(168, 85, 247, 0.2);
    border-radius: 18px;
    padding: 18px;
    margin-bottom: 16px;
    backdrop-filter: blur(12px);
    box-shadow: 0 10px 35px rgba(0,0,0,0.35);
    page-break-inside: avoid;
    background-clip: padding-box;
  }

  .activity {
    display: flex;
    justify-content: space-between;
    padding: 10px 0;
    border-bottom: 1px solid rgba(255,255,255,0.08);
  }

  .activity:last-child {
    border-bottom: none;
  }

  .total {
    font-size: 30px;
    font-weight: bold;
    color: #a855f7;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 10px;
    page-break-inside: avoid;
  }

  th, td {
    padding: 12px;
    text-align: left;
    border-bottom: 1px solid rgba(255,255,255,0.08);
  }

  th {
    color: #d8b4fe;
    font-weight: 700;
  }

  tr:last-child td {
    border-bottom: none;
  }
</style>
      </head>

      <body>
        <h1>Where Did My Time Go?</h1>
        <div class="card">
          <h2>${selectedDay}</h2>
          <div class="total">${formatDuration(totalHours)}</div>
        </div>

        <div class="card">
          <h2>Activity Breakdown</h2>

          ${piechartData
            .map(
              (item) => `
                <div class="activity">
                  <span>${item.name}</span>
                  <span>${formatDuration(item.value)}</span>
                </div>
              `,
            )
            .join("")}
        </div>

        <div class="card">
          <h2>Timeline</h2>

          <table>
            <thead>
              <tr>
                <th>Activity</th>
                <th>Start</th>
                <th>End</th>
                <th>Duration</th>
              </tr>
            </thead>

            <tbody>
              ${getDayBlocks()
                .map((block) => {
                  const activity = getActivity(block.activityId);

                  return `
                    <tr>
                      <td>${activity?.label || "Unknown"}</td>
                      <td>${formatHour(block.startHour)}</td>
                      <td>${formatHour(block.startHour + block.duration)}</td>
                      <td>${formatDuration(block.duration)}</td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
        ${weeklyReportHtml}
      </body>
    </html>
  `;

                  const printWindow = window.open(
                    "",
                    "",
                    "width=1200,height=900",
                  );

                  printWindow.document.write(reportHtml);
                  printWindow.document.close();

                  setTimeout(() => {
                    printWindow.print();
                  }, 300);
                }}
                className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-bold py-4 rounded-xl transition-all transform hover:scale-105 active:scale-95 flex items-center justify-center gap-3 shadow-lg animate-slide-in"
                style={{ animationDelay: "0.7s" }}
              >
                <DownloadCloud className="w-5 h-5" />
                Print / Export Timeline
              </button>
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer
          className={`mt-20 border-t transition-colors ${
            darkMode
              ? "border-purple-500/20 text-slate-400"
              : "border-purple-200/50 text-slate-600"
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-center text-sm">
            <p>
              ✨ All data saved locally • No tracking • No servers • 100%
              Private ✨
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
