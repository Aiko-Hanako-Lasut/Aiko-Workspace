```react
import React, { useEffect, useRef, useState } from "react";
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, signInAnonymously, onAuthStateChanged } from "firebase/auth";
import { getFirestore, doc, setDoc, onSnapshot } from "firebase/firestore";
import {
  CheckSquare,
  Calendar,
  Timer,
  Sparkles,
  FileText,
  Link2,
  ListTodo,
  Grid,
  GanttChart,
  Plus,
  Trash2,
  Edit3,
  Printer,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  Play,
  Square,
  Volume2,
  Upload,
  PenTool,
  Eraser,
  Type,
  Cloud,
  WifiOff,
  CheckCircle2,
  Star,
  Award,
  BarChart3,
  Flame
} from "lucide-react";

// ==========================================
// 1. KONFIGURASI FIREBASE & OFFLINE STORAGE
// ==========================================
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBVLwasIVEJCow_WekJe-wf4NUCLMHwZLQ",
  authDomain: "aiko-workspace-b4a08.firebaseapp.com",
  projectId: "aiko-workspace-b4a08",
  storageBucket: "aiko-workspace-b4a08.firebasestorage.app",
  messagingSenderId: "926938432608",
  appId: "1:926938432608:web:cc9656153bdf2d08106f05",
  measurementId: "G-6NZ12JFERT"
};

const LOCAL_STORAGE_KEY = "aiko_workspace_sync_v2";
const INDEXED_DB_NAME = "AikoWorkspaceDB";
const INDEXED_DB_STORE = "workspace_store";

const DAYS_ID = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const MONTHS_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];
const MONTHS_SHORT = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function addDaysISO(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatDateDDMMYYYY(isoStr) {
  if (!isoStr) return "-";
  const parts = isoStr.split("-");
  if (parts.length !== 3) return isoStr;
  const [y, m, d] = parts.map(Number);
  const dt = new Date(y, m - 1, d);
  const dayName = DAYS_ID[dt.getDay()] || "";
  return `${String(d).padStart(2, "0")}-${String(m).padStart(2, "0")}-${y}, ${dayName}`;
}

function formatShortDate(isoStr) {
  if (!isoStr) return "";
  const [y, m, d] = isoStr.split("-");
  if (!y || !m || !d) return isoStr;
  return `${d}-${m}-${y}`;
}

function daysUntil(isoStr) {
  if (!isoStr) return 999;
  const parts = isoStr.split("-").map(Number);
  if (parts.length !== 3) return 999;
  const [y, m, d] = parts;
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

function nowHHMM() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

function getDefaultData() {
  return {
    taskCategories: ["Kuliah", "Organisasi", "Pribadi"],
    tasks: [
      { id: "t1", title: "Review materi Statistika", category: "Kuliah", deadline: todayISO(), important: true, urgent: true, done: false, completedAt: "" },
      { id: "t2", title: "Siapkan slide rapat mingguan", category: "Organisasi", deadline: addDaysISO(1), important: true, urgent: true, done: false, completedAt: "" },
      { id: "t3", title: "Rangkum jurnal referensi", category: "Kuliah", deadline: addDaysISO(4), important: true, urgent: false, done: false, completedAt: "" },
      { id: "t4", title: "Rapikan catatan praktikum", category: "Pribadi", deadline: addDaysISO(6), important: false, urgent: false, done: false, completedAt: "" }
    ],
    moms: [
      {
        id: "m1",
        type: "Meeting Organisasi/Kerja",
        title: "Rapat Koordinasi Program Kerja",
        date: todayISO(),
        agenda: "1. Evaluasi agenda pekan lalu\n2. Pembagian tugas presentasi",
        discussion: "Tim sepakat menyelesaikan slide sebelum hari H rapat dan membagi sesi tanya jawab.",
        decision: "Finalisasi draft presentasi H-1 sebelum acara.",
        todoTitle: "Kirim draft final ke ketua divisi",
        todoType: "Action Item",
        todoCategory: "Organisasi",
        todoDeadline: addDaysISO(1),
        todoImportant: true,
        todoUrgent: false
      }
    ],
    shortcuts: [
      { id: "s1", category: "Kuliah", name: "Portal Materi Kuliah", link: "https://example.com/materi" },
      { id: "s2", category: "Organisasi", name: "Drive Dokumen Rapat", link: "https://example.com/drive" }
    ],
    pomodoroReports: [
      {
        id: "pr1",
        date: todayISO(),
        studyMinutes: 50,
        breakMinutes: 10,
        sessionsCount: 2,
        sessionLogs: [
          { phase: "Belajar", start: "09:00", end: "09:25", minutes: 25 },
          { phase: "Istirahat", start: "09:25", end: "09:30", minutes: 5 },
          { phase: "Belajar", start: "09:30", end: "09:55", minutes: 25 },
          { phase: "Istirahat", start: "09:55", end: "10:00", minutes: 5 }
        ],
        completedItems: "Review materi Statistika, Rangkum jurnal referensi",
        appreciation: "Fokusmu sangat konsisten hari ini, Aiko!",
        reward: "Minum kopi susu & istirahat 15 menit",
        studyNotes: ["09:12 — Cek notifikasi HP setelah sesi selesai"],
        breakNotes: ["09:27 — Ide topik diskusi kelompok"]
      }
    ],
    habitCategories: ["Kesehatan", "Belajar", "Produktivitas"],
    habits: [
      {
        id: "h1",
        name: "Running",
        category: "Kesehatan",
        highlights: [
          { id: "hl1", label: "10 MIN", color: "#fbcfe8" },
          { id: "hl2", label: "20 MIN", color: "#f9a8d4" },
          { id: "hl3", label: "30 MIN", color: "#f472b6" },
          { id: "hl4", label: "60 MIN", color: "#e879f9" },
          { id: "hl5", label: "60+ MIN", color: "#c026d3" }
        ]
      },
      {
        id: "h2",
        name: "Baca Buku / Jurnal",
        category: "Belajar",
        highlights: [
          { id: "hl6", label: "15 Menit", color: "#60a5fa" },
          { id: "hl7", label: "30 Menit", color: "#2563eb" },
          { id: "hl8", label: "60+ Menit", color: "#1e3a8a" }
        ]
      },
      {
        id: "h3",
        name: "Olahraga / Stretching",
        category: "Kesehatan",
        highlights: [
          { id: "hl9", label: "Ringan", color: "#fde047" },
          { id: "hl10", label: "Sedang", color: "#facc15" },
          { id: "hl11", label: "Intens", color: "#d97706" }
        ]
      }
    ],
    habitLogs: {
      h1: {
        [addDaysISO(-2)]: { selections: [{ highlightId: "hl4", label: "60 MIN", color: "#e879f9", percent: 100 }], note: "Lari pagi ringan" },
        [addDaysISO(-1)]: { selections: [{ highlightId: "hl1", label: "10 MIN", color: "#fbcfe8", percent: 50 }], note: "Jogging santai" }
      }
    },
    dreams: [
      {
        id: "d1",
        title: "Lulus dengan Predikat Cum Laude",
        challengeRating: 4,
        desireRating: 5,
        readiness: 65,
        notes: "Perlu konsisten jaga IPK tiap semester dan mulai riset topik skripsi.",
        steps: "1. Review materi tiap akhir pekan\n2. Konsultasi rutin dengan dosen pembimbing"
      }
    ],
    updatedAt: Date.now()
  };
}

// IndexedDB helper for resilient local storage backup
function writeIndexedDB(payload) {
  try {
    if (typeof indexedDB === "undefined") return;
    const req = indexedDB.open(INDEXED_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(INDEXED_DB_STORE)) {
        db.createObjectStore(INDEXED_DB_STORE);
      }
    };
    req.onsuccess = () => {
      try {
        const tx = req.result.transaction(INDEXED_DB_STORE, "readwrite");
        tx.objectStore(INDEXED_DB_STORE).put(payload, "latest");
      } catch (e) {}
    };
  } catch (e) {}
}

function readIndexedDB() {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === "undefined") return resolve(null);
      const req = indexedDB.open(INDEXED_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(INDEXED_DB_STORE)) {
          db.createObjectStore(INDEXED_DB_STORE);
        }
      };
      req.onsuccess = () => {
        try {
          const tx = req.result.transaction(INDEXED_DB_STORE, "readonly");
          const getReq = tx.objectStore(INDEXED_DB_STORE).get("latest");
          getReq.onsuccess = () => resolve(getReq.result || null);
          getReq.onerror = () => resolve(null);
        } catch (e) {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch (e) {
      resolve(null);
    }
  });
}

function loadLocalData() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      return { ...getDefaultData(), ...JSON.parse(raw) };
    }
  } catch (e) {}
  return getDefaultData();
}

function saveLocalData(data) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
  } catch (e) {}
  writeIndexedDB(data);
}

// ==========================================
// 2. INLINE STYLUS CANVAS COMPONENT
// ==========================================
function StylusBox({ value, onChange, placeholder, rows = 3, label }) {
  const [stylusMode, setStylusMode] = useState(false);
  const [tool, setTool] = useState("pen"); // "pen" | "eraser"
  const [canvasHeight, setCanvasHeight] = useState(140);
  const [strokes, setStrokes] = useState(0);
  const [handTextDraft, setHandTextDraft] = useState("");
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);

  const getPos = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches && e.touches[0];
    const cx = touch ? touch.clientX : e.clientX;
    const cy = touch ? touch.clientY : e.clientY;
    const sx = canvas.width / (rect.width || 1);
    const sy = canvas.height / (rect.height || 1);
    return { x: (cx - rect.left) * sx, y: (cy - rect.top) * sy };
  };

  const handleStart = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (e.cancelable) e.preventDefault();
    drawingRef.current = true;
    setStrokes((s) => s + 1);
    const ctx = canvas.getContext("2d");
    const pos = getPos(e);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  };

  const handleMove = (e) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (e.cancelable) e.preventDefault();
    const ctx = canvas.getContext("2d");
    const pos = getPos(e);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (tool === "eraser") {
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineWidth = 22;
    } else {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = "#1e3a8a";
      ctx.lineWidth = 3;
    }
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const handleEnd = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.closePath();
    ctx.globalCompositeOperation = "source-over";
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setStrokes(0);
  };

  const applyHandText = () => {
    const clean = (handTextDraft || "").trim();
    if (!clean) return;
    onChange(value ? `${value}\n${clean}` : clean);
    setHandTextDraft("");
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        {label ? <span className="text-xs font-bold text-slate-700">{label}</span> : <span />}
        <button
          type="button"
          onClick={() => setStylusMode((m) => !m)}
          className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg transition ${
            stylusMode
              ? "bg-[#FACC15] text-[#1E3A8A]"
              : "bg-blue-50 text-[#1E3A8A] hover:bg-blue-100"
          }`}
        >
          <PenTool className="w-3.5 h-3.5" />
          <span>{stylusMode ? "Tutup Stylus" : "Mode Stylus"}</span>
        </button>
      </div>

      <textarea
        rows={rows}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
      />

      {stylusMode && (
        <div className="rounded-xl border-2 border-[#1E3A8A] bg-white p-3 space-y-2.5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTool("pen")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold ${
                  tool === "pen" ? "bg-[#1E3A8A] text-white" : "bg-slate-100 text-slate-700"
                }`}
              >
                <PenTool className="w-3 h-3" /> Pena
              </button>
              <button
                type="button"
                onClick={() => setTool("eraser")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold ${
                  tool === "eraser" ? "bg-[#1E3A8A] text-white" : "bg-slate-100 text-slate-700"
                }`}
              >
                <Eraser className="w-3 h-3" /> Hapus
              </button>
              <button
                type="button"
                onClick={clearCanvas}
                className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 font-bold hover:bg-red-100"
              >
                Bersihkan
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-500 font-semibold">Tinggi:</span>
              <button
                type="button"
                onClick={() => setCanvasHeight((h) => Math.max(100, h - 30))}
                className="px-2 py-0.5 rounded bg-slate-100 font-bold text-slate-700"
              >
                -
              </button>
              <span className="text-[11px] font-bold text-[#1E3A8A]">{canvasHeight}px</span>
              <button
                type="button"
                onClick={() => setCanvasHeight((h) => Math.min(340, h + 30))}
                className="px-2 py-0.5 rounded bg-slate-100 font-bold text-slate-700"
              >
                +
              </button>
            </div>
          </div>

          <canvas
            ref={canvasRef}
            width={640}
            height={canvasHeight}
            style={{ height: `${canvasHeight}px` }}
            onMouseDown={handleStart}
            onMouseMove={handleMove}
            onMouseUp={handleEnd}
            onMouseLeave={handleEnd}
            onTouchStart={handleStart}
            onTouchMove={handleMove}
            onTouchEnd={handleEnd}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/40 touch-none cursor-crosshair"
          />

          <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center pt-1">
            <div className="flex-1 flex items-center gap-1.5">
              <Type className="w-4 h-4 text-[#1E3A8A] shrink-0" />
              <input
                type="text"
                value={handTextDraft}
                onChange={(e) => setHandTextDraft(e.target.value)}
                placeholder={strokes > 0 ? "Ketik hasil baca tulisan tangan untuk dimasukkan..." : "Tulis di kanvas lalu masukkan ke teks..."}
                className="flex-1 border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={applyHandText}
              className="px-3.5 py-1.5 rounded-lg bg-[#FACC15] text-[#1E3A8A] font-extrabold text-xs hover:brightness-95 shrink-0"
            >
              Masukkan ke Teks
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// 3. MAIN APPLICATION COMPONENT
// ==========================================
export default function App() {
  const [data, setData] = useState(() => loadLocalData());
  const [activeView, setActiveView] = useState("daily");
  const [openGroups, setOpenGroups] = useState({
    todo: true,
    pomodoro: true,
    habits: true
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopMenuHidden, setDesktopMenuHidden] = useState(false);

  // Sync & connection status
  const [isOnline, setIsOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);
  const [cloudReady, setCloudReady] = useState(false);
  const [syncNotice, setSyncNotice] = useState("");
  const userIdRef = useRef("local_user");
  const dbRef = useRef(null);
  const skipNextSnapshotRef = useRef(false);

  // Toast feedback
  const [toast, setToast] = useState("");
  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? "" : prev));
    }, 3000);
  };

  // Modal detail state
  const [modalContent, setModalContent] = useState(null); // { title, body, onPrint }

  // Task form & edit state
  const [taskTitle, setTaskTitle] = useState("");
  const [taskCategory, setTaskCategory] = useState(data.taskCategories[0] || "Kuliah");
  const [taskDeadline, setTaskDeadline] = useState(addDaysISO(1));
  const [taskImportant, setTaskImportant] = useState(false);
  const [taskUrgent, setTaskUrgent] = useState(false);
  const [newTaskCat, setNewTaskCat] = useState("");
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editTaskDraft, setEditTaskDraft] = useState(null);
  const [draggedTaskId, setDraggedTaskId] = useState(null);

  // MoM state
  const [momFormOpen, setMomFormOpen] = useState(false);
  const [editingMomId, setEditingMomId] = useState(null);
  const [momDraft, setMomDraft] = useState({
    type: "Meeting Organisasi/Kerja",
    title: "",
    date: todayISO(),
    agenda: "",
    discussion: "",
    decision: "",
    todoTitle: "",
    todoType: "Action Item",
    todoCategory: data.taskCategories[0] || "Kuliah",
    todoDeadline: todayISO(),
    todoImportant: true,
    todoUrgent: false
  });

  // Shortcut link state
  const [scCategory, setScCategory] = useState(data.taskCategories[0] || "Kuliah");
  const [scName, setScName] = useState("");
  const [scLink, setScLink] = useState("");
  const [editingShortcutId, setEditingShortcutId] = useState(null);
  const [editShortcutDraft, setEditShortcutDraft] = useState(null);

  // Pomodoro state
  const [pomoMode, setPomoMode] = useState("classic"); // "classic" | "random"
  const [pomoPhase, setPomoPhase] = useState("study"); // "study" | "break"
  const [pomoRunning, setPomoRunning] = useState(false);
  const [pomoSeconds, setPomoSeconds] = useState(25 * 60);
  const [pomoLogs, setPomoLogs] = useState([]);
  const [studyNotes, setStudyNotes] = useState([]);
  const [breakNotes, setBreakNotes] = useState([]);
  const [pomoNoteInput, setPomoNoteInput] = useState("");
  const [pomoStep, setPomoStep] = useState("timer"); // "timer" | "report-form" | "report-preview"
  const [pomoDraftReport, setPomoDraftReport] = useState(null);
  const [customAlarmUrl, setCustomAlarmUrl] = useState("");
  const [customAlarmName, setCustomAlarmName] = useState("");
  const [showBreakPrompt, setShowBreakPrompt] = useState(false);
  const [pomoStatsMode, setPomoStatsMode] = useState("daily");
  const [editingReportId, setEditingReportId] = useState(null);
  const [editReportDraft, setEditReportDraft] = useState(null);

  const phaseStartRef = useRef({ time: "", sec: 25 * 60 });
  const nextRandomAlarmRef = useRef((30 + Math.floor(Math.random() * 61)) * 60);
  const audioRef = useRef(null);

  // Habits state
  const [habitDate, setHabitDate] = useState(todayISO());
  const [habitDrafts, setHabitDrafts] = useState({});
  const [newHabitName, setNewHabitName] = useState("");
  const [newHabitCat, setNewHabitCat] = useState(data.habitCategories[0] || "Kesehatan");
  const [newHabitCatInput, setNewHabitCatInput] = useState("");
  const [newHighlights, setNewHighlights] = useState([
    { id: "nh1", label: "Ringan", color: "#93c5fd" },
    { id: "nh2", label: "Sedang", color: "#3b82f6" },
    { id: "nh3", label: "Penuh", color: "#1e3a8a" }
  ]);
  const [editingHabitId, setEditingHabitId] = useState(null);
  const [editHabitDraft, setEditHabitDraft] = useState(null);
  const [reportMode, setReportMode] = useState("year"); // "year" | "month" | "detail"
  const [reportHabitId, setReportHabitId] = useState(data.habits[0]?.id || "");
  const [reportMonth, setReportMonth] = useState(new Date().getMonth());
  const [reportYear, setReportYear] = useState(new Date().getFullYear());

  // Dream to Execute state
  const [dreamFormOpen, setDreamFormOpen] = useState(false);
  const [editingDreamId, setEditingDreamId] = useState(null);
  const [dreamDraft, setDreamDraft] = useState({
    title: "",
    challengeRating: 4,
    desireRating: 5,
    readiness: 50,
    notes: "",
    steps: ""
  });

  // ==========================================
  // 4. PERSISTENCE & FIREBASE REAL-TIME SYNC
  // ==========================================
  const persistAll = (nextData) => {
    const stamped = { ...nextData, updatedAt: Date.now() };
    setData(stamped);
    saveLocalData(stamped);

    if (cloudReady && dbRef.current && navigator.onLine) {
      try {
        skipNextSnapshotRef.current = true;
        const docRef = doc(dbRef.current, "aiko_workspaces", userIdRef.current);
        setDoc(docRef, stamped, { merge: true }).catch(() => {});
      } catch (e) {}
    }
  };

  useEffect(() => {
    // Hydrate from IndexedDB if newer than localStorage
    readIndexedDB().then((idbData) => {
      if (idbData && typeof idbData === "object") {
        setData((prev) => {
          if ((idbData.updatedAt || 0) > (prev.updatedAt || 0)) {
            const merged = { ...getDefaultData(), ...idbData };
            try {
              localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged));
            } catch (e) {}
            return merged;
          }
          return prev;
        });
      }
    });

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    const hasConfig = Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId);
    if (!hasConfig) {
      setSyncNotice("Lokal Saja");
      return () => {
        window.removeEventListener("online", handleOnline);
        window.removeEventListener("offline", handleOffline);
      };
    }

    let unsubscribeSnapshot = null;
    let unsubscribeAuth = null;

    try {
      const app = getApps().length ? getApp() : initializeApp(FIREBASE_CONFIG);
      const auth = getAuth(app);
      const db = getFirestore(app);
      dbRef.current = db;

      unsubscribeAuth = onAuthStateChanged(auth, (user) => {
        const uid = user && user.uid ? user.uid : "aiko_shared_device_user";
        userIdRef.current = uid;
        setCloudReady(true);
        setSyncNotice("Cloud Sync Aktif");

        const docRef = doc(db, "aiko_workspaces", uid);
        unsubscribeSnapshot = onSnapshot(
          docRef,
          (snap) => {
            if (skipNextSnapshotRef.current) {
              skipNextSnapshotRef.current = false;
              return;
            }
            if (snap.exists()) {
              const remote = snap.data();
              setData((prev) => {
                if ((remote.updatedAt || 0) >= (prev.updatedAt || 0)) {
                  const merged = { ...getDefaultData(), ...remote };
                  try {
                    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged));
                  } catch (e) {}
                  writeIndexedDB(merged);
                  return merged;
                }
                return prev;
              });
            } else {
              // Seed initial data once on cloud
              setData((current) => {
                setDoc(docRef, { ...current, updatedAt: Date.now() }, { merge: true }).catch(() => {});
                return current;
              });
            }
          },
          () => {
            setSyncNotice("Cadangan Lokal");
          }
        );
      });

      signInAnonymously(auth).catch(() => {
        setCloudReady(true);
        setSyncNotice("Cadangan Lokal");
      });
    } catch (e) {
      setSyncNotice("Cadangan Lokal");
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      if (typeof unsubscribeSnapshot === "function") unsubscribeSnapshot();
      if (typeof unsubscribeAuth === "function") unsubscribeAuth();
    };
  }, []);

  // ==========================================
  // 5. ALARM & POMODORO TIMER ENGINE
  // ==========================================
  const playAlarm = () => {
    if (customAlarmUrl) {
      try {
        if (!audioRef.current) audioRef.current = new Audio();
        audioRef.current.src = customAlarmUrl;
        audioRef.current.play().catch(() => {});
        return;
      } catch (e) {}
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.12, ctx.currentTime + idx * 0.16);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.16 + 0.32);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.16);
        osc.stop(ctx.currentTime + idx * 0.16 + 0.34);
      });
    } catch (e) {}
  };

  const handleAlarmFileUpload = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setCustomAlarmUrl(url);
    setCustomAlarmName(file.name);
    notify(`Alarm "${file.name}" dipilih`);
  };

  const startPhase = (targetPhase) => {
    if (pomoRunning && phaseStartRef.current.time) {
      const elapsedMin = Math.max(1, Math.round(Math.abs(pomoSeconds - phaseStartRef.current.sec) / 60));
      setPomoLogs((prev) => [
        ...prev,
        {
          phase: pomoPhase === "study" ? "Belajar" : "Istirahat",
          start: phaseStartRef.current.time,
          end: nowHHMM(),
          minutes: elapsedMin
        }
      ]);
    }
    const nextSec = pomoMode === "classic" ? (targetPhase === "study" ? 25 * 60 : 5 * 60) : 0;
    setPomoPhase(targetPhase);
    setPomoSeconds(nextSec);
    setPomoRunning(true);
    phaseStartRef.current = { time: nowHHMM(), sec: nextSec };
    nextRandomAlarmRef.current = (30 + Math.floor(Math.random() * 61)) * 60;
  };

  useEffect(() => {
    if (!pomoRunning) return;
    const timer = setInterval(() => {
      if (pomoMode === "classic") {
        setPomoSeconds((prev) => {
          if (prev > 1) return prev - 1;
          playAlarm();
          const nextPhase = pomoPhase === "study" ? "break" : "study";
          if (phaseStartRef.current.time) {
            const elapsedMin = Math.max(1, Math.round(Math.abs(prev - phaseStartRef.current.sec) / 60));
            setPomoLogs((logs) => [
              ...logs,
              {
                phase: pomoPhase === "study" ? "Belajar" : "Istirahat",
                start: phaseStartRef.current.time,
                end: nowHHMM(),
                minutes: elapsedMin
              }
            ]);
          }
          const nextSec = nextPhase === "study" ? 25 * 60 : 5 * 60;
          setPomoPhase(nextPhase);
          phaseStartRef.current = { time: nowHHMM(), sec: nextSec };
          return nextSec;
        });
      } else {
        setPomoSeconds((prev) => {
          const next = prev + 1;
          if (pomoPhase === "study" && next >= nextRandomAlarmRef.current) {
            playAlarm();
            setPomoRunning(false);
            setShowBreakPrompt(true);
          }
          return next;
        });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [pomoRunning, pomoMode, pomoPhase]);

  const chooseRandomBreak = (mins) => {
    setShowBreakPrompt(false);
    if (phaseStartRef.current.time) {
      const elapsedMin = Math.max(1, Math.round(Math.abs(pomoSeconds - phaseStartRef.current.sec) / 60));
      setPomoLogs((prev) => [
        ...prev,
        { phase: "Belajar", start: phaseStartRef.current.time, end: nowHHMM(), minutes: elapsedMin }
      ]);
    }
    setPomoMode("classic");
    setPomoPhase("break");
    const sec = mins * 60;
    setPomoSeconds(sec);
    phaseStartRef.current = { time: nowHHMM(), sec };
    setPomoRunning(true);
  };

  const keepStudyingAfterRandomAlarm = () => {
    setShowBreakPrompt(false);
    nextRandomAlarmRef.current = pomoSeconds + (30 + Math.floor(Math.random() * 61)) * 60;
    setPomoRunning(true);
  };

  const addPomoLogNote = () => {
    const clean = (pomoNoteInput || "").trim();
    if (!clean) return;
    const entry = `${nowHHMM()} — ${clean}`;
    if (pomoPhase === "study") {
      setStudyNotes((prev) => [...prev, entry]);
    } else {
      setBreakNotes((prev) => [...prev, entry]);
    }
    setPomoNoteInput("");
    notify("Catatan ditambahkan ke Log Activity");
  };

  const finishPomodoroSession = () => {
    setPomoRunning(false);
    const updatedLogs = [...pomoLogs];
    if (phaseStartRef.current.time) {
      const elapsedMin = Math.max(1, Math.round(Math.abs(pomoSeconds - phaseStartRef.current.sec) / 60));
      updatedLogs.push({
        phase: pomoPhase === "study" ? "Belajar" : "Istirahat",
        start: phaseStartRef.current.time,
        end: nowHHMM(),
        minutes: elapsedMin
      });
      setPomoLogs(updatedLogs);
    }

    const studyMinutes = updatedLogs.filter((l) => l.phase === "Belajar").reduce((a, b) => a + b.minutes, 0);
    const breakMinutes = updatedLogs.filter((l) => l.phase === "Istirahat").reduce((a, b) => a + b.minutes, 0);

    setPomoDraftReport({
      id: "pr" + Date.now(),
      date: todayISO(),
      studyMinutes,
      breakMinutes,
      sessionsCount: updatedLogs.length || 1,
      sessionLogs: updatedLogs,
      completedItems: "",
      appreciation: "Luar biasa Aiko, kamu sudah menyelesaikan sesi fokus hari ini!",
      reward: "",
      studyNotes: [...studyNotes],
      breakNotes: [...breakNotes]
    });
    setPomoStep("report-form");
  };

  const savePomodoroReport = () => {
    if (!pomoDraftReport) return;
    const reportToSave = { ...pomoDraftReport };
    persistAll({
      ...data,
      pomodoroReports: [reportToSave, ...data.pomodoroReports]
    });
    setPomoDraftReport(reportToSave);
    setPomoStep("report-preview");
    notify("Laporan Pomodoro tersimpan!");
  };

  const resetPomodoroTimer = () => {
    setPomoRunning(false);
    setPomoMode("classic");
    setPomoPhase("study");
    setPomoSeconds(25 * 60);
    setPomoLogs([]);
    setStudyNotes([]);
    setBreakNotes([]);
    setPomoNoteInput("");
    setPomoDraftReport(null);
    setPomoStep("timer");
  };

  // ==========================================
  // 6. TASK & CATEGORY HANDLERS
  // ==========================================
  const handleAddTaskCategory = () => {
    const clean = (newTaskCat || "").trim();
    if (!clean) return;
    if (!data.taskCategories.includes(clean)) {
      persistAll({ ...data, taskCategories: [...data.taskCategories, clean] });
      setTaskCategory(clean);
      setNewTaskCat("");
      notify(`Kategori "${clean}" ditambahkan`);
    }
  };

  const handleAddTask = (e) => {
    e.preventDefault();
    const clean = (taskTitle || "").trim();
    if (!clean) return;
    const newTask = {
      id: "t" + Date.now(),
      title: clean,
      category: taskCategory || data.taskCategories[0] || "Umum",
      deadline: taskDeadline || todayISO(),
      important: Boolean(taskImportant),
      urgent: Boolean(taskUrgent),
      done: false,
      completedAt: ""
    };
    persistAll({ ...data, tasks: [newTask, ...data.tasks] });
    setTaskTitle("");
    setTaskImportant(false);
    setTaskUrgent(false);
    notify("Tugas baru ditambahkan");
  };

  const toggleTaskDone = (id) => {
    const nextTasks = data.tasks.map((t) =>
      t.id === id ? { ...t, done: !t.done, completedAt: !t.done ? todayISO() : "" } : t
    );
    persistAll({ ...data, tasks: nextTasks });
  };

  const deleteTask = (id) => {
    persistAll({ ...data, tasks: data.tasks.filter((t) => t.id !== id) });
    notify("Tugas dihapus");
  };

  const startEditTask = (t) => {
    setEditingTaskId(t.id);
    setEditTaskDraft({ ...t });
  };

  const saveEditTask = () => {
    if (!editTaskDraft || !editTaskDraft.title.trim()) return;
    persistAll({
      ...data,
      tasks: data.tasks.map((t) => (t.id === editingTaskId ? { ...t, ...editTaskDraft, title: editTaskDraft.title.trim() } : t))
    });
    setEditingTaskId(null);
    setEditTaskDraft(null);
    notify("Tugas diperbarui");
  };

  const handleMatrixDrop = (important, urgent) => {
    if (!draggedTaskId) return;
    const nextTasks = data.tasks.map((t) =>
      t.id === draggedTaskId ? { ...t, important, urgent } : t
    );
    setDraggedTaskId(null);
    persistAll({ ...data, tasks: nextTasks });
    notify("Kuadran prioritas tugas diperbarui");
  };

  // ==========================================
  // 7. MoM & SHORTCUT HANDLERS
  // ==========================================
  const openCreateMom = () => {
    setEditingMomId(null);
    setMomDraft({
      type: "Meeting Organisasi/Kerja",
      title: "",
      date: todayISO(),
      agenda: "",
      discussion: "",
      decision: "",
      todoTitle: "",
      todoType: "Action Item",
      todoCategory: data.taskCategories[0] || "Kuliah",
      todoDeadline: todayISO(),
      todoImportant: true,
      todoUrgent: false
    });
    setMomFormOpen(true);
  };

  const openEditMom = (m) => {
    setEditingMomId(m.id);
    setMomDraft({ ...m });
    setMomFormOpen(true);
  };

  const saveMom = () => {
    if (!momDraft.title.trim()) return;
    let nextMoms;
    if (editingMomId) {
      nextMoms = data.moms.map((m) => (m.id === editingMomId ? { ...m, ...momDraft } : m));
    } else {
      nextMoms = [{ id: "m" + Date.now(), ...momDraft }, ...data.moms];
    }

    let nextTasks = [...data.tasks];
    if (momDraft.todoTitle && momDraft.todoTitle.trim()) {
      nextTasks = [
        {
          id: "t" + Date.now(),
          title: momDraft.todoTitle.trim(),
          category: momDraft.todoCategory || data.taskCategories[0] || "Umum",
          deadline: momDraft.todoDeadline || todayISO(),
          important: Boolean(momDraft.todoImportant),
          urgent: Boolean(momDraft.todoUrgent),
          done: false,
          completedAt: ""
        },
        ...nextTasks
      ];
    }

    persistAll({ ...data, moms: nextMoms, tasks: nextTasks });
    setMomFormOpen(false);
    setEditingMomId(null);
    notify("Notulensi tersimpan");
  };

  const handleAddShortcut = (e) => {
    e.preventDefault();
    if (!scName.trim() || !scLink.trim()) return;
    let formattedUrl = scLink.trim();
    if (!/^https?:\/\//i.test(formattedUrl)) formattedUrl = "https://" + formattedUrl;
    persistAll({
      ...data,
      shortcuts: [
        ...data.shortcuts,
        { id: "s" + Date.now(), category: scCategory || data.taskCategories[0] || "Umum", name: scName.trim(), link: formattedUrl }
      ]
    });
    setScName("");
    setScLink("");
    notify("Shortcut ditambahkan");
  };

  const saveEditShortcut = () => {
    if (!editShortcutDraft || !editShortcutDraft.name.trim() || !editShortcutDraft.link.trim()) return;
    let formattedUrl = editShortcutDraft.link.trim();
    if (!/^https?:\/\//i.test(formattedUrl)) formattedUrl = "https://" + formattedUrl;
    persistAll({
      ...data,
      shortcuts: data.shortcuts.map((s) =>
        s.id === editingShortcutId ? { ...s, ...editShortcutDraft, name: editShortcutDraft.name.trim(), link: formattedUrl } : s
      )
    });
    setEditingShortcutId(null);
    setEditShortcutDraft(null);
    notify("Shortcut diperbarui");
  };

  // ==========================================
  // 8. HABITS & DREAM HANDLERS
  // ==========================================
  const getHabitDraftForDate = (habit, dateStr) => {
    const key = `${habit.id}__${dateStr}`;
    if (habitDrafts[key]) return habitDrafts[key];
    const existing = data.habitLogs?.[habit.id]?.[dateStr];
    return {
      selections: existing?.selections ? existing.selections.map((x) => ({ ...x })) : [],
      note: existing?.note || ""
    };
  };

  const setHabitDraftForDate = (habitId, dateStr, nextDraft) => {
    setHabitDrafts((prev) => ({ ...prev, [`${habitId}__${dateStr}`]: nextDraft }));
  };

  const toggleHighlightSelection = (habit, dateStr, hl) => {
    const cur = getHabitDraftForDate(habit, dateStr);
    const exists = cur.selections.some((s) => s.highlightId === hl.id);
    const nextSel = exists
      ? cur.selections.filter((s) => s.highlightId !== hl.id)
      : [...cur.selections, { highlightId: hl.id, label: hl.label, color: hl.color, percent: 100 }];
    setHabitDraftForDate(habit.id, dateStr, { ...cur, selections: nextSel });
  };

  const setHighlightPercent = (habit, dateStr, hl, pct) => {
    const cur = getHabitDraftForDate(habit, dateStr);
    const exists = cur.selections.some((s) => s.highlightId === hl.id);
    const nextSel = exists
      ? cur.selections.map((s) => (s.highlightId === hl.id ? { ...s, percent: pct } : s))
      : [...cur.selections, { highlightId: hl.id, label: hl.label, color: hl.color, percent: pct }];
    setHabitDraftForDate(habit.id, dateStr, { ...cur, selections: nextSel });
  };

  const saveHabitLog = (habit, dateStr) => {
    const cur = getHabitDraftForDate(habit, dateStr);
    const sorted = [...cur.selections].sort((a, b) => (b.percent || 0) - (a.percent || 0));
    const nextLogs = {
      ...(data.habitLogs || {}),
      [habit.id]: {
        ...((data.habitLogs && data.habitLogs[habit.id]) || {}),
        [dateStr]: {
          selections: sorted,
          note: (cur.note || "").trim()
        }
      }
    };
    persistAll({ ...data, habitLogs: nextLogs });
    notify(`Habit "${habit.name}" tersimpan`);
  };

  const handleAddHabitCategory = () => {
    const clean = (newHabitCatInput || "").trim();
    if (!clean) return;
    if (!data.habitCategories.includes(clean)) {
      persistAll({ ...data, habitCategories: [...data.habitCategories, clean] });
      setNewHabitCat(clean);
      setNewHabitCatInput("");
      notify(`Kategori habit "${clean}" ditambahkan`);
    }
  };

  const handleAddHabit = (e) => {
    e.preventDefault();
    const clean = (newHabitName || "").trim();
    if (!clean) return;
    const validHl = newHighlights
      .map((h, i) => ({ id: "hl" + Date.now() + "_" + i, label: (h.label || "").trim(), color: h.color || "#3b82f6" }))
      .filter((h) => h.label.length > 0);
    if (!validHl.length) return;

    const created = {
      id: "h" + Date.now(),
      name: clean,
      category: newHabitCat || data.habitCategories[0] || "Umum",
      highlights: validHl
    };
    const nextHabits = [...data.habits, created];
    persistAll({ ...data, habits: nextHabits });
    if (!reportHabitId) setReportHabitId(created.id);
    setNewHabitName("");
    notify("Habit baru ditambahkan");
  };

  const saveEditHabit = () => {
    if (!editHabitDraft || !editHabitDraft.name.trim()) return;
    const validHl = (editHabitDraft.highlights || [])
      .map((h, i) => ({ id: h.id || "hl" + Date.now() + "_" + i, label: (h.label || "").trim(), color: h.color || "#3b82f6" }))
      .filter((h) => h.label.length > 0);
    if (!validHl.length) return;

    persistAll({
      ...data,
      habits: data.habits.map((h) =>
        h.id === editingHabitId ? { ...h, ...editHabitDraft, name: editHabitDraft.name.trim(), highlights: validHl } : h
      )
    });
    setEditingHabitId(null);
    setEditHabitDraft(null);
    notify("Habit diperbarui");
  };

  const toggleCalendarDay = (habitId, iso) => {
    const hb = data.habits.find((x) => x.id === habitId);
    if (!hb) return;
    const curMap = { ...((data.habitLogs && data.habitLogs[habitId]) || {}) };
    const existing = curMap[iso];
    if (existing && existing.selections && existing.selections.length > 0) {
      delete curMap[iso];
    } else {
      const firstHl = hb.highlights[0] || { id: "default", label: "Selesai", color: "#1e3a8a" };
      curMap[iso] = {
        selections: [{ highlightId: firstHl.id, label: firstHl.label, color: firstHl.color, percent: 100 }],
        note: existing?.note || ""
      };
    }
    persistAll({
      ...data,
      habitLogs: { ...(data.habitLogs || {}), [habitId]: curMap }
    });
  };

  const computeStreak = () => {
    let streak = 0;
    const datesWithLog = new Set();
    Object.values(data.habitLogs || {}).forEach((byDate) => {
      Object.entries(byDate || {}).forEach(([dStr, log]) => {
        if (log && log.selections && log.selections.length > 0) datesWithLog.add(dStr);
      });
    });
    const cursor = new Date();
    while (true) {
      const iso = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}-${String(cursor.getDate()).padStart(2, "0")}`;
      if (datesWithLog.has(iso)) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  };

  const openCreateDream = () => {
    setEditingDreamId(null);
    setDreamDraft({ title: "", challengeRating: 4, desireRating: 5, readiness: 50, notes: "", steps: "" });
    setDreamFormOpen(true);
  };

  const openEditDream = (d) => {
    setEditingDreamId(d.id);
    setDreamDraft({ ...d });
    setDreamFormOpen(true);
  };

  const saveDream = () => {
    if (!dreamDraft.title.trim()) return;
    const clean = {
      ...dreamDraft,
      title: dreamDraft.title.trim(),
      readiness: Math.max(0, Math.min(100, Number(dreamDraft.readiness) || 0))
    };
    const nextDreams = editingDreamId
      ? data.dreams.map((d) => (d.id === editingDreamId ? { ...d, ...clean } : d))
      : [{ id: "d" + Date.now(), ...clean }, ...data.dreams];
    persistAll({ ...data, dreams: nextDreams });
    setDreamFormOpen(false);
    setEditingDreamId(null);
    notify("Target impian tersimpan");
  };

  // ==========================================
  // 9. NAVIGATION & RENDER HELPERS
  // ==========================================
  const goToView = (view) => {
    setActiveView(view);
    setMomFormOpen(false);
    setDreamFormOpen(false);
    setMobileMenuOpen(false);
  };

  const navBtnClass = (view) =>
    `w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition ${
      activeView === view
        ? "bg-[#FACC15] text-[#1E3A8A] font-extrabold shadow-sm"
        : "text-blue-100 hover:bg-blue-800/70 font-medium"
    }`;

  const renderStars = (val) => {
    const n = Math.max(0, Math.min(5, Number(val) || 0));
    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={`w-4 h-4 ${i <= n ? "fill-[#FACC15] text-[#FACC15]" : "text-slate-300"}`}
          />
        ))}
      </div>
    );
  };

  const renderStarPicker = (val, onPick) => (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          onClick={() => onPick(i)}
          className="p-0.5 transition hover:scale-110"
          aria-label={`Pilih ${i} bintang`}
        >
          <Star
            className={`w-6 h-6 ${i <= Number(val || 0) ? "fill-[#FACC15] text-[#FACC15]" : "text-slate-300"}`}
          />
        </button>
      ))}
    </div>
  );

  // ==========================================
  // 10. PAGE RENDERERS
  // ==========================================
  const renderDaily = () => {
    const urgentNow = data.tasks.filter((t) => !t.done && daysUntil(t.deadline) <= 1);
    const waiting = data.tasks.filter((t) => !t.done && daysUntil(t.deadline) > 1);
    const finished = data.tasks.filter((t) => t.done);

    const TaskRow = ({ t }) => (
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
        <label className="flex items-start sm:items-center gap-3 cursor-pointer min-w-0 flex-1">
          <input
            type="checkbox"
            checked={Boolean(t.done)}
            onChange={() => toggleTaskDone(t.id)}
            className="mt-1 sm:mt-0 w-4 h-4 accent-[#1E3A8A]"
          />
          <div className="min-w-0">
            <div className="font-bold text-slate-800 text-sm">{t.title}</div>
            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 mt-0.5">
              <span>{t.category} • {formatDateDDMMYYYY(t.deadline)}</span>
              {t.important && <span className="px-2 py-0.5 rounded bg-blue-100 text-[#1E3A8A] font-semibold text-[11px]">Penting</span>}
              {t.urgent && <span className="px-2 py-0.5 rounded bg-yellow-200 text-amber-900 font-semibold text-[11px]">Mendesak</span>}
            </div>
          </div>
        </label>
        <button
          type="button"
          onClick={() => deleteTask(t.id)}
          className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100"
        >
          Hapus
        </button>
      </div>
    );

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-extrabold text-[#1E3A8A]">Daftar Harian</h2>
          <p className="text-sm text-slate-500">Prioritaskan deadline Hari H / H-1, pantau antrean tugas, dan tinjau tugas selesai.</p>
        </div>

        <section className="bg-white rounded-2xl p-5 shadow-sm border border-red-200 space-y-3">
          <h3 className="font-extrabold text-red-600 text-base">Selesaikan Sekarang!!! (H-1 / Hari H Deadline)</h3>
          <div className="space-y-2">
            {urgentNow.length ? urgentNow.map((t) => <TaskRow key={t.id} t={t} />) : (
              <p className="text-xs text-slate-400">Tidak ada tugas mendesak H-1 atau Hari H saat ini.</p>
            )}
          </div>
        </section>

        <section className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-3">
          <h3 className="font-extrabold text-[#1E3A8A] text-base">Tugas yang Sedang Menanti</h3>
          <div className="space-y-2">
            {waiting.length ? waiting.map((t) => <TaskRow key={t.id} t={t} />) : (
              <p className="text-xs text-slate-400">Belum ada tugas menanti.</p>
            )}
          </div>
        </section>

        <section className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-3">
          <h3 className="font-extrabold text-emerald-700 text-base">Tugas Selesai</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-bold">Nama Tugas</th>
                  <th className="py-2 px-3 font-bold">Kategori</th>
                  <th className="py-2 px-3 font-bold">Tanggal Selesai</th>
                  <th className="py-2 pl-3 font-bold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {finished.length ? (
                  finished.map((t) => (
                    <tr key={t.id}>
                      <td className="py-2.5 pr-3 font-semibold text-slate-700">{t.title}</td>
                      <td className="py-2.5 px-3 text-slate-600">{t.category}</td>
                      <td className="py-2.5 px-3 text-emerald-700 font-semibold">{formatDateDDMMYYYY(t.completedAt || todayISO())}</td>
                      <td className="py-2.5 pl-3 text-right space-x-2">
                        <button type="button" onClick={() => toggleTaskDone(t.id)} className="px-2.5 py-1 rounded bg-blue-50 text-[#1E3A8A] font-bold">Buka Lagi</button>
                        <button type="button" onClick={() => deleteTask(t.id)} className="px-2.5 py-1 rounded bg-red-50 text-red-600 font-bold">Hapus</button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="py-3 text-slate-400">Belum ada tugas yang diselesaikan.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  };

  const renderManageTasks = () => {
    const activeByCategory = data.taskCategories
      .map((cat) => ({ cat, items: data.tasks.filter((t) => !t.done && t.category === cat) }))
      .filter((g) => g.items.length > 0);

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-extrabold text-[#1E3A8A]">Kelola Data Tugas</h2>
          <p className="text-sm text-slate-500">Tambah tugas baru, atur kategori &amp; deadline, lalu kelola tugas aktif per kategori.</p>
        </div>

        <form onSubmit={handleAddTask} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <StylusBox
                label="Nama Tugas"
                value={taskTitle}
                onChange={setTaskTitle}
                placeholder="Tulis nama tugas baru..."
                rows={2}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Pilih Kategori</label>
              <select
                value={taskCategory}
                onChange={(e) => setTaskCategory(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white"
              >
                {data.taskCategories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Atur Deadline</label>
              <input
                type="date"
                value={taskDeadline}
                onChange={(e) => setTaskDeadline(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newTaskCat}
                onChange={(e) => setNewTaskCat(e.target.value)}
                placeholder="Kategori baru..."
                className="flex-1 min-w-0 border border-slate-300 rounded-xl px-3 py-2.5 text-sm"
              />
              <button
                type="button"
                onClick={handleAddTaskCategory}
                className="px-4 py-2.5 rounded-xl bg-blue-50 text-[#1E3A8A] border border-blue-200 font-bold text-xs shrink-0"
              >
                + Kategori
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
            <div className="flex items-center gap-5 text-sm font-semibold text-slate-700">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={taskImportant} onChange={(e) => setTaskImportant(e.target.checked)} className="w-4 h-4 accent-[#1E3A8A]" />
                <span>Penting</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={taskUrgent} onChange={(e) => setTaskUrgent(e.target.checked)} className="w-4 h-4 accent-[#1E3A8A]" />
                <span>Mendesak</span>
              </label>
            </div>
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#1E3A8A] text-white font-bold text-sm hover:bg-blue-900 shadow-sm">
              + Tambah Tugas
            </button>
          </div>
        </form>

        {editingTaskId && editTaskDraft && (
          <div className="bg-blue-50/70 border-2 border-[#1E3A8A] rounded-2xl p-5 space-y-3">
            <div className="font-extrabold text-[#1E3A8A] text-sm">Edit Tugas</div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                value={editTaskDraft.title}
                onChange={(e) => setEditTaskDraft({ ...editTaskDraft, title: e.target.value })}
                className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
              />
              <select
                value={editTaskDraft.category}
                onChange={(e) => setEditTaskDraft({ ...editTaskDraft, category: e.target.value })}
                className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
              >
                {data.taskCategories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input
                type="date"
                value={editTaskDraft.deadline}
                onChange={(e) => setEditTaskDraft({ ...editTaskDraft, deadline: e.target.value })}
                className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-4 text-xs font-bold text-slate-700">
                <label className="inline-flex items-center gap-1.5">
                  <input type="checkbox" checked={Boolean(editTaskDraft.important)} onChange={(e) => setEditTaskDraft({ ...editTaskDraft, important: e.target.checked })} />
                  <span>Penting</span>
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input type="checkbox" checked={Boolean(editTaskDraft.urgent)} onChange={(e) => setEditTaskDraft({ ...editTaskDraft, urgent: e.target.checked })} />
                  <span>Mendesak</span>
                </label>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => { setEditingTaskId(null); setEditTaskDraft(null); }} className="px-3.5 py-1.5 rounded-lg bg-white text-slate-700 font-bold text-xs">Batal</button>
                <button type="button" onClick={saveEditTask} className="px-4 py-1.5 rounded-lg bg-[#1E3A8A] text-white font-bold text-xs">Simpan</button>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-4">
          {activeByCategory.length ? (
            activeByCategory.map((group) => (
              <section key={group.cat} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-3">
                <h3 className="font-extrabold text-[#1E3A8A] text-sm uppercase tracking-wide">{group.cat}</h3>
                <div className="space-y-2">
                  {group.items.map((t) => (
                    <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <label className="flex items-center gap-3 cursor-pointer min-w-0 flex-1">
                        <input type="checkbox" checked={Boolean(t.done)} onChange={() => toggleTaskDone(t.id)} className="w-4 h-4 accent-[#1E3A8A]" />
                        <div className="min-w-0">
                          <div className="font-bold text-slate-800 text-sm">{t.title}</div>
                          <div className="text-xs text-slate-500 flex flex-wrap gap-2 mt-0.5">
                            <span>{t.category} • {formatDateDDMMYYYY(t.deadline)}</span>
                            {t.important && <span className="px-2 rounded bg-blue-100 text-[#1E3A8A] font-semibold text-[11px]">Penting</span>}
                            {t.urgent && <span className="px-2 rounded bg-yellow-200 text-amber-900 font-semibold text-[11px]">Mendesak</span>}
                          </div>
                        </div>
                      </label>
                      <div className="flex items-center gap-1.5">
                        <button type="button" onClick={() => startEditTask(t)} className="px-3 py-1 rounded-lg bg-blue-50 text-[#1E3A8A] text-xs font-bold hover:bg-blue-100">Edit</button>
                        <button type="button" onClick={() => deleteTask(t.id)} className="px-3 py-1 rounded-lg bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100">Hapus</button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))
          ) : (
            <div className="bg-white rounded-2xl p-6 text-center text-sm text-slate-400 border border-slate-200">Belum ada tugas aktif.</div>
          )}
        </div>
      </div>
    );
  };

  const renderMatrix = () => {
    const quadrants = [
      { title: "Lakukan Sekarang", sub: "Penting & Mendesak", imp: true, urg: true, cls: "border-red-300 bg-red-50/40" },
      { title: "Jadwalkan", sub: "Penting, Tidak Mendesak", imp: true, urg: false, cls: "border-blue-300 bg-blue-50/40" },
      { title: "Delegasikan", sub: "Tidak Penting, Mendesak", imp: false, urg: true, cls: "border-yellow-300 bg-yellow-50/40" },
      { title: "Nanti / Eliminasi", sub: "Tidak Penting & Tidak Mendesak", imp: false, urg: false, cls: "border-slate-300 bg-slate-50" }
    ];

    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-2xl font-extrabold text-[#1E3A8A]">Matrix Priority</h2>
          <p className="text-sm text-slate-500">Seret kartu tugas antar kuadran untuk otomatis memperbarui status Penting &amp; Mendesak.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {quadrants.map((q) => {
            const list = data.tasks.filter((t) => !t.done && Boolean(t.important) === q.imp && Boolean(t.urgent) === q.urg);
            return (
              <div
                key={q.title}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleMatrixDrop(q.imp, q.urg)}
                className={`rounded-2xl p-4 border-2 border-dashed ${q.cls} min-h-[210px] space-y-2.5`}
              >
                <div>
                  <h3 className="font-extrabold text-slate-800 text-base">{q.title}</h3>
                  <p className="text-xs text-slate-500">{q.sub}</p>
                </div>
                <div className="space-y-2">
                  {list.map((t) => (
                    <div
                      key={t.id}
                      draggable
                      onDragStart={() => setDraggedTaskId(t.id)}
                      className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing"
                    >
                      <span className="text-sm font-semibold text-slate-800">{t.title}</span>
                      <input type="checkbox" checked={Boolean(t.done)} onChange={() => toggleTaskDone(t.id)} className="w-4 h-4 accent-[#1E3A8A]" />
                    </div>
                  ))}
                  {!list.length && <p className="text-xs text-slate-400 text-center py-4">Drop kartu tugas di sini</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderTimeline = () => (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[#1E3A8A]">Timeline Kategori</h2>
          <p className="text-sm text-slate-500">Urutan tugas &amp; deadline per kategori dengan penanda prioritas.</p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FACC15] text-[#1E3A8A] font-extrabold text-xs shadow-sm"
        >
          <Printer className="w-4 h-4" /> Cetak / Ekspor PDF
        </button>
      </div>

      <div className="space-y-4">
        {data.taskCategories.map((cat) => {
          const items = data.tasks
            .filter((t) => !t.done && t.category === cat)
            .sort((a, b) => (a.deadline || "").localeCompare(b.deadline || ""));
          if (!items.length) return null;
          return (
            <section key={cat} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-3">
              <h3 className="font-extrabold text-[#1E3A8A] text-base uppercase tracking-wide">{cat}</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-bold">Tugas</th>
                      <th className="py-2 px-3 font-bold">Tanggal Deadline</th>
                      <th className="py-2 pl-3 font-bold">Priority Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((t) => {
                      const d = daysUntil(t.deadline);
                      const urgentFlag = d <= 1;
                      const label = d < 0 ? `Terlewat ${Math.abs(d)} hari` : d === 0 ? "Hari H deadline" : `H-${d} deadline`;
                      return (
                        <tr key={t.id}>
                          <td className="py-2.5 pr-3 font-semibold text-slate-800">{t.title}</td>
                          <td className="py-2.5 px-3 text-slate-700">{formatDateDDMMYYYY(t.deadline)}</td>
                          <td className={`py-2.5 pl-3 font-bold ${urgentFlag ? "text-red-600" : "text-[#1E3A8A]"}`}>{label}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );

  const renderNotulensi = () => {
    if (momFormOpen) {
      return (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-extrabold text-[#1E3A8A]">
              {editingMomId ? "Edit Notulensi (MoM)" : "Buat Notulensi (MoM)"}
            </h2>
            <button
              type="button"
              onClick={() => { setMomFormOpen(false); setEditingMomId(null); }}
              className="px-3.5 py-2 rounded-xl bg-slate-200 text-slate-700 font-bold text-xs"
            >
              ← Kembali
            </button>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Jenis Notulen</label>
                <select
                  value={momDraft.type}
                  onChange={(e) => setMomDraft({ ...momDraft, type: e.target.value })}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white"
                >
                  <option value="Meeting Organisasi/Kerja">Meeting Organisasi/Kerja</option>
                  <option value="Personal Notulensi">Personal Notulensi</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Judul Notulensi</label>
                <input
                  type="text"
                  value={momDraft.title}
                  onChange={(e) => setMomDraft({ ...momDraft, title: e.target.value })}
                  placeholder="Judul rapat atau notulensi..."
                  className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Rapat / Notulen</label>
                <input
                  type="date"
                  value={momDraft.date}
                  onChange={(e) => setMomDraft({ ...momDraft, date: e.target.value })}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white"
                />
              </div>
            </div>

            <StylusBox
              label="Daftar Agenda yang Dilakukan"
              value={momDraft.agenda}
              onChange={(val) => setMomDraft({ ...momDraft, agenda: val })}
              placeholder="Tuliskan daftar agenda..."
              rows={2}
            />

            <StylusBox
              label="Isi Pembahasan"
              value={momDraft.discussion}
              onChange={(val) => setMomDraft({ ...momDraft, discussion: val })}
              placeholder="Tuliskan ringkasan pembahasan..."
              rows={3}
            />

            <StylusBox
              label="Keputusan Bahasan"
              value={momDraft.decision}
              onChange={(val) => setMomDraft({ ...momDraft, decision: val })}
              placeholder="Tuliskan keputusan / kesepakatan..."
              rows={2}
            />

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <StylusBox
                label="To-Do List / Action Item (Otomatis masuk ke Daftar Tugas jika diisi)"
                value={momDraft.todoTitle}
                onChange={(val) => setMomDraft({ ...momDraft, todoTitle: val })}
                placeholder="Nama tugas / action item..."
                rows={2}
              />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <select
                  value={momDraft.todoCategory}
                  onChange={(e) => setMomDraft({ ...momDraft, todoCategory: e.target.value })}
                  className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
                >
                  {data.taskCategories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input
                  type="date"
                  value={momDraft.todoDeadline}
                  onChange={(e) => setMomDraft({ ...momDraft, todoDeadline: e.target.value })}
                  className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
                />
                <div className="flex items-center gap-4 text-xs font-bold text-slate-700">
                  <label className="inline-flex items-center gap-1.5">
                    <input type="checkbox" checked={Boolean(momDraft.todoImportant)} onChange={(e) => setMomDraft({ ...momDraft, todoImportant: e.target.checked })} />
                    <span>Penting</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    <input type="checkbox" checked={Boolean(momDraft.todoUrgent)} onChange={(e) => setMomDraft({ ...momDraft, todoUrgent: e.target.checked })} />
                    <span>Mendesak</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => { setMomFormOpen(false); setEditingMomId(null); }} className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm">Batal</button>
              <button type="button" onClick={saveMom} className="px-5 py-2.5 rounded-xl bg-[#1E3A8A] text-white font-bold text-sm hover:bg-blue-900">Simpan Notulensi</button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold text-[#1E3A8A]">Notulensi (MoM)</h2>
            <p className="text-sm text-slate-500">Daftar arsip catatan rapat dan notulensi personal.</p>
          </div>
          <button
            type="button"
            onClick={openCreateMom}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1E3A8A] text-white font-bold text-sm hover:bg-blue-900 shadow-sm"
          >
            <Plus className="w-4 h-4" /> Buat MoM
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.moms.map((m) => (
            <div key={m.id} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-2.5">
              <div className="text-[11px] font-bold text-[#1E3A8A] uppercase">{m.type} • {formatDateDDMMYYYY(m.date)}</div>
              <h3 className="font-extrabold text-slate-800 text-base">{m.title}</h3>
              <p className="text-xs text-slate-600 whitespace-pre-line line-clamp-2">{m.discussion || m.agenda || "-"}</p>
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() =>
                    setModalContent({
                      title: m.title,
                      body: (
                        <div className="space-y-3 text-xs">
                          <div className="text-slate-500 font-semibold">{m.type} • {formatDateDDMMYYYY(m.date)}</div>
                          <div><strong className="text-[#1E3A8A] block mb-1">Agenda:</strong><p className="whitespace-pre-wrap">{m.agenda || "-"}</p></div>
                          <div><strong className="text-[#1E3A8A] block mb-1">Pembahasan:</strong><p className="whitespace-pre-wrap">{m.discussion || "-"}</p></div>
                          <div><strong className="text-[#1E3A8A] block mb-1">Keputusan:</strong><p className="whitespace-pre-wrap">{m.decision || "-"}</p></div>
                          <div><strong className="text-[#1E3A8A] block mb-1">Action Item:</strong><p>{m.todoTitle || "-"}</p></div>
                        </div>
                      ),
                      onPrint: () => window.print()
                    })
                  }
                  className="px-3 py-1.5 rounded-lg bg-blue-50 text-[#1E3A8A]"
                >
                  Lihat / PDF
                </button>
                <button type="button" onClick={() => openEditMom(m)} className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700">Edit</button>
                <button
                  type="button"
                  onClick={() => {
                    persistAll({ ...data, moms: data.moms.filter((x) => x.id !== m.id) });
                    notify("Notulensi dihapus");
                  }}
                  className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 ml-auto"
                >
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderShortcuts = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-[#1E3A8A]">Shortcut Link</h2>
        <p className="text-sm text-slate-500">Simpan tautan cepat yang dikelompokkan per kategori tugas.</p>
      </div>

      <form onSubmit={handleAddShortcut} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Pilih Kategori</label>
          <select value={scCategory} onChange={(e) => setScCategory(e.target.value)} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white">
            {data.taskCategories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Nama Shortcut</label>
          <input type="text" value={scName} onChange={(e) => setScName(e.target.value)} placeholder="Contoh: Drive Kelas" className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Link</label>
          <input type="text" value={scLink} onChange={(e) => setScLink(e.target.value)} placeholder="https://..." className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm" />
        </div>
        <button type="submit" className="px-4 py-2.5 rounded-xl bg-[#1E3A8A] text-white font-bold text-sm hover:bg-blue-900">+ Simpan</button>
      </form>

      {editingShortcutId && editShortcutDraft && (
        <div className="bg-blue-50/70 border border-[#1E3A8A] rounded-2xl p-4 flex flex-wrap gap-2 items-center">
          <input
            type="text"
            value={editShortcutDraft.name}
            onChange={(e) => setEditShortcutDraft({ ...editShortcutDraft, name: e.target.value })}
            className="flex-1 min-w-[160px] border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
          />
          <input
            type="text"
            value={editShortcutDraft.link}
            onChange={(e) => setEditShortcutDraft({ ...editShortcutDraft, link: e.target.value })}
            className="flex-1 min-w-[200px] border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
          />
          <button type="button" onClick={saveEditShortcut} className="px-4 py-2 rounded-xl bg-[#1E3A8A] text-white font-bold text-xs">Simpan</button>
          <button type="button" onClick={() => { setEditingShortcutId(null); setEditShortcutDraft(null); }} className="px-3 py-2 rounded-xl bg-white text-slate-700 font-bold text-xs">Batal</button>
        </div>
      )}

      <div className="space-y-4">
        {data.taskCategories.map((cat) => {
          const list = data.shortcuts.filter((s) => s.category === cat);
          if (!list.length) return null;
          return (
            <section key={cat} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-3">
              <h3 className="font-extrabold text-[#1E3A8A] text-sm uppercase">{cat}</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-bold">Nama Shortcut</th>
                      <th className="py-2 px-3 font-bold">Link</th>
                      <th className="py-2 pl-3 font-bold text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {list.map((s) => (
                      <tr key={s.id}>
                        <td className="py-2.5 pr-3 font-bold text-slate-800">{s.name}</td>
                        <td className="py-2.5 px-3">
                          <a href={s.link} target="_blank" rel="noopener noreferrer" className="text-[#1E3A8A] underline break-all">{s.link}</a>
                        </td>
                        <td className="py-2.5 pl-3 text-right whitespace-nowrap space-x-1.5">
                          <button
                            type="button"
                            onClick={() => { setEditingShortcutId(s.id); setEditShortcutDraft({ ...s }); }}
                            className="px-2.5 py-1 rounded bg-blue-50 text-[#1E3A8A] font-bold"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              persistAll({ ...data, shortcuts: data.shortcuts.filter((x) => x.id !== s.id) });
                              notify("Shortcut dihapus");
                            }}
                            className="px-2.5 py-1 rounded bg-red-50 text-red-600 font-bold"
                          >
                            Hapus
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );

  const renderPomodoroStudy = () => {
    if (pomoStep === "report-form" && pomoDraftReport) {
      return (
        <div className="max-w-2xl mx-auto bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4">
          <h2 className="text-xl font-extrabold text-[#1E3A8A]">Atur Laporan Belajar</h2>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Hal yang Berhasil Diselesaikan</label>
            <textarea
              rows={3}
              value={pomoDraftReport.completedItems}
              onChange={(e) => setPomoDraftReport({ ...pomoDraftReport, completedItems: e.target.value })}
              placeholder="Tuliskan materi/tugas yang selesai dikerjakan..."
              className="w-full border border-slate-300 rounded-xl p-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Kata-kata Apresiasi untuk Aiko</label>
            <input
              type="text"
              value={pomoDraftReport.appreciation}
              onChange={(e) => setPomoDraftReport({ ...pomoDraftReport, appreciation: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Reward untuk Aiko</label>
            <input
              type="text"
              value={pomoDraftReport.reward}
              onChange={(e) => setPomoDraftReport({ ...pomoDraftReport, reward: e.target.value })}
              placeholder="Contoh: Istirahat santai / camilan favorit..."
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={resetPomodoroTimer} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs">Batal</button>
            <button type="button" onClick={savePomodoroReport} className="px-5 py-2.5 rounded-xl bg-[#1E3A8A] text-white font-bold text-sm">Simpan &amp; Preview</button>
          </div>
        </div>
      );
    }

    if (pomoStep === "report-preview" && pomoDraftReport) {
      return (
        <div className="max-w-2xl mx-auto bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-[#1E3A8A]">Preview Laporan Belajar</h2>
            <button type="button" onClick={resetPomodoroTimer} className="px-3.5 py-1.5 rounded-xl bg-blue-50 text-[#1E3A8A] font-bold text-xs">Sesi Baru</button>
          </div>
          <div className="text-xs text-slate-500">
            {formatDateDDMMYYYY(pomoDraftReport.date)} • Belajar: <strong>{pomoDraftReport.studyMinutes} mnt</strong> • Istirahat: <strong>{pomoDraftReport.breakMinutes} mnt</strong>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 text-sm"><strong className="text-[#1E3A8A]">Selesai Dikerjakan:</strong><p className="mt-1 whitespace-pre-wrap">{pomoDraftReport.completedItems || "-"}</p></div>
          <div className="p-3.5 rounded-xl bg-yellow-50 text-sm"><strong className="text-[#1E3A8A]">Apresiasi:</strong><p className="mt-1">{pomoDraftReport.appreciation || "-"}</p></div>
          <div className="p-3.5 rounded-xl bg-blue-50 text-sm"><strong className="text-[#1E3A8A]">Reward:</strong><p className="mt-1">{pomoDraftReport.reward || "-"}</p></div>
          <div className="flex justify-end">
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1E3A8A] text-white font-bold text-xs">
              <Printer className="w-4 h-4" /> Download / Cetak PDF
            </button>
          </div>
        </div>
      );
    }

    const totalStudyMin = pomoLogs.filter((l) => l.phase === "Belajar").reduce((a, b) => a + b.minutes, 0);
    const totalBreakMin = pomoLogs.filter((l) => l.phase === "Istirahat").reduce((a, b) => a + b.minutes, 0);

    return (
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-2xl font-extrabold text-[#1E3A8A]">Pomodoro Belajar</h2>
            <p className="text-xs text-slate-500">Fokus utama pada hitungan waktu dan log catatan sesi.</p>
          </div>
          <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 text-xs font-bold">
            <button type="button" onClick={() => { setPomoRunning(false); setPomoMode("classic"); setPomoSeconds(pomoPhase === "study" ? 25 * 60 : 5 * 60); }} className={`px-3 py-1.5 rounded-lg ${pomoMode === "classic" ? "bg-[#1E3A8A] text-white" : "text-slate-600"}`}>
              Mode Biasa (25-5)
            </button>
            <button type="button" onClick={() => { setPomoRunning(false); setPomoMode("random"); setPomoSeconds(0); }} className={`px-3 py-1.5 rounded-lg ${pomoMode === "random" ? "bg-[#1E3A8A] text-white" : "text-slate-600"}`}>
              Maju / Random
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 text-center space-y-4">
          <span className={`inline-block px-3 py-1 rounded-full text-xs font-extrabold ${pomoPhase === "study" ? "bg-blue-50 text-[#1E3A8A]" : "bg-yellow-100 text-amber-900"}`}>
            {pomoPhase === "study" ? "FASE BELAJAR" : "FASE ISTIRAHAT"}
          </span>
          <div className="text-6xl font-extrabold text-[#1E3A8A] tracking-tight">{formatClock(pomoSeconds)}</div>

          <div className="flex flex-wrap justify-center gap-2.5">
            <button type="button" onClick={() => startPhase("study")} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#1E3A8A] text-white font-bold text-sm hover:bg-blue-900">
              <Play className="w-4 h-4" /> Mulai Belajar
            </button>
            <button type="button" onClick={() => startPhase("break")} className="px-5 py-2.5 rounded-xl bg-[#FACC15] text-[#1E3A8A] font-bold text-sm hover:brightness-95">
              Istirahat
            </button>
            <button type="button" onClick={finishPomodoroSession} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700">
              <Square className="w-4 h-4" /> Selesai Sesi
            </button>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1 font-semibold">
              <Volume2 className="w-4 h-4 text-[#1E3A8A]" /> {customAlarmName || "Alarm Default"}
            </span>
            <button type="button" onClick={playAlarm} className="px-3 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold hover:bg-slate-200">
              Tes Bunyi
            </button>
            <label className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-blue-50 text-[#1E3A8A] font-bold cursor-pointer hover:bg-blue-100">
              <Upload className="w-3.5 h-3.5" /> Upload Alarm
              <input type="file" accept="audio/*" onChange={handleAlarmFileUpload} className="hidden" />
            </label>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-3">
          <StylusBox
            label={
              pomoPhase === "study"
                ? "Catatan Saat Belajar (hal yang dipikirkan / mengganggu saat belajar)"
                : "Catatan Saat Istirahat (hal yang mau ditulis / kepikiran saat istirahat)"
            }
            value={pomoNoteInput}
            onChange={setPomoNoteInput}
            placeholder="Tulis catatan singkat..."
            rows={2}
          />
          <div className="flex justify-end">
            <button type="button" onClick={addPomoLogNote} className="px-4 py-2 rounded-xl bg-[#1E3A8A] text-white font-bold text-xs">
              Simpan Catatan ke Log
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-extrabold text-[#1E3A8A] text-sm">Log Activity Sesi Ini</h3>
            <span className="text-xs text-slate-500">
              Belajar: <strong>{totalStudyMin} mnt</strong> • Istirahat: <strong>{totalBreakMin} mnt</strong>
            </span>
          </div>
          <div className="space-y-1.5 text-xs">
            {pomoLogs.map((l, idx) => (
              <div key={idx} className="p-2.5 rounded-xl bg-slate-50 flex justify-between">
                <span className="font-bold text-[#1E3A8A]">{l.phase}</span>
                <span>{l.start} – {l.end} ({l.minutes} mnt)</span>
              </div>
            ))}
            {studyNotes.map((n, idx) => (
              <div key={`sn-${idx}`} className="p-2.5 rounded-xl bg-blue-50/70 text-slate-700">[Belajar] {n}</div>
            ))}
            {breakNotes.map((n, idx) => (
              <div key={`bn-${idx}`} className="p-2.5 rounded-xl bg-yellow-50/80 text-slate-700">[Istirahat] {n}</div>
            ))}
            {!pomoLogs.length && !studyNotes.length && !breakNotes.length && (
              <p className="text-slate-400">Belum ada log aktivitas di sesi ini.</p>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderPomodoroReports = () => {
    const sumStudy = data.pomodoroReports.reduce((a, r) => a + Number(r.studyMinutes || 0), 0);
    const sumBreak = data.pomodoroReports.reduce((a, r) => a + Number(r.breakMinutes || 0), 0);
    const sumFreq = data.pomodoroReports.reduce((a, r) => a + ((r.sessionLogs && r.sessionLogs.length) || r.sessionsCount || 1), 0);

    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-2xl font-extrabold text-[#1E3A8A]">Pomodoro Laporan</h2>
          <p className="text-sm text-slate-500">Kumpulan laporan sesi belajar &amp; istirahat yang tersimpan.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
            <div className="text-xs font-semibold text-slate-500">Total Waktu Belajar</div>
            <div className="text-2xl font-extrabold text-[#1E3A8A] mt-1">{sumStudy} mnt</div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
            <div className="text-xs font-semibold text-slate-500">Total Waktu Istirahat</div>
            <div className="text-2xl font-extrabold text-amber-600 mt-1">{sumBreak} mnt</div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
            <div className="text-xs font-semibold text-slate-500">Total Frekuensi Sesi</div>
            <div className="text-2xl font-extrabold text-emerald-700 mt-1">{sumFreq} sesi</div>
          </div>
        </div>

        {editingReportId && editReportDraft && (
          <div className="bg-blue-50/70 border-2 border-[#1E3A8A] rounded-2xl p-5 space-y-3">
            <div className="font-extrabold text-[#1E3A8A] text-sm">Edit Laporan Pomodoro</div>
            <textarea
              rows={2}
              value={editReportDraft.completedItems}
              onChange={(e) => setEditReportDraft({ ...editReportDraft, completedItems: e.target.value })}
              className="w-full border border-slate-300 rounded-xl p-2.5 text-sm bg-white"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={editReportDraft.appreciation}
                onChange={(e) => setEditReportDraft({ ...editReportDraft, appreciation: e.target.value })}
                placeholder="Apresiasi"
                className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
              />
              <input
                type="text"
                value={editReportDraft.reward}
                onChange={(e) => setEditReportDraft({ ...editReportDraft, reward: e.target.value })}
                placeholder="Reward"
                className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => { setEditingReportId(null); setEditReportDraft(null); }} className="px-3.5 py-1.5 rounded-lg bg-white text-slate-700 font-bold text-xs">Batal</button>
              <button
                type="button"
                onClick={() => {
                  persistAll({
                    ...data,
                    pomodoroReports: data.pomodoroReports.map((x) => (x.id === editingReportId ? editReportDraft : x))
                  });
                  setEditingReportId(null);
                  setEditReportDraft(null);
                  notify("Laporan diperbarui");
                }}
                className="px-4 py-1.5 rounded-lg bg-[#1E3A8A] text-white font-bold text-xs"
              >
                Simpan
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.pomodoroReports.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-bold text-[#1E3A8A]">{formatDateDDMMYYYY(r.date)}</span>
                <span>Belajar: <strong>{r.studyMinutes || 0} mnt</strong> • Istirahat: <strong>{r.breakMinutes || 0} mnt</strong></span>
              </div>
              <p className="text-sm font-semibold text-slate-800 line-clamp-2">{r.completedItems || r.appreciation || "Laporan Sesi"}</p>
              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() =>
                    setModalContent({
                      title: `Laporan Pomodoro — ${formatDateDDMMYYYY(r.date)}`,
                      body: (
                        <div className="space-y-3 text-xs">
                          <div className="p-3 rounded-xl bg-slate-50 font-semibold">
                            Belajar: {r.studyMinutes || 0} mnt • Istirahat: {r.breakMinutes || 0} mnt
                          </div>
                          <div><strong className="text-[#1E3A8A] block mb-1">Selesai Dikerjakan:</strong><p className="whitespace-pre-wrap">{r.completedItems || "-"}</p></div>
                          <div><strong className="text-[#1E3A8A] block mb-1">Apresiasi:</strong><p>{r.appreciation || "-"}</p></div>
                          <div><strong className="text-[#1E3A8A] block mb-1">Reward:</strong><p>{r.reward || "-"}</p></div>
                          <div><strong className="text-[#1E3A8A] block mb-1">Catatan Belajar:</strong><p className="whitespace-pre-wrap">{(r.studyNotes || []).join("\n") || "-"}</p></div>
                          <div><strong className="text-[#1E3A8A] block mb-1">Catatan Istirahat:</strong><p className="whitespace-pre-wrap">{(r.breakNotes || []).join("\n") || "-"}</p></div>
                        </div>
                      ),
                      onPrint: () => window.print()
                    })
                  }
                  className="px-3 py-1.5 rounded-lg bg-blue-50 text-[#1E3A8A]"
                >
                  Lihat / PDF
                </button>
                <button type="button" onClick={() => { setEditingReportId(r.id); setEditReportDraft({ ...r }); }} className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700">Edit</button>
                <button
                  type="button"
                  onClick={() => {
                    persistAll({ ...data, pomodoroReports: data.pomodoroReports.filter((x) => x.id !== r.id) });
                    notify("Laporan dihapus");
                  }}
                  className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 ml-auto"
                >
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderPomodoroStats = () => {
    const buckets = {};
    data.pomodoroReports.forEach((r) => {
      const k = pomoStatsMode === "daily" ? r.date : (r.date || "").slice(0, 7);
      buckets[k] = (buckets[k] || 0) + Number(r.studyMinutes || 0);
    });
    const keys = Object.keys(buckets).sort();
    const maxMin = Math.max(10, ...keys.map((k) => buckets[k]));

    const doneMap = {};
    const rewardMap = {};
    data.pomodoroReports.forEach((r) => {
      (r.completedItems || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((item) => {
          doneMap[item] = (doneMap[item] || 0) + 1;
        });
      if (r.reward && r.reward.trim()) {
        const rw = r.reward.trim();
        rewardMap[rw] = (rewardMap[rw] || 0) + 1;
      }
    });

    const topDone = Object.entries(doneMap).sort((a, b) => b[1] - a[1]).slice(0, 10);
    const topRewards = Object.entries(rewardMap).sort((a, b) => b[1] - a[1]).slice(0, 10);

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold text-[#1E3A8A]">Statistik Pomodoro</h2>
            <p className="text-sm text-slate-500">Tren waktu belajar, Top 10 aktivitas, dan Top 10 reward.</p>
          </div>
          <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 text-xs font-bold">
            <button type="button" onClick={() => setPomoStatsMode("daily")} className={`px-3 py-1.5 rounded-lg ${pomoStatsMode === "daily" ? "bg-[#1E3A8A] text-white" : "text-slate-600"}`}>Hari ke Hari</button>
            <button type="button" onClick={() => setPomoStatsMode("monthly")} className={`px-3 py-1.5 rounded-lg ${pomoStatsMode === "monthly" ? "bg-[#1E3A8A] text-white" : "text-slate-600"}`}>Bulan ke Bulan</button>
          </div>
        </div>

        <section className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-3">
          <h3 className="font-extrabold text-[#1E3A8A] text-sm">Trend Bar Waktu Belajar Aiko (Menit)</h3>
          <div className="space-y-2">
            {keys.length ? (
              keys.map((k) => {
                const val = buckets[k];
                const pct = Math.round((val / maxMin) * 100);
                return (
                  <div key={k} className="flex items-center gap-3 text-xs">
                    <span className="w-24 font-semibold text-slate-600 shrink-0">{k}</span>
                    <div className="flex-1 h-5 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-[#1E3A8A]" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-16 text-right font-bold text-[#1E3A8A]">{val} mnt</span>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-slate-400">Belum ada data waktu belajar.</p>
            )}
          </div>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-2.5">
            <h3 className="font-extrabold text-[#1E3A8A] text-sm">Top 10 Hal yang Aiko Lakukan / Pelajari / Kerjakan</h3>
            <ol className="list-decimal list-inside text-xs space-y-1.5 text-slate-700">
              {topDone.length ? topDone.map(([name, cnt]) => <li key={name}><span className="font-semibold">{name}</span> <span className="text-slate-400">({cnt}x)</span></li>) : <li className="text-slate-400 list-none">Belum ada data.</li>}
            </ol>
          </section>

          <section className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-2.5">
            <h3 className="font-extrabold text-[#1E3A8A] text-sm">Top 10 Reward Setiap Selesai Kerja / Belajar</h3>
            <ol className="list-decimal list-inside text-xs space-y-1.5 text-slate-700">
              {topRewards.length ? topRewards.map(([name, cnt]) => <li key={name}><span className="font-semibold">{name}</span> <span className="text-slate-400">({cnt}x)</span></li>) : <li className="text-slate-400 list-none">Belum ada data.</li>}
            </ol>
          </section>
        </div>
      </div>
    );
  };

  const renderHabitToday = () => {
    const unfilled = [];
    const filled = [];
    data.habits.forEach((h) => {
      const log = data.habitLogs?.[h.id]?.[habitDate];
      if (log && ((log.selections && log.selections.length > 0) || log.note)) {
        filled.push(h);
      } else {
        unfilled.push(h);
      }
    });

    const HabitCard = ({ h }) => {
      const draft = getHabitDraftForDate(h, habitDate);
      const isSavedFilled = Boolean(data.habitLogs?.[h.id]?.[habitDate]?.selections?.length);

      return (
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h4 className="font-extrabold text-[#1E3A8A] text-base">{h.name}</h4>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-blue-50 text-[#1E3A8A]">{h.category}</span>
            </div>
            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${isSavedFilled ? "bg-[#FACC15] text-[#1E3A8A]" : "bg-slate-100 text-slate-600"}`}>
              {isSavedFilled ? "Sudah Diisi" : "Belum Diisi"}
            </span>
          </div>

          <div className="space-y-2">
            {h.highlights.map((hl) => {
              const active = draft.selections.find((s) => s.highlightId === hl.id);
              return (
                <div key={hl.id} className={`flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl border ${active ? "border-[#1E3A8A] bg-blue-50/40" : "border-slate-200 bg-white"}`}>
                  <button
                    type="button"
                    onClick={() => toggleHighlightSelection(h, habitDate, hl)}
                    className="inline-flex items-center gap-2 text-xs font-bold text-slate-800"
                  >
                    <span className="w-3.5 h-3.5 rounded-sm border border-slate-400" style={{ backgroundColor: hl.color }} />
                    <span>{hl.label}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] ${active ? "bg-[#1E3A8A] text-white" : "bg-slate-100 text-slate-600"}`}>
                      {active ? "Dipilih" : "Pilih"}
                    </span>
                  </button>
                  <div className="flex gap-1">
                    {[0, 25, 50, 75, 100].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setHighlightPercent(h, habitDate, hl, pct)}
                        className={`px-2 py-1 rounded text-[11px] font-bold ${active && active.percent === pct ? "bg-[#FACC15] text-[#1E3A8A]" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <input
              type="text"
              value={draft.note}
              onChange={(e) => setHabitDraftForDate(h.id, habitDate, { ...draft, note: e.target.value })}
              placeholder="Catatan pribadi hari ini..."
              className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-xs"
            />
            <button type="button" onClick={() => saveHabitLog(h, habitDate)} className="px-4 py-2 rounded-xl bg-[#1E3A8A] text-white font-bold text-xs hover:bg-blue-900">
              Simpan
            </button>
          </div>
        </div>
      );
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold text-[#1E3A8A]">Checklist Hari Ini</h2>
            <p className="text-sm text-slate-500">{formatDateDDMMYYYY(habitDate)}</p>
          </div>
          <input
            type="date"
            value={habitDate}
            onChange={(e) => setHabitDate(e.target.value || todayISO())}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold bg-white text-[#1E3A8A]"
          />
        </div>

        <section className="space-y-3">
          <h3 className="font-extrabold text-amber-600 text-sm uppercase">Belum Diisi ({unfilled.length})</h3>
          <div className="space-y-3">
            {unfilled.length ? unfilled.map((h) => <HabitCard key={h.id} h={h} />) : (
              <div className="bg-white rounded-2xl p-4 text-xs text-slate-500 border border-slate-200">Semua habit pada tanggal ini sudah diisi!</div>
            )}
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="font-extrabold text-[#1E3A8A] text-sm uppercase">Sudah Diisi ({filled.length})</h3>
          <div className="space-y-3">
            {filled.length ? filled.map((h) => <HabitCard key={h.id} h={h} />) : (
              <div className="bg-white rounded-2xl p-4 text-xs text-slate-400 border border-slate-200">Belum ada habit yang diisi.</div>
            )}
          </div>
        </section>
      </div>
    );
  };

  const renderHabitManage = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-[#1E3A8A]">Kelola Habits</h2>
        <p className="text-sm text-slate-500">Tambah &amp; edit habit, kategori habit, serta label &amp; warna highlight pixel.</p>
      </div>

      <form onSubmit={handleAddHabit} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Nama Habit</label>
            <input type="text" value={newHabitName} onChange={(e) => setNewHabitName(e.target.value)} placeholder="Contoh: Minum Air 2L" className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Kategori Habit</label>
            <select value={newHabitCat} onChange={(e) => setNewHabitCat(e.target.value)} className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white">
              {data.habitCategories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div className="flex gap-2 items-end">
          <div className="flex-1">
            <label className="block text-xs font-bold text-slate-700 mb-1">Tambah Kategori Habit Baru</label>
            <input type="text" value={newHabitCatInput} onChange={(e) => setNewHabitCatInput(e.target.value)} placeholder="Kategori baru..." className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm" />
          </div>
          <button type="button" onClick={handleAddHabitCategory} className="px-4 py-2 rounded-xl bg-blue-50 text-[#1E3A8A] border border-blue-200 font-bold text-sm">
            + Kategori
          </button>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700">Jenis-jenis Highlight untuk Pixel</span>
            <button
              type="button"
              onClick={() => setNewHighlights((prev) => [...prev, { id: "nh" + Date.now(), label: "", color: "#38bdf8" }])}
              className="px-3 py-1 rounded-lg bg-white border border-blue-200 text-[#1E3A8A] font-bold text-xs"
            >
              + Tambah Highlight
            </button>
          </div>
          <div className="space-y-2">
            {newHighlights.map((hl, idx) => (
              <div key={hl.id || idx} className="flex items-center gap-2 bg-white p-2 rounded-xl border border-slate-200">
                <input
                  type="color"
                  value={hl.color}
                  onChange={(e) => setNewHighlights((prev) => prev.map((x, i) => (i === idx ? { ...x, color: e.target.value } : x)))}
                  className="w-10 h-9 border border-slate-300 rounded-lg p-0.5 bg-white cursor-pointer"
                />
                <input
                  type="text"
                  value={hl.label}
                  onChange={(e) => setNewHighlights((prev) => prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))}
                  placeholder="Label highlight (contoh: 30 Menit)"
                  className="flex-1 min-w-0 border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
                />
                {newHighlights.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setNewHighlights((prev) => prev.filter((_, i) => i !== idx))}
                    className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-600 font-bold text-xs"
                  >
                    Hapus
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#1E3A8A] text-white font-bold text-sm hover:bg-blue-900">
            + Tambah Habit
          </button>
        </div>
      </form>

      {editingHabitId && editHabitDraft && (
        <div className="bg-blue-50/70 border-2 border-[#1E3A8A] rounded-2xl p-5 space-y-3">
          <div className="font-extrabold text-[#1E3A8A] text-sm">Edit Habit</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={editHabitDraft.name}
              onChange={(e) => setEditHabitDraft({ ...editHabitDraft, name: e.target.value })}
              className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
            />
            <select
              value={editHabitDraft.category}
              onChange={(e) => setEditHabitDraft({ ...editHabitDraft, category: e.target.value })}
              className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
            >
              {data.habitCategories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            {(editHabitDraft.highlights || []).map((hl, idx) => (
              <div key={hl.id || idx} className="flex items-center gap-2 bg-white p-2 rounded-xl border border-slate-200">
                <input
                  type="color"
                  value={hl.color}
                  onChange={(e) =>
                    setEditHabitDraft({
                      ...editHabitDraft,
                      highlights: editHabitDraft.highlights.map((x, i) => (i === idx ? { ...x, color: e.target.value } : x))
                    })
                  }
                  className="w-9 h-8 border border-slate-300 rounded-lg p-0.5 bg-white"
                />
                <input
                  type="text"
                  value={hl.label}
                  onChange={(e) =>
                    setEditHabitDraft({
                      ...editHabitDraft,
                      highlights: editHabitDraft.highlights.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x))
                    })
                  }
                  className="flex-1 min-w-0 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                />
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => { setEditingHabitId(null); setEditHabitDraft(null); }} className="px-3.5 py-1.5 rounded-lg bg-white text-slate-700 font-bold text-xs">Batal</button>
            <button type="button" onClick={saveEditHabit} className="px-4 py-1.5 rounded-lg bg-[#1E3A8A] text-white font-bold text-xs">Simpan</button>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {data.habitCategories.map((cat) => {
          const list = data.habits.filter((h) => h.category === cat);
          if (!list.length) return null;
          return (
            <section key={cat} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-3">
              <h3 className="font-extrabold text-[#1E3A8A] text-sm uppercase">{cat}</h3>
              <div className="space-y-2">
                {list.map((h) => (
                  <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div>
                      <div className="font-bold text-slate-800 text-sm">{h.name}</div>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {h.highlights.map((hl) => (
                          <span key={hl.id} className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-slate-200">
                            <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: hl.color }} />
                            {hl.label}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => { setEditingHabitId(h.id); setEditHabitDraft({ ...h, highlights: h.highlights.map((x) => ({ ...x })) }); }}
                        className="px-3 py-1 rounded-lg bg-blue-50 text-[#1E3A8A] text-xs font-bold hover:bg-blue-100"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          persistAll({ ...data, habits: data.habits.filter((x) => x.id !== h.id) });
                          notify("Habit dihapus");
                        }}
                        className="px-3 py-1 rounded-lg bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );

  const renderHabitReport = () => {
    const selectedHabit = data.habits.find((x) => x.id === reportHabitId) || data.habits[0];
    const streak = computeStreak();

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold text-[#1E3A8A]">Laporan Habit</h2>
            <p className="text-sm text-slate-500">Pixel Tahunan, Pixel Bulanan (1 Habit), dan Detail Bulanan.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-amber-100 text-amber-900 font-extrabold text-xs">
              <Flame className="w-4 h-4" /> Streak: {streak} hari
            </span>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FACC15] text-[#1E3A8A] font-extrabold text-xs shadow-sm"
            >
              <Printer className="w-4 h-4" /> Cetak / PDF
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setReportMode("year")} className={`px-4 py-2 rounded-xl text-xs font-extrabold ${reportMode === "year" ? "bg-[#1E3A8A] text-white" : "bg-slate-100 text-slate-700"}`}>Pixel Tahunan</button>
            <button type="button" onClick={() => setReportMode("month")} className={`px-4 py-2 rounded-xl text-xs font-extrabold ${reportMode === "month" ? "bg-[#1E3A8A] text-white" : "bg-slate-100 text-slate-700"}`}>Pixel Bulanan (1 Habit)</button>
            <button type="button" onClick={() => setReportMode("detail")} className={`px-4 py-2 rounded-xl text-xs font-extrabold ${reportMode === "detail" ? "bg-[#1E3A8A] text-white" : "bg-slate-100 text-slate-700"}`}>Detail Bulanan</button>
          </div>

          <div className="flex flex-wrap gap-2 items-center">
            {reportMode !== "detail" && data.habits.length > 0 && (
              <select
                value={selectedHabit?.id || ""}
                onChange={(e) => setReportHabitId(e.target.value)}
                className="border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold bg-white"
              >
                {data.habits.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
              </select>
            )}
            {reportMode !== "year" && (
              <select
                value={reportMonth}
                onChange={(e) => setReportMonth(Number(e.target.value))}
                className="border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold bg-white"
              >
                {MONTHS_ID.map((m, idx) => <option key={m} value={idx}>{m}</option>)}
              </select>
            )}
            <input
              type="number"
              value={reportYear}
              onChange={(e) => setReportYear(Number(e.target.value) || new Date().getFullYear())}
              className="w-24 border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold bg-white"
            />
          </div>
        </div>

        {reportMode === "year" && selectedHabit && (
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 flex flex-col items-center space-y-4 overflow-x-auto">
            <h3 className="text-3xl font-serif italic font-bold text-slate-900 text-center">Habit Tracker</h3>
            <div className="flex flex-col sm:flex-row gap-6 items-start">
              <div>
                <div className="flex items-center gap-0.5 text-[11px] font-extrabold text-slate-800 mb-1">
                  <div className="w-5" />
                  {MONTHS_SHORT.map((m, i) => <div key={i} className="w-4 text-center">{m}</div>)}
                </div>
                {Array.from({ length: 31 }, (_, di) => {
                  const day = di + 1;
                  return (
                    <div key={day} className="flex items-center gap-0.5 mb-0.5">
                      <div className="w-5 text-[10px] font-semibold text-slate-500 text-right pr-1">{day}</div>
                      {Array.from({ length: 12 }, (_, mi) => {
                        const iso = `${reportYear}-${String(mi + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                        const log = data.habitLogs?.[selectedHabit.id]?.[iso];
                        const color = log?.selections?.[0]?.color || "#ffffff";
                        return <div key={mi} title={iso} className="w-4 h-4 border border-slate-300" style={{ backgroundColor: color }} />;
                      })}
                    </div>
                  );
                })}
              </div>
              <div className="space-y-4 min-w-[160px]">
                <div className="text-center">
                  <div className="text-xs font-extrabold tracking-wider text-slate-700 mb-1">HABIT:</div>
                  <div className="border-2 border-slate-800 px-3 py-1.5 font-extrabold text-sm text-[#1E3A8A] uppercase bg-white">{selectedHabit.name}</div>
                </div>
                <div className="space-y-2 text-xs font-semibold text-slate-800">
                  {selectedHabit.highlights.map((hl) => (
                    <div key={hl.id} className="flex items-center gap-2 pb-1 border-b border-slate-200">
                      <span className="w-3.5 h-3.5 border border-slate-700 shrink-0" style={{ backgroundColor: hl.color }} />
                      <span>{hl.label}</span>
                    </div>
                  ))}
                </div>
                <div className="text-center">
                  <div className="text-xs font-extrabold tracking-wider text-slate-700 mb-1">YEAR:</div>
                  <div className="border-2 border-slate-800 px-3 py-1.5 font-extrabold text-sm text-[#1E3A8A] bg-white">{reportYear}</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {reportMode === "month" && selectedHabit && (
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-extrabold text-[#1E3A8A]">{selectedHabit.name}</h3>
                <p className="text-xs text-slate-500">{MONTHS_ID[reportMonth]} {reportYear} • Klik tanggal untuk toggle status</p>
              </div>
              <span className="px-3 py-1 rounded-full bg-blue-50 text-[#1E3A8A] text-xs font-bold">{selectedHabit.category}</span>
            </div>
            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: 31 }, (_, i) => {
                const day = i + 1;
                const iso = `${reportYear}-${String(reportMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                const log = data.habitLogs?.[selectedHabit.id]?.[iso];
                const color = log?.selections?.[0]?.color;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleCalendarDay(selectedHabit.id, iso)}
                    className={`py-2.5 rounded-xl font-bold text-xs transition ${color ? "text-white shadow-sm" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
                    style={color ? { backgroundColor: color } : undefined}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {reportMode === "detail" && (
          <div className="space-y-3">
            {data.habits.map((hb) => {
              let doneCount = 0;
              const days = Array.from({ length: 31 }, (_, i) => {
                const day = i + 1;
                const iso = `${reportYear}-${String(reportMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                const log = data.habitLogs?.[hb.id]?.[iso];
                const color = log?.selections?.[0]?.color;
                if (color) doneCount += 1;
                return { day, iso, color };
              });
              const pct = Math.round((doneCount / 31) * 100);
              return (
                <div key={hb.id} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="font-extrabold text-[#1E3A8A] text-sm">{hb.name}</div>
                    <div className="text-xs font-bold text-slate-600">{doneCount}/31 hari ({pct}%)</div>
                  </div>
                  <div className="grid grid-cols-7 sm:grid-cols-16 gap-1.5">
                    {days.map((d) => (
                      <button
                        key={d.day}
                        type="button"
                        onClick={() => toggleCalendarDay(hb.id, d.iso)}
                        className={`py-1.5 rounded-lg text-[11px] font-bold ${d.color ? "text-white" : "bg-slate-100 text-slate-700"}`}
                        style={d.color ? { backgroundColor: d.color } : undefined}
                      >
                        {d.day}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderDreams = () => {
    if (dreamFormOpen) {
      return (
        <div className="max-w-xl mx-auto space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-extrabold text-[#1E3A8A]">{editingDreamId ? "Edit Target Impian" : "Buat Target Impian"}</h2>
            <button type="button" onClick={() => { setDreamFormOpen(false); setEditingDreamId(null); }} className="px-3.5 py-2 rounded-xl bg-slate-200 text-slate-700 font-bold text-xs">← Kembali</button>
          </div>

          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Judul Target / Impian</label>
              <input
                type="text"
                value={dreamDraft.title}
                onChange={(e) => setDreamDraft({ ...dreamDraft, title: e.target.value })}
                placeholder="Contoh: Lulus dengan Predikat Cum Laude"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-bold text-slate-600 mb-1.5">Seberapa Menantang</div>
                {renderStarPicker(dreamDraft.challengeRating, (v) => setDreamDraft({ ...dreamDraft, challengeRating: v }))}
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-bold text-slate-600 mb-1.5">Seberapa Ingin Dicapai</div>
                {renderStarPicker(dreamDraft.desireRating, (v) => setDreamDraft({ ...dreamDraft, desireRating: v }))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-extrabold text-slate-800 mb-1">
                <span>Persiapan Saat Ini</span>
                <span className="text-[#1E3A8A]">{dreamDraft.readiness}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={dreamDraft.readiness}
                onChange={(e) => setDreamDraft({ ...dreamDraft, readiness: Number(e.target.value) })}
                className="w-full accent-[#1E3A8A] cursor-pointer"
              />
            </div>

            <StylusBox
              label="Catatan / Hal yang Perlu Dipersiapkan"
              value={dreamDraft.notes}
              onChange={(val) => setDreamDraft({ ...dreamDraft, notes: val })}
              placeholder="Tuliskan hal yang perlu dipersiapkan..."
              rows={3}
            />

            <StylusBox
              label="Langkah-langkah Eksekusi"
              value={dreamDraft.steps}
              onChange={(val) => setDreamDraft({ ...dreamDraft, steps: val })}
              placeholder="1. Langkah pertama..."
              rows={3}
            />

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => { setDreamFormOpen(false); setEditingDreamId(null); }} className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm">Batal</button>
              <button type="button" onClick={saveDream} className="px-5 py-2.5 rounded-xl bg-[#1E3A8A] text-white font-bold text-sm hover:bg-blue-900">Simpan Target</button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="max-w-xl mx-auto space-y-5">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-4">
          <div>
            <h2 className="text-3xl font-extrabold text-[#1E3A8A] leading-tight">Dream to Execute</h2>
            <p className="text-sm text-slate-500 mt-1">Daftar target &amp; impian yang ingin Aiko wujudkan.</p>
          </div>
          <button
            type="button"
            onClick={openCreateDream}
            className="inline-flex items-center gap-1.5 px-5 py-3 rounded-2xl bg-[#1E3A8A] text-white font-bold text-sm hover:bg-blue-900 shadow-sm"
          >
            <Plus className="w-4 h-4" /> Buat Target Impian
          </button>
        </div>

        <div className="space-y-4">
          {data.dreams.map((d) => {
            const pct = Math.max(0, Math.min(100, Number(d.readiness) || 0));
            return (
              <div key={d.id} className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-4">
                <h3 className="text-xl font-extrabold text-[#1E3A8A]">{d.title}</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs text-slate-500 leading-snug">Seberapa<br />Menantang</div>
                    <div className="mt-1">{renderStars(d.challengeRating)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 leading-snug">Seberapa Ingin<br />Dicapai</div>
                    <div className="mt-1">{renderStars(d.desireRating)}</div>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-800">Persiapan</span>
                    <span className="text-[#1E3A8A]">{pct}%</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                    <div className="h-full rounded-full bg-[#1E3A8A]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setModalContent({
                          title: d.title,
                          body: (
                            <div className="space-y-3 text-xs">
                              <div className="grid grid-cols-2 gap-3">
                                <div className="p-3 rounded-xl bg-slate-50">
                                  <div className="text-slate-500 mb-1">Seberapa Menantang</div>
                                  {renderStars(d.challengeRating)}
                                </div>
                                <div className="p-3 rounded-xl bg-slate-50">
                                  <div className="text-slate-500 mb-1">Seberapa Ingin Dicapai</div>
                                  {renderStars(d.desireRating)}
                                </div>
                              </div>
                              <div className="font-bold text-[#1E3A8A]">Persiapan Saat Ini: {pct}%</div>
                              <div><strong className="text-[#1E3A8A] block mb-1">Catatan / Persiapan:</strong><p className="whitespace-pre-wrap">{d.notes || "-"}</p></div>
                              <div><strong className="text-[#1E3A8A] block mb-1">Langkah-langkah:</strong><p className="whitespace-pre-wrap">{d.steps || "-"}</p></div>
                            </div>
                          ),
                          onPrint: () => window.print()
                        })
                      }
                      className="px-4 py-2 rounded-xl bg-blue-50 text-[#1E3A8A] font-bold text-xs hover:bg-blue-100"
                    >
                      Lihat
                    </button>
                    <button type="button" onClick={() => openEditDream(d)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs hover:bg-slate-200">Edit</button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      persistAll({ ...data, dreams: data.dreams.filter((x) => x.id !== d.id) });
                      notify("Target impian dihapus");
                    }}
                    className="px-4 py-2 rounded-xl bg-red-50 text-red-600 font-bold text-xs hover:bg-red-100"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderMainContent = () => {
    switch (activeView) {
      case "daily": return renderDaily();
      case "manage-tasks": return renderManageTasks();
      case "matrix": return renderMatrix();
      case "timeline": return renderTimeline();
      case "notulensi": return renderNotulensi();
      case "shortcuts": return renderShortcuts();
      case "pomodoro-study": return renderPomodoroStudy();
      case "pomodoro-reports": return renderPomodoroReports();
      case "pomodoro-stats": return renderPomodoroStats();
      case "habit-today": return renderHabitToday();
      case "habit-manage": return renderHabitManage();
      case "habit-report": return renderHabitReport();
      case "dreams": return renderDreams();
      default: return renderDaily();
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F1F5F9] text-slate-900">
      {/* Mobile Top Bar */}
      <header className="md:hidden sticky top-0 z-40 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between shadow-sm">
        <button
          type="button"
          onClick={() => setMobileMenuOpen((o) => !o)}
          className="p-2 rounded-xl bg-slate-100 text-[#1E3A8A]"
          aria-label="Buka Menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="font-extrabold text-[#1E3A8A] text-base">Aiko Workspace</div>
        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-[#1E3A8A]">
          {isOnline ? <Cloud className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5 text-amber-600" />}
          {syncNotice || (isOnline ? "Online" : "Offline")}
        </span>
      </header>

      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/40 md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-50 h-screen w-64 bg-[#1E3A8A] text-white flex flex-col shrink-0 shadow-xl transition-transform duration-200 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        } ${desktopMenuHidden ? "md:hidden" : ""}`}
      >
        <div className="p-4 border-b border-blue-800/70 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#FACC15] text-[#1E3A8A] font-extrabold flex items-center justify-center text-lg shadow shrink-0">
              A
            </div>
            <div className="min-w-0">
              <div className="font-extrabold text-sm leading-tight truncate">Aiko Workspace</div>
              <div className="text-[11px] text-blue-200 truncate">Personal Productivity</div>
            </div>
          </div>
          <button type="button" onClick={() => setMobileMenuOpen(false)} className="md:hidden text-blue-200 hover:text-white p-1">
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5 text-sm">
          {/* To-Do List Priority */}
          <div>
            <button
              type="button"
              onClick={() => setOpenGroups((g) => ({ ...g, todo: !g.todo }))}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-blue-800/60 font-bold text-white"
            >
              <span className="flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-[#FACC15]" /> To-Do List Priority
              </span>
              {openGroups.todo ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
            {openGroups.todo && (
              <div className="mt-1 pl-4 space-y-0.5">
                <button type="button" onClick={() => goToView("daily")} className={navBtnClass("daily")}>Daftar Harian</button>
                <button type="button" onClick={() => goToView("manage-tasks")} className={navBtnClass("manage-tasks")}>Kelola Data</button>
                <button type="button" onClick={() => goToView("matrix")} className={navBtnClass("matrix")}>Matrix Priority</button>
                <button type="button" onClick={() => goToView("timeline")} className={navBtnClass("timeline")}>Timeline Kategori</button>
                <button type="button" onClick={() => goToView("notulensi")} className={navBtnClass("notulensi")}>Notulensi (MoM)</button>
                <button type="button" onClick={() => goToView("shortcuts")} className={navBtnClass("shortcuts")}>Shortcut Link</button>
              </div>
            )}
          </div>

          {/* Pomodoro */}
          <div>
            <button
              type="button"
              onClick={() => setOpenGroups((g) => ({ ...g, pomodoro: !g.pomodoro }))}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-blue-800/60 font-bold text-white"
            >
              <span className="flex items-center gap-2">
                <Timer className="w-4 h-4 text-[#FACC15]" /> Pomodoro
              </span>
              {openGroups.pomodoro ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
            {openGroups.pomodoro && (
              <div className="mt-1 pl-4 space-y-0.5">
                <button type="button" onClick={() => goToView("pomodoro-study")} className={navBtnClass("pomodoro-study")}>Pomodoro Belajar</button>
                <button type="button" onClick={() => goToView("pomodoro-reports")} className={navBtnClass("pomodoro-reports")}>Pomodoro Laporan</button>
                <button type="button" onClick={() => goToView("pomodoro-stats")} className={navBtnClass("pomodoro-stats")}>Statistik</button>
              </div>
            )}
          </div>

          {/* Habits */}
          <div>
            <button
              type="button"
              onClick={() => setOpenGroups((g) => ({ ...g, habits: !g.habits }))}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-blue-800/60 font-bold text-white"
            >
              <span className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#FACC15]" /> Habits
              </span>
              {openGroups.habits ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
            {openGroups.habits && (
              <div className="mt-1 pl-4 space-y-0.5">
                <button type="button" onClick={() => goToView("habit-today")} className={navBtnClass("habit-today")}>Checklist Hari Ini</button>
                <button type="button" onClick={() => goToView("habit-manage")} className={navBtnClass("habit-manage")}>Kelola Habits</button>
                <button type="button" onClick={() => goToView("habit-report")} className={navBtnClass("habit-report")}>Laporan Habit</button>
              </div>
            )}
          </div>

          {/* Dream to Execute */}
          <button type="button" onClick={() => goToView("dreams")} className={navBtnClass("dreams")}>
            <Sparkles className="w-4 h-4 text-[#FACC15]" /> Dream to Execute
          </button>
        </nav>

        <div className="p-3.5 border-t border-blue-800/70 text-[11px] text-blue-200 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            {syncNotice || "Offline Ready"}
          </span>
          <span className="font-bold">{formatShortDate(todayISO())}</span>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 md:p-8 max-w-6xl mx-auto w-full">
        <div className="hidden md:flex items-center justify-between mb-5">
          <button
            type="button"
            onClick={() => setDesktopMenuHidden((h) => !h)}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-[#1E3A8A] hover:bg-blue-50 text-xs font-bold shadow-sm"
          >
            <Menu className="w-4 h-4" />
            <span>{desktopMenuHidden ? "Tampilkan Menu" : "Sembunyikan Menu"}</span>
          </button>

          <div className="inline-flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-full bg-white border border-slate-200 text-[#1E3A8A] shadow-sm">
            {isOnline ? <Cloud className="w-3.5 h-3.5 text-emerald-600" /> : <WifiOff className="w-3.5 h-3.5 text-amber-600" />}
            <span>{syncNotice || (isOnline ? "Online" : "Offline Lokal")}</span>
          </div>
        </div>

        {renderMainContent()}
      </main>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-[100] bg-[#1E3A8A] text-white px-4 py-3 rounded-xl shadow-lg text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#FACC15]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Detail Modal */}
      {modalContent && (
        <div className="fixed inset-0 z-[90] bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 bg-[#1E3A8A] text-white flex items-center justify-between">
              <h3 className="font-bold text-base truncate">{modalContent.title}</h3>
              <button type="button" onClick={() => setModalContent(null)} className="text-blue-200 hover:text-white p-1">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1">{modalContent.body}</div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              {modalContent.onPrint && (
                <button type="button" onClick={modalContent.onPrint} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1E3A8A] text-white font-bold text-xs">
                  <Printer className="w-4 h-4" /> Cetak / PDF
                </button>
              )}
              <button type="button" onClick={() => setModalContent(null)} className="px-4 py-2 rounded-xl bg-slate-200 text-slate-700 font-bold text-xs">
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Random Pomodoro Break Prompt */}
      {showBreakPrompt && (
        <div className="fixed inset-0 z-[95] bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 text-center space-y-4">
            <div className="text-4xl">⏰</div>
            <h3 className="text-xl font-extrabold text-[#1E3A8A]">Waktunya Istirahat Sebentar, Aiko!</h3>
            <p className="text-sm text-slate-600">Pilih durasi istirahat atau lanjutkan fokus belajarmu.</p>
            <div className="grid grid-cols-3 gap-2">
              <button type="button" onClick={() => chooseRandomBreak(5)} className="py-2.5 rounded-xl bg-[#FACC15] text-[#1E3A8A] font-extrabold text-sm">5 mnt</button>
              <button type="button" onClick={() => chooseRandomBreak(10)} className="py-2.5 rounded-xl bg-[#FACC15] text-[#1E3A8A] font-extrabold text-sm">10 mnt</button>
              <button type="button" onClick={() => chooseRandomBreak(15)} className="py-2.5 rounded-xl bg-[#FACC15] text-[#1E3A8A] font-extrabold text-sm">15 mnt</button>
            </div>
            <button type="button" onClick={keepStudyingAfterRandomAlarm} className="w-full py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm">
              Tetap Lanjut Belajar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
```
