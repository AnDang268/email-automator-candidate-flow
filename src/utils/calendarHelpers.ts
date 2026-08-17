export interface EventTypeStyle {
  color: string;
  emoji: string;
  name: string;
  bgClass: string;
}

export const EVENT_TYPE_STYLES: Record<string, EventTypeStyle> = {
  interview: {
    color: "#3b82f6",
    emoji: "👥",
    name: "Phỏng vấn",
    bgClass: "bg-blue-50 text-blue-700 border-blue-100",
  },
  meeting: {
    color: "#8b5cf6",
    emoji: "📹",
    name: "Họp",
    bgClass: "bg-purple-50 text-purple-700 border-purple-100",
  },
  holiday: {
    color: "#ef4444",
    emoji: "📅",
    name: "Nghỉ lễ",
    bgClass: "bg-red-50 text-red-700 border-red-100",
  },
  training: {
    color: "#f59e0b",
    emoji: "📖",
    name: "Đào tạo",
    bgClass: "bg-amber-50 text-amber-700 border-amber-100",
  },
  time_off: {
    color: "#10b981",
    emoji: "🕒",
    name: "Nghỉ phép",
    bgClass: "bg-emerald-50 text-emerald-700 border-emerald-100",
  },
  onboarding: {
    color: "#06b6d4",
    emoji: "👤",
    name: "Onboarding",
    bgClass: "bg-cyan-50 text-cyan-700 border-cyan-100",
  },
  performance_review: {
    color: "#ec4899",
    emoji: "⭐",
    name: "Đánh giá",
    bgClass: "bg-pink-50 text-pink-700 border-pink-100",
  },
  career_fair: {
    color: "#14b8a6",
    emoji: "💼",
    name: "Hội chợ việc làm",
    bgClass: "bg-teal-50 text-teal-700 border-teal-100",
  },
  company_event: {
    color: "#a855f7",
    emoji: "🎁",
    name: "Sự kiện công ty",
    bgClass: "bg-indigo-50 text-indigo-700 border-indigo-100",
  },
};

export const getEventTypeStyle = (typeCode: string): EventTypeStyle => {
  return (
    EVENT_TYPE_STYLES[typeCode] || {
      color: "#64748b",
      emoji: "📅",
      name: typeCode || "Sự kiện",
      bgClass: "bg-slate-50 text-slate-700 border-slate-100",
    }
  );
};

const ICON_TO_EMOJI: Record<string, string> = {
  users: "👥",
  video: "📹",
  calendar: "📅",
  clock: "🕒",
  "user-plus": "👤",
  star: "⭐",
  briefcase: "💼",
  gift: "🎁",
  award: "🏆",
  "book-open": "📖",
  bell: "🔔",
  "alert-circle": "⚠️",
  "help-circle": "❓",
  folder: "📁",
};

export const registerEventTypeStyle = (
  typeCode: string,
  typeData: { name: string; color?: string; icon?: string }
) => {
  const iconName = typeData.icon || "calendar";
  const emoji = ICON_TO_EMOJI[iconName] || "📅";

  EVENT_TYPE_STYLES[typeCode] = {
    color: typeData.color || "#64748b",
    emoji: emoji,
    name: typeData.name,
    bgClass: `bg-slate-50 text-slate-700 border-slate-100`,
  };
};
