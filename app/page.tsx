"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  FileText, 
  Download, 
  RotateCcw, 
  Printer, 
  UploadCloud, 
  Sun, 
  Moon, 
  Eye, 
  Check, 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  AlertCircle,
  Code,
  Image as ImageIcon,
  GraduationCap,
  RefreshCw,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  List,
  Bell,
  Calculator,
  Users,
  UserCheck
} from "lucide-react";
import TUNoticesSection from "@/components/TUNoticesSection";
import LabIndexAIAssistant from "@/components/LabIndexAIAssistant";
import TUCourseAutocomplete from "@/components/TUCourseAutocomplete";
import TUCollegeAutocomplete from "@/components/TUCollegeAutocomplete";
import TUGPACalculator from "@/components/TUGPACalculator";
import CRBulkCoverGenerator from "@/components/CRBulkCoverGenerator";
import { TUCourse } from "@/lib/tu-courses";
import { TUCollege } from "@/lib/tu-colleges";
import { useAuth } from "@/context/AuthContext";
import { StudentAcademicDetails } from "@/lib/firebase";
import AuthHeaderWidget from "@/components/AuthHeaderWidget";

interface FormData {
  collegeName: string;
  collegeLocation: string;
  facultyOrInstitute: string;
  subjectName: string;
  courseCode: string;
  program: string;
  semester: string;
  studentName: string;
  rollNumber: string;
  regdNumber: string;
  examRollNumber: string;
  batch: string;
  teacherName: string;
  teacherDepartment: string;
}

interface IndexRow {
  sn: string;
  title: string;
  date: string;
  signature: string;
}

const DEFAULT_INDEX_ROWS: IndexRow[] = [
  {
    sn: "1",
    title: "Introduction to digital electronics, lab nomenclature of digital ICs, specifications, study of data sheet, concept of VCC and Ground, verification of truth tables of logic gates using TTL ICs.",
    date: "",
    signature: "",
  },
  {
    sn: "2",
    title: "To study and verify NAND and NOR gates as universal gates.",
    date: "",
    signature: "",
  },
  {
    sn: "3",
    title: "Verifying De Morgan’s Theorem.",
    date: "",
    signature: "",
  },
  {
    sn: "4",
    title: "Implementation of the given Boolean function using logic gates in both POS and SOP forms.",
    date: "",
    signature: "",
  },
  {
    sn: "5",
    title: "To design and verify operation of half adder and full adder.",
    date: "",
    signature: "",
  },
  {
    sn: "6",
    title: "To design and verify operation of half subtractor and full subtractor.",
    date: "",
    signature: "",
  },
  {
    sn: "7",
    title: "Implementation of 4x1 multiplexer using logic gates.",
    date: "",
    signature: "",
  },
  {
    sn: "8",
    title: "Implementation and verification of decoder/demultiplexer and encoder using logic gates.",
    date: "",
    signature: "",
  },
  {
    sn: "9",
    title: "Verification of state table of RS, JK, T and D flip-flops using NAND and NOR gates.",
    date: "",
    signature: "",
  },
  {
    sn: "10",
    title: "Design and verify the 4-bit synchronous counter.",
    date: "",
    signature: "",
  },
  {
    sn: "11",
    title: "Design and verify the 4-bit asynchronous counter.",
    date: "",
    signature: "",
  },
];

const SPECIMEN_POOL: FormData[] = [
  {
    collegeName: "Amrit Science Campus",
    collegeLocation: "Lainchaur, Kathmandu",
    facultyOrInstitute: "Institute of Science and Technology",
    subjectName: "Microprocessor",
    courseCode: "CSC167",
    program: "B.Sc. CSIT",
    semester: "Second Semester",
    studentName: "Ankit Khatri KC",
    rollNumber: "09/82",
    regdNumber: "5-2-1234-567-2025",
    examRollNumber: "820015",
    batch: "2082",
    teacherName: "Mr. Kiran Joshi",
    teacherDepartment: "Department of CSIT",
  },
];

const EMPTY_DEFAULTS: FormData = {
  collegeName: "",
  collegeLocation: "",
  facultyOrInstitute: "Institute of Science and Technology",
  subjectName: "",
  courseCode: "",
  program: "",
  semester: "",
  studentName: "",
  rollNumber: "",
  regdNumber: "",
  examRollNumber: "",
  batch: "",
  teacherName: "",
  teacherDepartment: "",
};

// --- XSS / Filename Sanitization Helpers ---
// Strip any characters that could be used for path traversal, XSS, or unsafe filenames
const sanitizeFilename = (input: string): string => {
  return input
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 80);
};

// Escape HTML to prevent XSS when rendering user-provided content in the UI
const escapeHtml = (unsafe: string): string => {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};

export default function Home() {
  const {
    user,
    userProfile,
    setShowProfileModal,
    checkCanGenerate,
    recordSuccessfulGeneration,
    recordRateLimitReached,
  } = useAuth();
  const [isMounted, setIsMounted] = useState<boolean>(false);

  // --- Form & Logo State ---
  const [formData, setFormData] = useState<FormData>(EMPTY_DEFAULTS);
  const [logoBase64, setLogoBase64] = useState<string>("");
  const [logoFilename, setLogoFilename] = useState<string>("");
  const [dragActive, setDragActive] = useState<boolean>(false);

  // --- Document Type & Lab Index States ---
  const [documentType, setDocumentType] = useState<"cover" | "index" | "notices" | "calculator" | "batch">("cover");
  const [indexTitle, setIndexTitle] = useState<string>("Lab Index");
  const [indexRows, setIndexRows] = useState<IndexRow[]>(DEFAULT_INDEX_ROWS);

  // --- UI Theme & Preview States ---
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [compiling, setCompiling] = useState<boolean>(false);
  const [compileError, setCompileError] = useState<string>("");
  const [isDownloading, setIsDownloading] = useState<Set<string>>(new Set());
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Initial Load (LocalStorage side effects & Safe hydration) ---
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);

      // Always load Amrit Science Campus data on mount (per user request)
      setFormData(SPECIMEN_POOL[0]);

      const isDark = localStorage.getItem("theme") === "dark";
      if (isDark) {
        setDarkMode(true);
        document.documentElement.classList.add("dark");
      } else {
        setDarkMode(false);
        document.documentElement.classList.remove("dark");
      }
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  // --- Profile Auto-sync & Apply Listeners ---
  const hasAutoAppliedProfile = useRef<boolean>(false);
  useEffect(() => {
    if (
      userProfile &&
      (userProfile.studentName || userProfile.rollNumber) &&
      !hasAutoAppliedProfile.current
    ) {
      hasAutoAppliedProfile.current = true;
      setFormData((prev) => ({
        ...prev,
        studentName: userProfile.studentName || prev.studentName,
        collegeName: userProfile.collegeName || prev.collegeName,
        collegeLocation: userProfile.collegeLocation || prev.collegeLocation,
        facultyOrInstitute:
          userProfile.facultyOrInstitute || prev.facultyOrInstitute,
        program: userProfile.program || prev.program,
        semester: userProfile.semester || prev.semester,
        rollNumber: userProfile.rollNumber || prev.rollNumber,
        regdNumber: userProfile.regdNumber || prev.regdNumber,
        examRollNumber: userProfile.examRollNumber || prev.examRollNumber,
        batch: userProfile.batch || prev.batch,
        teacherName: userProfile.teacherName || prev.teacherName,
        teacherDepartment:
          userProfile.teacherDepartment || prev.teacherDepartment,
      }));
    }
  }, [userProfile]);

  useEffect(() => {
    function handleApplyProfile(e: Event) {
      const customEvent = e as CustomEvent<StudentAcademicDetails>;
      if (customEvent.detail) {
        const d = customEvent.detail;
        setFormData((prev) => ({
          ...prev,
          studentName: d.studentName || prev.studentName,
          collegeName: d.collegeName || prev.collegeName,
          collegeLocation: d.collegeLocation || prev.collegeLocation,
          facultyOrInstitute: d.facultyOrInstitute || prev.facultyOrInstitute,
          program: d.program || prev.program,
          semester: d.semester || prev.semester,
          rollNumber: d.rollNumber || prev.rollNumber,
          regdNumber: d.regdNumber || prev.regdNumber,
          examRollNumber: d.examRollNumber || prev.examRollNumber,
          batch: d.batch || prev.batch,
          teacherName: d.teacherName || prev.teacherName,
          teacherDepartment: d.teacherDepartment || prev.teacherDepartment,
        }));
      }
    }

    window.addEventListener("tu_apply_profile_to_form", handleApplyProfile);
    window.addEventListener("tu_academic_profile_updated", handleApplyProfile);
    return () => {
      window.removeEventListener(
        "tu_apply_profile_to_form",
        handleApplyProfile
      );
      window.removeEventListener(
        "tu_academic_profile_updated",
        handleApplyProfile
      );
    };
  }, []);

  // --- Logo session-only management (not saved to localStorage per user request) ---
  useEffect(() => {
    // Logo is intentionally kept in memory-only and discarded on refresh/clear.
  }, [logoBase64, logoFilename, isMounted]);

  // --- Typst Preview Compiler ---
  const compilePreview = useCallback(async () => {
    if (documentType === "notices" || documentType === "calculator" || documentType === "batch") return;
    setCompiling(true);
    setCompileError("");
    try {
      const body = documentType === "index"
        ? {
            documentType,
            indexTitle,
            indexRows,
            format: "png",
            preview: true,
          }
        : {
            ...formData,
            logoBase64,
            format: "svg",
            preview: true,
          };

      const response = await fetch("/api/compile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.details || "Failed to render preview");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    } catch (err: unknown) {
      console.error(err);
      if (err instanceof Error) {
        setCompileError(err.message || "An error occurred during rendering");
      } else {
        setCompileError("An error occurred during rendering");
      }
    } finally {
      setCompiling(false);
    }
  }, [formData, logoBase64, documentType, indexTitle, indexRows]);

  // --- Real-time Typst compilation with debounce ---
  useEffect(() => {
    const handler = setTimeout(() => {
      compilePreview();
    }, 1500); // 1.5s debounce rate to prevent server overload

    return () => clearTimeout(handler);
  }, [compilePreview]);


  // --- Form Handlers ---
  const handleInputChange = (field: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSelectCourse = (course: TUCourse) => {
    setFormData((prev) => ({
      ...prev,
      subjectName: course.title,
      courseCode: course.code,
      program: course.program,
      semester: course.semesterName,
    }));
    if (documentType === "index" && (indexTitle === "Lab Index" || indexTitle === "")) {
      setIndexTitle(`${course.title} Lab Index`);
    }
  };

  const handleSelectCollege = (college: TUCollege) => {
    setFormData((prev) => ({
      ...prev,
      collegeName: college.name,
      collegeLocation: college.location,
      facultyOrInstitute: college.facultyOrInstitute || prev.facultyOrInstitute,
    }));
  };

  const handleReset = () => {
    const randomIdx = Math.floor(Math.random() * SPECIMEN_POOL.length);
    setFormData(SPECIMEN_POOL[randomIdx]);
    setLogoBase64("");
    setLogoFilename("");
    localStorage.removeItem("tu_coverpage_form");
    localStorage.removeItem("tu_coverpage_logo_base64");
    localStorage.removeItem("tu_coverpage_logo_filename");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // --- Logo Upload Handlers ---
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      processFile(files[0]);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.match(/image\/(png|jpg|jpeg|svg\+xml)/)) {
      alert("Invalid file format. Please upload PNG, JPG, JPEG, or SVG.");
      return;
    }

    // Skip compression for SVG
    if (file.type === "image/svg+xml") {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result && typeof e.target.result === "string") {
          setLogoBase64(e.target.result);
          setLogoFilename(file.name);
        }
      };
      reader.readAsDataURL(file);
      return;
    }

    // Compress raster images (PNG, JPG) using Canvas
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result && typeof e.target.result === "string") {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const MAX_WIDTH = 800;
          const MAX_HEIGHT = 800;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            // Convert to JPEG for smaller size, 70% quality
            const compressedBase64 = canvas.toDataURL("image/jpeg", 0.7);
            setLogoBase64(compressedBase64);
            setLogoFilename(file.name);
          } else {
            // Fallback if canvas fails
            setLogoBase64(e.target?.result as string);
            setLogoFilename(file.name);
          }
        };
        img.src = e.target.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleClearLogo = (e: React.MouseEvent) => {
    e.stopPropagation();
    setLogoBase64("");
    setLogoFilename("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // --- Download Handler ---
  const downloadDocument = async (format: string) => {
    if (!checkCanGenerate()) {
      return;
    }

    if (isDownloading.has(format)) return;
    setIsDownloading((prev) => new Set([...prev, format]));
    try {
      const body = documentType === "index"
        ? {
            documentType,
            indexTitle,
            indexRows,
            format,
          }
        : {
            ...formData,
            logoBase64,
            format,
          };

      const response = await fetch("/api/compile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        if (response.status === 429 && errData?.rateLimited) {
          recordRateLimitReached();
        }
        throw new Error(errData?.details || "Compilation failed");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      
      const fileExtension = format === "docx" ? "docx" : format === "typ" ? "typ" : format === "jpg" ? "jpeg" : format;
      const fileNamePrefix = documentType === "index"
        ? `TU_Lab_Index_${indexTitle.replace(/\s+/g, "_") || "LabIndex"}`
        : `TU_Coverpage_${formData.subjectName.replace(/\s+/g, "_") || "LabReport"}`;
      a.download = `${fileNamePrefix}.${fileExtension}`;
      
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      await recordSuccessfulGeneration(documentType === "index" ? "index" : "cover", format as any);
    } catch (err) {
      console.error("Download failed:", err);
      alert("Failed to export. Please try again.");
    } finally {
      setIsDownloading((prev) => {
        const next = new Set(prev);
        next.delete(format);
        return next;
      });
    }
  };

  // --- Hidden iframe print engine (Gold Standard for web printing) ---
  const handlePrint = async () => {
    if (!checkCanGenerate()) {
      return;
    }

    if (isDownloading.has("pdf")) return;
    setIsDownloading((prev) => new Set([...prev, "pdf"]));
    try {
      const body = documentType === "index"
        ? {
            documentType,
            indexTitle,
            indexRows,
            format: "pdf",
          }
        : {
            ...formData,
            logoBase64,
            format: "pdf",
          };

      const response = await fetch("/api/compile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        if (response.status === 429 && errData?.rateLimited) {
          recordRateLimitReached();
        }
        throw new Error(errData?.details || "Failed to compile PDF for printing");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      const iframe = document.createElement("iframe");
      iframe.style.position = "fixed";
      iframe.style.right = "0";
      iframe.style.bottom = "0";
      iframe.style.width = "0";
      iframe.style.height = "0";
      iframe.style.border = "0";
      iframe.src = url;
      document.body.appendChild(iframe);

      iframe.onload = () => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => {
          document.body.removeChild(iframe);
          URL.revokeObjectURL(url);
          setIsDownloading((prev) => {
            const next = new Set(prev);
            next.delete("pdf");
            return next;
          });
        }, 1500);
      };

      await recordSuccessfulGeneration(documentType === "index" ? "index" : "cover", "pdf");
    } catch (err) {
      console.error("Printing failed:", err);
      alert("Failed to print page.");
      setIsDownloading((prev) => {
        const next = new Set(prev);
        next.delete("pdf");
        return next;
      });
    }
  };

  // --- Lab Index Helpers ---
  const addIndexRow = () => {
    const nextSn = String(indexRows.length + 1);
    setIndexRows([...indexRows, { sn: nextSn, title: "", date: "", signature: "" }]);
  };

  const deleteIndexRow = (index: number) => {
    const updated = indexRows.filter((_, i) => i !== index).map((row, i) => ({
      ...row,
      sn: String(i + 1),
    }));
    setIndexRows(updated);
  };

  const moveIndexRow = (index: number, direction: "up" | "down") => {
    if (direction === "up" && index === 0) return;
    if (direction === "down" && index === indexRows.length - 1) return;

    const targetIndex = direction === "up" ? index - 1 : index + 1;
    const updated = [...indexRows];

    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;

    const final = updated.map((row, i) => ({
      ...row,
      sn: String(i + 1),
    }));

    setIndexRows(final);
  };

  const handleIndexRowChange = (index: number, field: keyof IndexRow, value: string) => {
    const updated = [...indexRows];
    updated[index] = { ...updated[index], [field]: value };
    setIndexRows(updated);
  };

  const clearAllIndexRows = () => {
    setIndexRows([]);
  };

  const handleApplyAIRows = (
    newRows: IndexRow[],
    newTitle?: string,
    mode: "replace" | "append" = "replace"
  ) => {
    if (newTitle && newTitle.trim()) {
      setIndexTitle(newTitle.trim());
    }
    if (mode === "append") {
      const startIndex = indexRows.length;
      const renumbered = newRows.map((r, i) => ({
        ...r,
        sn: String(startIndex + i + 1),
      }));
      setIndexRows([...indexRows, ...renumbered]);
    } else {
      setIndexRows(newRows);
    }
  };

  // --- UI Theme Switcher ---
  const toggleTheme = () => {
    const newDark = !darkMode;
    setDarkMode(newDark);
    if (newDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  };

  return (
    <div className="min-h-screen pb-24 sm:pb-12 transition-colors duration-300 bg-[#F9FAFB] dark:bg-zinc-950 font-sans text-[#111827] dark:text-neutral-50">
      
      {/* 1. Header / Navigation */}
      <header className="sticky top-0 z-40 w-full border-b border-gray-200 bg-white/95 dark:border-zinc-800/80 dark:bg-zinc-950/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 sm:h-[64px] max-w-7xl items-center justify-between px-4 sm:px-8">
          
          {/* Brand */}
          <div className="flex items-center space-x-3">
            <h1 id="app-title" className="font-bold tracking-tight text-base sm:text-xl leading-none">
              TU <span className="text-gray-400">Coverify</span>
            </h1>
          </div>

          {/* Right side controls */}
          <div className="flex items-center gap-2 sm:gap-4">

            {/* Status Indicator — dot only on mobile, full pill on sm+ */}
            <div className="flex items-center gap-1.5 rounded-full border border-gray-200 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-900 px-2 py-1 sm:px-3 sm:py-1.5">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  compiling ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500'
                }`}
              />
              <span className="hidden sm:block font-mono text-[11px] font-medium text-gray-500 dark:text-neutral-400 whitespace-nowrap">
                {compiling ? 'Compiling…' : 'Typst Active'}
              </span>
            </div>

            {/* Auth & Daily Quota Widget */}
            <AuthHeaderWidget />

            {/* Theme Toggle */}
            <button
              id="theme-toggle"
              onClick={toggleTheme}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-white hover:bg-gray-50 transition-all dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800 shrink-0"
              title="Toggle Light/Dark Theme"
            >
              {darkMode
                ? <Sun className="h-4 w-4 text-amber-500" />
                : <Moon className="h-4 w-4 text-zinc-600" />}
            </button>
          </div>

        </div>
      </header>

      {/* 2. Main Content Grid */}
      <main className="mx-auto mt-6 max-w-7xl px-4 sm:px-6 lg:px-8">
        <section className="mb-6 max-w-3xl">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Tribhuvan University lab report tools
          </h2>
          <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-neutral-400 sm:text-base">
            Create TU lab report cover pages, bulk covers, lab index tables, and B.Sc. CSIT SGPA and CGPA calculations online. Download clean, printable documents in the format used by Tribhuvan University students.
          </p>
        </section>
        
        {/* Document Type Selector (Desktop/Tablet) */}
        <div className="mb-6 hidden sm:flex rounded-xl bg-gray-200/70 p-1 dark:bg-zinc-900 shadow-inner overflow-x-auto custom-scrollbar">
          <button
            id="tab-cover"
            onClick={() => setDocumentType("cover")}
            className={`flex-1 min-w-[100px] flex items-center justify-center gap-1.5 py-2 px-2 sm:px-4 text-[11px] sm:text-sm font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
              documentType === "cover"
                ? "bg-white text-gray-950 shadow-sm dark:bg-zinc-800 dark:text-white"
                : "text-gray-500 hover:text-gray-950 dark:text-neutral-400 dark:hover:text-white"
            }`}
          >
            <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span>Cover Page</span>
          </button>
          <button
            id="tab-batch"
            onClick={() => setDocumentType("batch")}
            className={`flex-1 min-w-[120px] flex items-center justify-center gap-1.5 py-2 px-2 sm:px-4 text-[11px] sm:text-sm font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
              documentType === "batch"
                ? "bg-white text-gray-950 shadow-sm dark:bg-zinc-800 dark:text-white"
                : "text-gray-500 hover:text-gray-950 dark:text-neutral-400 dark:hover:text-white"
            }`}
          >
            <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span>Bulk Cover</span>
          </button>
          <button
            id="tab-index"
            onClick={() => setDocumentType("index")}
            className={`flex-1 min-w-[100px] flex items-center justify-center gap-1.5 py-2 px-2 sm:px-4 text-[11px] sm:text-sm font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
              documentType === "index"
                ? "bg-white text-gray-950 shadow-sm dark:bg-zinc-800 dark:text-white"
                : "text-gray-500 hover:text-gray-950 dark:text-neutral-400 dark:hover:text-white"
            }`}
          >
            <List className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span>Lab Index</span>
          </button>
          <button
            id="tab-calculator"
            onClick={() => setDocumentType("calculator")}
            className={`flex-1 min-w-[120px] flex items-center justify-center gap-1.5 py-2 px-2 sm:px-4 text-[11px] sm:text-sm font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
              documentType === "calculator"
                ? "bg-white text-gray-950 shadow-sm dark:bg-zinc-800 dark:text-white"
                : "text-gray-500 hover:text-gray-950 dark:text-neutral-400 dark:hover:text-white"
            }`}
          >
            <Calculator className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span>SGPA &amp; CGPA</span>
          </button>
          <button
            id="tab-notices"
            onClick={() => setDocumentType("notices")}
            className={`flex-1 min-w-[100px] flex items-center justify-center gap-1.5 py-2 px-2 sm:px-4 text-[11px] sm:text-sm font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
              documentType === "notices"
                ? "bg-white text-gray-950 shadow-sm dark:bg-zinc-800 dark:text-white"
                : "text-gray-500 hover:text-gray-950 dark:text-neutral-400 dark:hover:text-white"
            }`}
          >
            <Bell className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span>TU Notices</span>
          </button>
        </div>

        {documentType === "notices" ? (
          <div className="space-y-6">
            {/* Full Width TU Notices Section */}
            <TUNoticesSection />
          </div>
        ) : documentType === "calculator" ? (
          <div className="space-y-6">
            {/* Full Width TU CSIT SGPA and CGPA Calculator */}
            <TUGPACalculator />
          </div>
        ) : documentType === "batch" ? (
          <div className="space-y-6">
            {/* Full Width CR / Class Representative Bulk Generator */}
            <CRBulkCoverGenerator
              initialClassInfo={{
                collegeName: formData.collegeName || "Amrit Science Campus",
                collegeLocation: formData.collegeLocation || "Lainchaur, Kathmandu",
                facultyOrInstitute: formData.facultyOrInstitute || "Institute of Science and Technology",
                subjectName: formData.subjectName || "Microprocessor",
                courseCode: formData.courseCode || "CSC 167",
                program: formData.program || "B.Sc. CSIT",
                semester: formData.semester || "Second Semester",
                batch: formData.batch || "2082",
                teacherName: formData.teacherName || "Mr. Kiran Joshi",
                teacherDepartment: formData.teacherDepartment || "Department of CSIT",
                logoBase64: logoBase64 || undefined,
              }}
              onSyncWithSingle={() => ({
                collegeName: formData.collegeName,
                collegeLocation: formData.collegeLocation,
                facultyOrInstitute: formData.facultyOrInstitute,
                subjectName: formData.subjectName,
                courseCode: formData.courseCode,
                program: formData.program,
                semester: formData.semester,
                batch: formData.batch,
                teacherName: formData.teacherName,
                teacherDepartment: formData.teacherDepartment,
                logoBase64: logoBase64 || undefined,
              })}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          
          {/* --- LEFT SIDE: FORM & EXPORTS (7 Columns) --- */}
          <div className="space-y-6 lg:col-span-7">
            
            {/* Interactive Input Form */}
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-zinc-800/80 dark:bg-zinc-900 shadow-sm"
            >

              {documentType === "cover" ? (
                <>
                  <div className="flex items-center justify-between border-b border-gray-100 pb-4 dark:border-zinc-800">
                    <div className="flex items-center space-x-2">
                      <FileText className="h-4 w-4 text-gray-500" />
                      <h3 className="font-bold text-xs uppercase tracking-wider text-gray-400">Cover Page Fields</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDocumentType("batch")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-[11px] font-semibold text-gray-700 hover:border-black hover:bg-white dark:border-zinc-800 dark:bg-zinc-800 dark:text-neutral-200 dark:hover:border-zinc-600 transition-colors shadow-2xs cursor-pointer"
                      title="Generate for entire class with a CSV spreadsheet"
                    >
                      <Users className="h-3 w-3" />
                      <span>Bulk Cover</span>
                    </button>
                  </div>

                  {/* Form Layout: Grouped Sections */}
                  <div className="mt-6 space-y-6">
                    
                    {/* Group A: Campus & Location */}
                    <div className="space-y-4">
                      <div className="flex items-center space-x-2 border-b border-gray-100 pb-2.5 dark:border-zinc-800/80">
                        <div className="h-4 w-1 rounded-full bg-black dark:bg-white" />
                        <h4 className="text-[11px] uppercase tracking-wider font-bold text-gray-500 dark:text-neutral-400">1. College & Faculty Info</h4>
                      </div>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-gray-700 dark:text-neutral-300">Faculty / Institute</label>
                          <input
                            id="faculty-institute-input"
                            type="text"
                            value={formData.facultyOrInstitute}
                            onChange={(e) => handleInputChange("facultyOrInstitute", e.target.value)}
                            className="mt-1.5 w-full rounded-lg border border-gray-200 bg-gray-50/50 px-3.5 py-2 text-sm text-gray-950 placeholder:text-gray-400 focus:bg-white focus:border-black focus:ring-2 focus:ring-black/5 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-neutral-100 dark:placeholder:text-zinc-600 dark:focus:bg-zinc-950 dark:focus:border-white dark:focus:ring-white/5 transition-all"
                            placeholder="e.g. Institute of Science and Technology"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 dark:text-neutral-300">College Name</label>
                          <div className="mt-1.5">
                            <TUCollegeAutocomplete
                              id="college-name-input"
                              value={formData.collegeName}
                              onChange={(val) => handleInputChange("collegeName", val)}
                              onSelectCollege={handleSelectCollege}
                              className="w-full rounded-lg border border-gray-200 bg-gray-50/50 px-3.5 py-2 text-sm text-gray-950 placeholder:text-gray-400 focus:bg-white focus:border-black focus:ring-2 focus:ring-black/5 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-neutral-100 dark:placeholder:text-zinc-600 dark:focus:bg-zinc-950 dark:focus:border-white dark:focus:ring-white/5 transition-all"
                              placeholder="e.g. Amrit Science Campus"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 dark:text-neutral-300">College Location</label>
                          <input
                            id="college-location-input"
                            type="text"
                            value={formData.collegeLocation}
                            onChange={(e) => handleInputChange("collegeLocation", e.target.value)}
                            className="mt-1.5 w-full rounded-lg border border-gray-200 bg-gray-50/50 px-3.5 py-2 text-sm text-gray-950 placeholder:text-gray-400 focus:bg-white focus:border-black focus:ring-2 focus:ring-black/5 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-neutral-100 dark:placeholder:text-zinc-600 dark:focus:bg-zinc-950 dark:focus:border-white dark:focus:ring-white/5 transition-all"
                            placeholder="e.g. Lainchaur, Kathmandu"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Group B: Academic / Report Info */}
                    <div className="border-t border-gray-100 pt-5 dark:border-zinc-800">
                      <div className="flex items-center space-x-2 border-b border-gray-100 pb-2.5 dark:border-zinc-800/80">
                        <div className="h-4 w-1 rounded-full bg-black dark:bg-white" />
                        <h4 className="text-[11px] uppercase tracking-wider font-bold text-gray-500 dark:text-neutral-400">2. Subject Details</h4>
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-gray-700 dark:text-neutral-300">
                            Subject Name
                          </label>
                          <div className="mt-1.5">
                            <TUCourseAutocomplete
                              id="subject-name-input"
                              value={formData.subjectName}
                              onChange={(val) => handleInputChange("subjectName", val)}
                              onSelectCourse={handleSelectCourse}
                              searchType="title"
                              placeholder="e.g. Microprocessor, C Programming, Discrete Structure..."
                              className="w-full rounded-lg border border-gray-200 bg-gray-50/50 px-3.5 py-2 text-sm text-gray-950 placeholder:text-gray-400 focus:bg-white focus:border-black focus:ring-2 focus:ring-black/5 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-neutral-100 dark:placeholder:text-zinc-600 dark:focus:bg-zinc-950 dark:focus:border-white dark:focus:ring-white/5 transition-all"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 dark:text-neutral-300">
                            Course Code
                          </label>
                          <input
                            id="course-code-input"
                            type="text"
                            value={formData.courseCode}
                            onChange={(e) => handleInputChange("courseCode", e.target.value)}
                            className="mt-1.5 w-full rounded-lg border border-gray-200 bg-gray-50/50 px-3.5 py-2 text-sm text-gray-950 placeholder:text-gray-400 focus:bg-white focus:border-black focus:ring-2 focus:ring-black/5 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-neutral-100 dark:placeholder:text-zinc-600 dark:focus:bg-zinc-950 dark:focus:border-white dark:focus:ring-white/5 transition-all"
                            placeholder="e.g. CSC167"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 dark:text-neutral-300">Program / Degree</label>
                          <input
                            id="program-input"
                            type="text"
                            value={formData.program}
                            onChange={(e) => handleInputChange("program", e.target.value)}
                            className="mt-1.5 w-full rounded-lg border border-gray-200 bg-gray-50/50 px-3.5 py-2 text-sm text-gray-950 placeholder:text-gray-400 focus:bg-white focus:border-black focus:ring-2 focus:ring-black/5 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-neutral-100 dark:placeholder:text-zinc-600 dark:focus:bg-zinc-950 dark:focus:border-white dark:focus:ring-white/5 transition-all"
                            placeholder="e.g. B.Sc. CSIT"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Group C: Student Specific Info */}
                    <div className="border-t border-gray-100 pt-5 dark:border-zinc-800">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-2.5 dark:border-zinc-800/80">
                        <div className="flex items-center space-x-2">
                          <div className="h-4 w-1 rounded-full bg-black dark:bg-white" />
                          <h4 className="text-[11px] uppercase tracking-wider font-bold text-gray-500 dark:text-neutral-400">3. Your Details</h4>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {user ? (
                            <>
                              <button
                                id="btn-sync-profile-data"
                                type="button"
                                onClick={() => {
                                  if (userProfile) {
                                    setFormData((prev) => ({
                                      ...prev,
                                      studentName:
                                        userProfile.studentName ||
                                        userProfile.displayName ||
                                        prev.studentName,
                                      collegeName:
                                        userProfile.collegeName ||
                                        prev.collegeName,
                                      collegeLocation:
                                        userProfile.collegeLocation ||
                                        prev.collegeLocation,
                                      facultyOrInstitute:
                                        userProfile.facultyOrInstitute ||
                                        prev.facultyOrInstitute,
                                      program:
                                        userProfile.program || prev.program,
                                      semester:
                                        userProfile.semester || prev.semester,
                                      rollNumber:
                                        userProfile.rollNumber || prev.rollNumber,
                                      regdNumber:
                                        userProfile.regdNumber || prev.regdNumber,
                                      examRollNumber:
                                        userProfile.examRollNumber ||
                                        prev.examRollNumber,
                                      batch: userProfile.batch || prev.batch,
                                      teacherName:
                                        userProfile.teacherName || prev.teacherName,
                                      teacherDepartment:
                                        userProfile.teacherDepartment ||
                                        prev.teacherDepartment,
                                    }));
                                  } else {
                                    setShowProfileModal(true);
                                  }
                                }}
                                className="inline-flex items-center gap-1 rounded-md bg-neutral-100 dark:bg-zinc-800 hover:bg-neutral-200 dark:hover:bg-zinc-700 px-2 py-1 text-[11px] font-medium text-neutral-800 dark:text-zinc-200 transition-colors cursor-pointer"
                                title="Fill fields with your saved profile details"
                              >
                                <UserCheck className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                                <span>Load Profile</span>
                              </button>

                              <button
                                id="btn-open-edit-profile-form"
                                type="button"
                                onClick={() => setShowProfileModal(true)}
                                className="inline-flex items-center gap-1 rounded-md border border-neutral-300 dark:border-zinc-700 hover:border-black dark:hover:border-white bg-white dark:bg-zinc-900 px-2 py-1 text-[11px] font-semibold text-neutral-900 dark:text-white transition-colors cursor-pointer"
                                title="Open full Student Academic Profile form to record Name, College, Roll No, Regd No"
                              >
                                <GraduationCap className="h-3 w-3" />
                                <span>Edit Profile Form</span>
                              </button>
                            </>
                          ) : (
                            <button
                              id="btn-signin-to-save-profile"
                              type="button"
                              onClick={() => setShowProfileModal(true)}
                              className="inline-flex items-center gap-1 rounded-md text-[11px] font-medium text-neutral-500 hover:text-neutral-900 dark:text-zinc-400 dark:hover:text-white cursor-pointer"
                            >
                              <span>Sign in to save profile</span>
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 dark:text-neutral-300">Student Name</label>
                          <input
                            id="student-name-input"
                            type="text"
                            value={formData.studentName}
                            onChange={(e) => handleInputChange("studentName", e.target.value)}
                            className="mt-1.5 w-full rounded-lg border border-gray-200 bg-gray-50/50 px-3.5 py-2 text-sm text-gray-950 placeholder:text-gray-400 focus:bg-white focus:border-black focus:ring-2 focus:ring-black/5 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-neutral-100 dark:placeholder:text-zinc-600 dark:focus:bg-zinc-950 dark:focus:border-white dark:focus:ring-white/5 transition-all"
                            placeholder="e.g. Ankit Khatri KC"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 dark:text-neutral-300">Roll Number</label>
                          <input
                            id="roll-number-input"
                            type="text"
                            value={formData.rollNumber}
                            onChange={(e) => handleInputChange("rollNumber", e.target.value)}
                            className="mt-1.5 w-full rounded-lg border border-gray-200 bg-gray-50/50 px-3.5 py-2 text-sm text-gray-950 placeholder:text-gray-400 focus:bg-white focus:border-black focus:ring-2 focus:ring-black/5 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-neutral-100 dark:placeholder:text-zinc-600 dark:focus:bg-zinc-950 dark:focus:border-white dark:focus:ring-white/5 transition-all"
                            placeholder="e.g. 09/82"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 dark:text-neutral-300">Semester</label>
                          <input
                            id="semester-input"
                            type="text"
                            value={formData.semester}
                            onChange={(e) => handleInputChange("semester", e.target.value)}
                            className="mt-1.5 w-full rounded-lg border border-gray-200 bg-gray-50/50 px-3.5 py-2 text-sm text-gray-950 placeholder:text-gray-400 focus:bg-white focus:border-black focus:ring-2 focus:ring-black/5 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-neutral-100 dark:placeholder:text-zinc-600 dark:focus:bg-zinc-950 dark:focus:border-white dark:focus:ring-white/5 transition-all"
                            placeholder="e.g. Second Semester"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 dark:text-neutral-300">Batch Year</label>
                          <input
                            id="batch-input"
                            type="text"
                            value={formData.batch}
                            onChange={(e) => handleInputChange("batch", e.target.value)}
                            className="mt-1.5 w-full rounded-lg border border-gray-200 bg-gray-50/50 px-3.5 py-2 text-sm text-gray-950 placeholder:text-gray-400 focus:bg-white focus:border-black focus:ring-2 focus:ring-black/5 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-neutral-100 dark:placeholder:text-zinc-600 dark:focus:bg-zinc-950 dark:focus:border-white dark:focus:ring-white/5 transition-all"
                            placeholder="e.g. 2082"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 dark:text-neutral-300">TU Registration No.</label>
                          <input
                            id="regd-number-input"
                            type="text"
                            value={formData.regdNumber}
                            onChange={(e) => handleInputChange("regdNumber", e.target.value)}
                            className="mt-1.5 w-full rounded-lg border border-gray-200 bg-gray-50/50 px-3.5 py-2 text-sm text-gray-950 placeholder:text-gray-400 focus:bg-white focus:border-black focus:ring-2 focus:ring-black/5 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-neutral-100 dark:placeholder:text-zinc-600 dark:focus:bg-zinc-950 dark:focus:border-white dark:focus:ring-white/5 transition-all"
                            placeholder="e.g. 5-2-1234-567-2025"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 dark:text-neutral-300">TU Exam Roll No.</label>
                          <input
                            id="exam-roll-number-input"
                            type="text"
                            value={formData.examRollNumber}
                            onChange={(e) => handleInputChange("examRollNumber", e.target.value)}
                            className="mt-1.5 w-full rounded-lg border border-gray-200 bg-gray-50/50 px-3.5 py-2 text-sm text-gray-950 placeholder:text-gray-400 focus:bg-white focus:border-black focus:ring-2 focus:ring-black/5 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-neutral-100 dark:placeholder:text-zinc-600 dark:focus:bg-zinc-950 dark:focus:border-white dark:focus:ring-white/5 transition-all"
                            placeholder="e.g. 820015"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Group D: Teacher Info */}
                    <div className="border-t border-gray-100 pt-5 dark:border-zinc-800">
                      <div className="flex items-center space-x-2 border-b border-gray-100 pb-2.5 dark:border-zinc-800/80">
                        <div className="h-4 w-1 rounded-full bg-black dark:bg-white" />
                        <h4 className="text-[11px] uppercase tracking-wider font-bold text-gray-500 dark:text-neutral-400">4. Teacher</h4>
                      </div>
                      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 dark:text-neutral-300">Teacher / Supervisor Name</label>
                          <input
                            id="teacher-name-input"
                            type="text"
                            value={formData.teacherName}
                            onChange={(e) => handleInputChange("teacherName", e.target.value)}
                            className="mt-1.5 w-full rounded-lg border border-gray-200 bg-gray-50/50 px-3.5 py-2 text-sm text-gray-950 placeholder:text-gray-400 focus:bg-white focus:border-black focus:ring-2 focus:ring-black/5 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-neutral-100 dark:placeholder:text-zinc-600 dark:focus:bg-zinc-950 dark:focus:border-white dark:focus:ring-white/5 transition-all"
                            placeholder="e.g. Mr. Kiran Joshi"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 dark:text-neutral-300">Department</label>
                          <input
                            id="teacher-department-input"
                            type="text"
                            value={formData.teacherDepartment || ""}
                            onChange={(e) => handleInputChange("teacherDepartment", e.target.value)}
                            className="mt-1.5 w-full rounded-lg border border-gray-200 bg-gray-50/50 px-3.5 py-2 text-sm text-gray-950 placeholder:text-gray-400 focus:bg-white focus:border-black focus:ring-2 focus:ring-black/5 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-neutral-100 dark:placeholder:text-zinc-600 dark:focus:bg-zinc-950 dark:focus:border-white dark:focus:ring-white/5 transition-all"
                            placeholder="e.g. Department of CSIT"
                          />
                        </div>
                      </div>
                    </div>

                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between border-b border-gray-100 pb-4 dark:border-zinc-800">
                    <div className="flex items-center space-x-2">
                      <List className="h-4 w-4 text-gray-500" />
                      <h3 className="font-bold text-xs uppercase tracking-wider text-gray-400">Lab Index Fields</h3>
                    </div>
                    <button
                      onClick={clearAllIndexRows}
                      className="text-[10px] font-bold text-gray-500 hover:text-red-500 flex items-center gap-1.5 transition-colors border border-gray-200 dark:border-zinc-800 px-2 py-1 rounded bg-gray-50 dark:bg-zinc-950 hover:bg-red-50 dark:hover:bg-red-950/20 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      Clear All Rows
                    </button>
                  </div>

                  <div className="mt-4">
                    <LabIndexAIAssistant
                      currentIndexTitle={indexTitle}
                      onApplyRows={handleApplyAIRows}
                    />
                  </div>

                  <div className="mt-6 space-y-6">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-neutral-300">Index Table Title</label>
                      <input
                        id="index-title-input"
                        type="text"
                        value={indexTitle}
                        onChange={(e) => setIndexTitle(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-gray-200 bg-gray-50/50 px-3.5 py-2 text-sm text-gray-950 placeholder:text-gray-400 focus:bg-white focus:border-black focus:ring-2 focus:ring-black/5 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-neutral-100 transition-all"
                        placeholder="e.g. Lab Index"
                      />
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center justify-between border-b border-gray-100 pb-2.5 dark:border-zinc-800/80">
                        <h4 className="text-[11px] uppercase tracking-wider font-bold text-gray-500 dark:text-neutral-400">Index Rows ({indexRows.length})</h4>
                        <button
                          onClick={addIndexRow}
                          className="text-[10px] font-bold text-white bg-black dark:bg-white dark:text-black hover:opacity-80 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                          Add Row
                        </button>
                      </div>

                      <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                        {indexRows.map((row, i) => (
                          <div 
                            key={i} 
                            className="p-3 rounded-xl border border-gray-100 bg-gray-50/50 dark:border-zinc-800 dark:bg-zinc-950/30 flex flex-col gap-2.5 relative group/row"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-gray-400">Row #{row.sn}</span>
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => moveIndexRow(i, "up")}
                                  disabled={i === 0}
                                  className="h-6 w-6 rounded border border-gray-200 dark:border-zinc-800 hover:bg-white dark:hover:bg-zinc-800 flex items-center justify-center text-gray-500 disabled:opacity-30 transition-all cursor-pointer"
                                  title="Move Up"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  onClick={() => moveIndexRow(i, "down")}
                                  disabled={i === indexRows.length - 1}
                                  className="h-6 w-6 rounded border border-gray-200 dark:border-zinc-800 hover:bg-white dark:hover:bg-zinc-800 flex items-center justify-center text-gray-500 disabled:opacity-30 transition-all cursor-pointer"
                                  title="Move Down"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  onClick={() => deleteIndexRow(i)}
                                  className="h-6 w-6 rounded border border-gray-200 dark:border-zinc-800 hover:bg-red-50 dark:hover:bg-red-950/30 text-gray-500 hover:text-red-500 flex items-center justify-center transition-all cursor-pointer"
                                  title="Delete Row"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                              <div className="md:col-span-8">
                                <label className="block text-[10px] font-bold uppercase text-gray-400 dark:text-neutral-500 mb-1">Experiment/Report Title</label>
                                <textarea
                                  value={row.title}
                                  onChange={(e) => handleIndexRowChange(i, "title", e.target.value)}
                                  rows={3}
                                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-950 placeholder:text-gray-400 focus:border-black focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-neutral-100 transition-all resize-none"
                                  placeholder="e.g. To design and verify operation of half adder..."
                                />
                              </div>
                              <div className="md:col-span-4">
                                <label className="block text-[10px] font-bold uppercase text-gray-400 dark:text-neutral-500 mb-1">Date (Optional)</label>
                                <input
                                  type="text"
                                  value={row.date}
                                  onChange={(e) => handleIndexRowChange(i, "date", e.target.value)}
                                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-950 placeholder:text-gray-400 focus:border-black focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-neutral-100 transition-all"
                                  placeholder="e.g. 2082-03-12"
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {indexRows.length === 0 && (
                        <div className="text-center py-8 rounded-xl border border-dashed border-gray-200 dark:border-zinc-800 bg-gray-50/50 dark:bg-zinc-950/20">
                          <p className="text-xs text-gray-400">No index rows added yet.</p>
                          <button
                            onClick={addIndexRow}
                            className="mt-2 text-xs font-bold text-black dark:text-white underline"
                          >
                            Add your first row
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </motion.div>

            {/* Bento Card 3: College Logo Upload (Only visible in Cover Page mode) */}
            {documentType === "cover" && (
              <motion.div 
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1 }}
                className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-zinc-800/80 dark:bg-zinc-900 shadow-sm"
              >
                <div className="flex items-center space-x-2 border-b border-gray-100 pb-4 dark:border-zinc-800">
                  <ImageIcon className="h-4 w-4 text-gray-500" />
                  <h3 className="font-bold text-xs uppercase tracking-wider text-gray-400">College Logo</h3>
                </div>

                <div className="mt-4 flex flex-col sm:flex-row items-center gap-5">
                  {/* Drag-and-Drop Area */}
                  <div 
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={handleDrag}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`relative flex-1 w-full h-32 flex flex-col items-center justify-center rounded-xl border border-dashed transition-all cursor-pointer ${
                      dragActive 
                        ? "border-black bg-gray-50 dark:border-white dark:bg-zinc-800/50" 
                        : "border-gray-200 hover:border-black hover:bg-gray-50/50 dark:border-zinc-800 dark:hover:border-zinc-700 dark:hover:bg-zinc-800/30"
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      id="logo-upload-input"
                      type="file"
                      accept=".png,.jpg,.jpeg,.svg"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <UploadCloud className="h-6 w-6 text-gray-400 mb-1" />
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-neutral-300">Drag & drop logo here</p>
                    <p className="text-[9px] text-gray-400 mt-0.5">PNG, JPG, JPEG, or SVG up to 2MB</p>
                  </div>

                  {/* Thumbnail Preview Card */}
                  <div className="w-full sm:w-40 h-32 flex flex-col items-center justify-center rounded-xl border border-gray-100 bg-gray-50/50 dark:border-zinc-800 dark:bg-zinc-950/80 p-3 shrink-0 relative">
                    {logoBase64 ? (
                      <>
                        <div className="relative h-16 w-16 bg-white p-1 rounded border border-gray-200 flex items-center justify-center">
                          <img 
                            id="logo-preview-thumbnail"
                            src={logoBase64} 
                            alt="Uploaded College Logo" 
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>
                        <span className="text-[9px] text-gray-500 truncate w-32 mt-1.5 text-center font-medium">{logoFilename}</span>
                        <button
                          id="clear-logo-btn"
                          onClick={handleClearLogo}
                          className="absolute top-1.5 right-1.5 h-5 w-5 flex items-center justify-center bg-red-50 hover:bg-red-100 text-red-600 rounded-full transition-colors text-[10px] font-bold"
                          title="Remove Logo"
                        >
                          ×
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="relative h-16 w-16 bg-white p-2 rounded border border-gray-200 flex items-center justify-center dark:bg-zinc-900 dark:border-zinc-800">
                          <img 
                            src="/default_college_logo.svg" 
                            alt="Default College Logo" 
                            className="max-h-full max-w-full object-contain filter dark:invert"
                          />
                        </div>
                        <span className="text-[9px] text-gray-400 mt-1.5 text-center font-bold uppercase tracking-wider">Default Logo</span>
                      </>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {/* Bento Card 4: Export Options Grid */}
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.15 }}
              className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-zinc-800/80 dark:bg-zinc-900 shadow-sm"
            >
              <div className="flex items-center space-x-2 border-b border-gray-100 pb-4 dark:border-zinc-800">
                <Download className="h-4 w-4 text-gray-500" />
                <h3 className="font-bold text-xs uppercase tracking-wider text-gray-400">
                  {documentType === "index" ? "Download Lab Index" : "Download Cover Page"}
                </h3>
              </div>

              {/* Download Buttons Matrix */}
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
                
                {/* PDF */}
                <button
                  id="export-pdf-btn"
                  onClick={() => downloadDocument("pdf")}
                  disabled={isDownloading.has("pdf") || compiling}
                  className="flex flex-col items-center justify-center rounded-xl border border-gray-100 bg-white p-3 hover:border-black dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-700 transition-all cursor-pointer group disabled:opacity-50 disabled:pointer-events-none"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-600 group-hover:scale-105 transition-transform dark:bg-red-500/10 dark:text-red-400">
                    {isDownloading.has("pdf") ? <RefreshCw className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
                  </div>
                  <span className="mt-2 text-[10px] font-bold uppercase tracking-wider text-gray-900 dark:text-neutral-200">PDF</span>
                  <span className="text-[8px] text-gray-400 font-semibold uppercase mt-0.5">Print</span>
                </button>

                {/* DOCX */}
                <button
                  id="export-docx-btn"
                  onClick={() => downloadDocument("docx")}
                  disabled={isDownloading.has("docx") || compiling}
                  className="flex flex-col items-center justify-center rounded-xl border border-gray-100 bg-white p-3 hover:border-black dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-700 transition-all cursor-pointer group disabled:opacity-50 disabled:pointer-events-none"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-600 group-hover:scale-105 transition-transform dark:bg-blue-500/10 dark:text-blue-400">
                    {isDownloading.has("docx") ? <RefreshCw className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
                  </div>
                  <span className="mt-2 text-[10px] font-bold uppercase tracking-wider text-gray-900 dark:text-neutral-200">DOCX</span>
                  <span className="text-[8px] text-gray-400 font-semibold uppercase mt-0.5">Word</span>
                </button>

                {/* PNG */}
                <button
                  id="export-png-btn"
                  onClick={() => downloadDocument("png")}
                  disabled={isDownloading.has("png") || compiling}
                  className="flex flex-col items-center justify-center rounded-xl border border-gray-100 bg-white p-3 hover:border-black dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-700 transition-all cursor-pointer group disabled:opacity-50 disabled:pointer-events-none"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 group-hover:scale-105 transition-transform dark:bg-emerald-500/10 dark:text-emerald-400">
                    {isDownloading.has("png") ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4" />}
                  </div>
                  <span className="mt-2 text-[10px] font-bold uppercase tracking-wider text-gray-900 dark:text-neutral-200">PNG</span>
                  <span className="text-[8px] text-gray-400 font-semibold uppercase mt-0.5">Image</span>
                </button>

                {/* JPG */}
                <button
                  id="export-jpg-btn"
                  onClick={() => downloadDocument("jpg")}
                  disabled={isDownloading.has("jpg") || compiling}
                  className="flex flex-col items-center justify-center rounded-xl border border-gray-100 bg-white p-3 hover:border-black dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-700 transition-all cursor-pointer group disabled:opacity-50 disabled:pointer-events-none"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-50 text-amber-600 group-hover:scale-105 transition-transform dark:bg-amber-500/10 dark:text-amber-400">
                    {isDownloading.has("jpg") ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4" />}
                  </div>
                  <span className="mt-2 text-[10px] font-bold uppercase tracking-wider text-gray-900 dark:text-neutral-200">JPG</span>
                  <span className="text-[8px] text-gray-400 font-semibold uppercase mt-0.5">Web</span>
                </button>

                {/* Typst source code */}
                <button
                  id="export-typst-btn"
                  onClick={() => downloadDocument("typ")}
                  disabled={isDownloading.has("typ") || compiling}
                  className="flex flex-col items-center justify-center rounded-xl border border-gray-100 bg-white p-3 hover:border-black dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-700 transition-all cursor-pointer group disabled:opacity-50 disabled:pointer-events-none"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 text-zinc-900 group-hover:scale-105 transition-transform dark:bg-zinc-800 dark:text-zinc-100">
                    {isDownloading.has("typ") ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Code className="h-4 w-4" />}
                  </div>
                  <span className="mt-2 text-[10px] font-bold uppercase tracking-wider text-gray-900 dark:text-neutral-200">SOURCE</span>
                  <span className="text-[8px] text-gray-400 font-semibold uppercase mt-0.5">Typst</span>
                </button>

              </div>
            </motion.div>

          </div>

          {/* --- RIGHT SIDE: LIVE COVER PAGE PREVIEW (5 Columns) --- */}
          <div className="lg:col-span-5 lg:sticky lg:top-22 space-y-4">
            
            {/* Live Preview Bento Card */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              className="rounded-2xl border border-gray-200 bg-white dark:border-zinc-800/80 dark:bg-zinc-900 shadow-sm overflow-hidden"
            >
              
              {/* Preview Header & Action Menu */}
              <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-zinc-800">
                <div className="flex items-center space-x-2">
                  <Eye className="h-4 w-4 text-gray-500" />
                  <span className="font-bold text-xs uppercase tracking-wider text-gray-400">Live Preview</span>
                </div>

                <div className="flex items-center space-x-2">
                  {/* Zoom Controls */}
                  <div className="flex items-center space-x-1 rounded-full border border-gray-200 bg-gray-50 p-0.5 dark:border-zinc-800 dark:bg-zinc-950">
                    <button
                      id="zoom-out-btn"
                      onClick={() => setZoomLevel((z) => Math.max(50, z - 10))}
                      className="rounded-full p-1 hover:bg-white dark:hover:bg-zinc-800 text-gray-500 hover:text-black dark:text-neutral-400 dark:hover:text-white transition-all"
                      title="Zoom Out"
                    >
                      <ZoomOut className="h-3.5 w-3.5" />
                    </button>
                    <span className="px-1.5 font-mono text-[10px] font-bold text-gray-500">
                      {zoomLevel}%
                    </span>
                    <button
                      id="zoom-in-btn"
                      onClick={() => setZoomLevel((z) => Math.min(150, z + 10))}
                      className="rounded-full p-1 hover:bg-white dark:hover:bg-zinc-800 text-gray-500 hover:text-black dark:text-neutral-400 dark:hover:text-white transition-all"
                      title="Zoom In"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Preview Document Canvas */}
              <div className="relative flex min-h-[580px] items-center justify-center bg-[#F3F4F6] p-6 dark:bg-zinc-950/70 overflow-auto">
                
                {/* Loader Overlay */}
                <AnimatePresence>
                  {compiling && (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/70 backdrop-blur-[2px] dark:bg-zinc-900/70"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-black text-white dark:bg-white dark:text-black shadow-md animate-spin mb-3">
                        <RefreshCw className="h-5 w-5" />
                      </div>
                      <p className="font-mono text-xs font-semibold text-neutral-700 dark:text-neutral-300">Generating Preview...</p>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Compilation Error Notice */}
                {compileError && (
                  <div className="absolute inset-x-6 top-6 z-20 flex items-start space-x-3 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800 shadow-sm dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400 animate-fade-in">
                    <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold">Compilation Error</p>
                      <p className="text-[11px] font-mono mt-1 text-red-600 dark:text-red-400 break-all leading-relaxed">{compileError}</p>
                    </div>
                  </div>
                )}

                {/* Document Stage */}
                <div 
                  id="preview-stage-container"
                  className="rounded bg-white shadow-xl border border-neutral-200/50 transition-all duration-300 origin-center max-w-full"
                  style={{ transform: `scale(${zoomLevel / 100})` }}
                >
                  {previewUrl ? (
                    <img 
                      id="preview-rendered-image"
                      src={previewUrl} 
                      alt="TU Cover Page Preview" 
                      className="h-auto w-[420px] max-w-full select-none"
                      draggable={false}
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    // Placeholder card layout (Skeleton)
                    <div className="flex w-[390px] max-w-full aspect-[1/1.414] flex-col justify-between p-4 sm:p-8 text-neutral-300">
                      <div className="flex justify-between items-center">
                        <div className="h-8 w-8 sm:h-10 sm:w-10 rounded bg-neutral-200 animate-pulse shrink-0" />
                        <div className="space-y-2 flex-1 mx-2 sm:mx-4">
                          <div className="h-3 sm:h-4 w-3/4 rounded bg-neutral-200 animate-pulse mx-auto" />
                          <div className="h-2 sm:h-3 w-1/2 rounded bg-neutral-200 animate-pulse mx-auto" />
                        </div>
                        <div className="h-8 w-8 sm:h-10 sm:w-10 rounded bg-neutral-200 animate-pulse shrink-0" />
                      </div>
                      <div className="space-y-3">
                        <div className="h-2 w-full rounded bg-neutral-200 animate-pulse" />
                        <div className="h-2 w-full rounded bg-neutral-200 animate-pulse" />
                        <div className="h-2 w-2/3 rounded bg-neutral-200 animate-pulse" />
                      </div>
                      <div className="flex justify-between gap-4">
                        <div className="space-y-2 w-1/2">
                          <div className="h-2 sm:h-3 w-2/3 rounded bg-neutral-200 animate-pulse" />
                          <div className="h-2 sm:h-3 w-3/4 rounded bg-neutral-200 animate-pulse" />
                          <div className="h-2 sm:h-3 w-1/2 rounded bg-neutral-200 animate-pulse" />
                        </div>
                        <div className="space-y-2 w-1/3">
                          <div className="h-2 sm:h-3 w-full rounded bg-neutral-200 animate-pulse" />
                          <div className="h-8 sm:h-10 w-full rounded bg-neutral-200 animate-pulse" />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

              </div>

              {/* Preview Footer / Information */}
              <div className="bg-white px-5 py-3 border-t border-gray-100 dark:bg-zinc-900/50 dark:border-zinc-800 text-[10px] text-gray-400 uppercase tracking-widest text-center font-bold leading-normal">
                Made by Ankit Khatri KC
              </div>

            </motion.div>

          </div>

        </div>
        )}

      </main>

      {/* 3. Mobile App Bottom Navigation (Only Mobile View) */}
      <nav
        id="mobile-bottom-nav"
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-50 sm:hidden border-t border-gray-200/90 bg-white/95 backdrop-blur-lg dark:border-zinc-800/90 dark:bg-zinc-950/95 pt-1.5 pb-[max(env(safe-area-inset-bottom,0px),0.5rem)] px-1.5 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] dark:shadow-[0_-4px_16px_rgba(0,0,0,0.4)]"
      >
        <div className="grid grid-cols-5 items-center max-w-md mx-auto">
          {/* Cover Page */}
          <button
            id="mobile-nav-cover"
            type="button"
            onClick={() => {
              setDocumentType("cover");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="flex flex-col items-center justify-center gap-1 py-1 active:scale-95 transition-transform cursor-pointer"
          >
            <div
              className={`flex items-center justify-center w-11 h-7 rounded-full transition-all duration-200 ${
                documentType === "cover"
                  ? "bg-black text-white dark:bg-white dark:text-black shadow-xs"
                  : "text-gray-500 dark:text-neutral-400 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              <FileText className="h-4 w-4 shrink-0" />
            </div>
            <span
              className={`text-[10px] tracking-tight leading-none ${
                documentType === "cover"
                  ? "font-bold text-black dark:text-white"
                  : "font-medium text-gray-500 dark:text-neutral-400"
              }`}
            >
              Cover Page
            </span>
          </button>

          {/* Bulk Cover */}
          <button
            id="mobile-nav-batch"
            type="button"
            onClick={() => {
              setDocumentType("batch");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="flex flex-col items-center justify-center gap-1 py-1 active:scale-95 transition-transform cursor-pointer"
          >
            <div
              className={`flex items-center justify-center w-11 h-7 rounded-full transition-all duration-200 ${
                documentType === "batch"
                  ? "bg-black text-white dark:bg-white dark:text-black shadow-xs"
                  : "text-gray-500 dark:text-neutral-400 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              <Users className="h-4 w-4 shrink-0" />
            </div>
            <span
              className={`text-[10px] tracking-tight leading-none ${
                documentType === "batch"
                  ? "font-bold text-black dark:text-white"
                  : "font-medium text-gray-500 dark:text-neutral-400"
              }`}
            >
              Bulk Cover
            </span>
          </button>

          {/* Lab Index */}
          <button
            id="mobile-nav-index"
            type="button"
            onClick={() => {
              setDocumentType("index");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="flex flex-col items-center justify-center gap-1 py-1 active:scale-95 transition-transform cursor-pointer"
          >
            <div
              className={`flex items-center justify-center w-11 h-7 rounded-full transition-all duration-200 ${
                documentType === "index"
                  ? "bg-black text-white dark:bg-white dark:text-black shadow-xs"
                  : "text-gray-500 dark:text-neutral-400 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              <List className="h-4 w-4 shrink-0" />
            </div>
            <span
              className={`text-[10px] tracking-tight leading-none ${
                documentType === "index"
                  ? "font-bold text-black dark:text-white"
                  : "font-medium text-gray-500 dark:text-neutral-400"
              }`}
            >
              Lab Index
            </span>
          </button>

          {/* SGPA & CGPA */}
          <button
            id="mobile-nav-calculator"
            type="button"
            onClick={() => {
              setDocumentType("calculator");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="flex flex-col items-center justify-center gap-1 py-1 active:scale-95 transition-transform cursor-pointer"
          >
            <div
              className={`flex items-center justify-center w-11 h-7 rounded-full transition-all duration-200 ${
                documentType === "calculator"
                  ? "bg-black text-white dark:bg-white dark:text-black shadow-xs"
                  : "text-gray-500 dark:text-neutral-400 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              <Calculator className="h-4 w-4 shrink-0" />
            </div>
            <span
              className={`text-[10px] tracking-tight leading-none whitespace-nowrap ${
                documentType === "calculator"
                  ? "font-bold text-black dark:text-white"
                  : "font-medium text-gray-500 dark:text-neutral-400"
              }`}
            >
              SGPA &amp; CGPA
            </span>
          </button>

          {/* TU Notices */}
          <button
            id="mobile-nav-notices"
            type="button"
            onClick={() => {
              setDocumentType("notices");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="flex flex-col items-center justify-center gap-1 py-1 active:scale-95 transition-transform cursor-pointer"
          >
            <div
              className={`flex items-center justify-center w-11 h-7 rounded-full transition-all duration-200 ${
                documentType === "notices"
                  ? "bg-black text-white dark:bg-white dark:text-black shadow-xs"
                  : "text-gray-500 dark:text-neutral-400 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              <Bell className="h-4 w-4 shrink-0" />
            </div>
            <span
              className={`text-[10px] tracking-tight leading-none ${
                documentType === "notices"
                  ? "font-bold text-black dark:text-white"
                  : "font-medium text-gray-500 dark:text-neutral-400"
              }`}
            >
              TU Notices
            </span>
          </button>
        </div>
      </nav>

    </div>
  );
}
