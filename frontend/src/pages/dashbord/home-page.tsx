import { useEffect, useState } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";
import { Check } from "lucide-react";
import {
  Users,
  BookOpen,
  Building2,
  Map,
  Calendar,
  Sparkles,
  ArrowRight,
  Loader2,
  GraduationCap,
  Eye,
  Download,
  FileText,
  RefreshCw
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getProfessors } from "@/api/professor";
import { getCourses } from "@/api/course";
import { getRooms } from "@/api/room";
import { getFields } from "@/api/field";
import { type TimeTableRead } from "@/api/time-table";
import { SERVER_URL } from "@/axios/axios";
import { generateSchedule, type PreviewTable, type RawSeanceGroup } from "@/api/generation";
import { saveSeancesBulk } from "@/api/seances";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface DashboardStats {
  professors: number;
  courses: number;
  rooms: number;
  fields: number;
  loading: boolean;
}

const CACHE_KEY = "pending_generation_data";

export default function HomePage() {
  const { changeBreadCrumb } = useOutletContext<{ changeBreadCrumb: (title: string) => void }>();
  const navigate = useNavigate();

  const [statsData, setStatsData] = useState<DashboardStats>({
    professors: 0,
    courses: 0,
    rooms: 0,
    fields: 0,
    loading: true
  });

  // "1" for First Session, "2" for Second Session
  // "1" for First Session, "2" for Second Session
  const [semesterGroup, setSemesterGroup] = useState<string>("1");
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [generationMessage, setGenerationMessage] = useState("");
  
  // State for Previews
  const [previewTables, setPreviewTables] = useState<PreviewTable[]>([]);
  const [rawSeances, setRawSeances] = useState<{ seances: RawSeanceGroup[] } | null>(null);
  const [generatedTables, setGeneratedTables] = useState<TimeTableRead[]>([]);

  const getFullUrl = (path: string) => {
    if (!path) return "#";
    if (path.startsWith("http")) return path;
    const cleanServerUrl = SERVER_URL.endsWith("/") ? SERVER_URL.slice(0, -1) : SERVER_URL;
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    return `${cleanServerUrl}${cleanPath}`;
  };

  const handleGenerate = async () => {
    localStorage.removeItem(CACHE_KEY); // Clear old cache immediately
    setGenerating(true);
    setGeneratedTables([]);
    setPreviewTables([]);
    setRawSeances(null);
    setGenerationMessage("Analyzing academic constraints...");

    try {
      const response = await generateSchedule(parseInt(semesterGroup));
      
      if (response && response.display_timetable && response.display_timetable.timetable) {
        setPreviewTables(response.display_timetable.timetable);
        setRawSeances(response.raw_seances);
        
        // Cache the pending data
        localStorage.setItem(CACHE_KEY, JSON.stringify({
           previewTables: response.display_timetable.timetable,
           rawSeances: response.raw_seances
        }));

        setGenerationMessage("Schedule generated! Please review and validate.");
      } else {
         throw new Error("Invalid response format");
      }

      // Smooth scroll to bottom section
      setTimeout(() => {
        document.getElementById("generated-schedules")?.scrollIntoView({ behavior: 'smooth' });
      }, 500);
    } catch (error) {
      console.error(error);
      setGenerationMessage("Failed to generate schedules. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  const handleValidate = async () => {
    if (!rawSeances) return;
    setSaving(true);
    try {
        await saveSeancesBulk({ 
            seances: rawSeances.seances, 
            display_timetable: previewTables 
        });
        setGenerationMessage("Timetables validated and saved successfully!");
        setRawSeances(null); // Clear raw seances to prevent double save
        setPreviewTables([]); // Optional: Clear preview since it's saved now
        localStorage.removeItem(CACHE_KEY); // Clear cache on success

        // Optionally fetch the saved tables to show the "Download/View" enabled version
        // const tables = await getTimeTables(); 
        // setGeneratedTables(tables);
        // setPreviewTables([]); 
    } catch (error) {
        console.error("Failed to save seances:", error);
        setGenerationMessage("Failed to save timetables.");
    } finally {
        setSaving(false);
    }
  };

  useEffect(() => {
    changeBreadCrumb("Overview");

    const fetchStats = async () => {
      try {
        const [professors, courses, rooms, fields] = await Promise.all([
          getProfessors(),
          getCourses(),
          getRooms(),
          getFields()
        ]);

        setStatsData({
          professors: professors.length,
          courses: courses.length,
          rooms: rooms.length,
          fields: fields.length,
          loading: false
        });
      } catch (error) {
        console.error("Failed to fetch dashboard stats:", error);
        setStatsData(prev => ({ ...prev, loading: false }));
      }
    };

    fetchStats();

    // Check for cached pending data
    const cachedData = localStorage.getItem(CACHE_KEY);
    if (cachedData) {
        try {
            const parsed = JSON.parse(cachedData);
            if (parsed.previewTables && parsed.rawSeances) {
                setPreviewTables(parsed.previewTables);
                setRawSeances(parsed.rawSeances);
                setGenerationMessage("Restored pending schedule from cache. Please review and validate.");
                
                // Scroll to results slightly delayed to allow render
                 setTimeout(() => {
                    document.getElementById("generated-schedules")?.scrollIntoView({ behavior: 'smooth' });
                 }, 800);
            }
        } catch (e) {
            console.error("Failed to parse cached generation data", e);
            localStorage.removeItem(CACHE_KEY);
        }
    }
  }, [changeBreadCrumb]);

  const stats = [
    { title: "Total Professors", value: statsData.professors, icon: Users, color: "text-blue-500", bg: "bg-blue-500/10" },
    { title: "Active Courses", value: statsData.courses, icon: BookOpen, color: "text-purple-500", bg: "bg-purple-500/10" },
    { title: "Available Rooms", value: statsData.rooms, icon: Building2, color: "text-emerald-500", bg: "bg-emerald-500/10" },
    { title: "Academic Fields", value: statsData.fields, icon: Map, color: "text-orange-500", bg: "bg-orange-500/10" },
  ];

  const tools = [
    {
      title: "Professor Management",
      description: "Manage teaching staff, contact information, and availability.",
      icon: Users,
      link: "/dashboard/professors",
      color: "from-blue-600 to-cyan-500"
    },
    {
      title: "Course Catalog",
      description: "Define courses, credits, and theoretical/practical hours.",
      icon: BookOpen,
      link: "/dashboard/courses",
      color: "from-purple-600 to-pink-500"
    },
    {
      title: "Resource Planning",
      description: "Allocate rooms and manage campus infrastructure efficiently.",
      icon: Building2,
      link: "/dashboard/rooms",
      color: "from-emerald-600 to-teal-500"
    },
    {
      title: "Schedules",
      description: "AI-powered timetable generation with constraint satisfaction.",
      icon: Calendar,
      link: "/dashboard/time-table",
      color: "from-orange-600 to-yellow-500"
    }
  ];

  return (
    <div className="flex flex-col gap-8 p-4 md:p-8 animate-in fade-in duration-700 bg-white dark:bg-neutral-950 min-h-full">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-neutral-900 px-8 py-12 text-white shadow-2xl dark:bg-neutral-900 border border-white/5">
        <div className="relative z-10 flex flex-col gap-4 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-medium backdrop-blur-md border border-white/10">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <Sparkles className="h-4 w-4 text-emerald-400" />
            <span className="text-emerald-50/90">AI-Driven Optimization Active</span>
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight md:text-6xl">
            Streamline your <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">Academic Future</span>
          </h1>
          <p className="text-lg text-neutral-300/90">
            Automate complex scheduling constraints and resource allocations with our intelligent management engine.
          </p>
          <div className="mt-4 flex flex-col gap-4">
            <div className="flex flex-wrap gap-4 items-center">
              <Select value={semesterGroup} onValueChange={setSemesterGroup}>
                <SelectTrigger className="w-[180px] bg-white/10 border-white/20 text-white backdrop-blur-md">
                  <SelectValue placeholder="Select Session" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">First Session</SelectItem>
                  <SelectItem value="2">Second Session</SelectItem>
                </SelectContent>
              </Select>
              
              <Button
                size="lg"
                className="rounded-full bg-white text-black hover:bg-neutral-200 min-w-[200px] transition-all"
                onClick={handleGenerate}
                disabled={generating}
              >
                {generating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    Generate Schedule <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
            {generationMessage && (
              <p className={`text-sm font-semibold animate-in fade-in slide-in-from-left duration-300 ${generationMessage.includes("Failed") ? "text-rose-400" : "text-emerald-400"}`}>
                {generationMessage}
              </p>
            )}
          </div>
        </div>

        {/* Background Decorative Element */}
        <div className="absolute -right-20 -top-20 h-96 w-96 rounded-full bg-blue-600/20 blur-[100px]" />
        <div className="absolute -bottom-20 right-20 h-96 w-96 rounded-full bg-purple-600/10 blur-[100px]" />
      </section>

      {/* Stats Grid */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-neutral-500 dark:text-neutral-500">Resource Overview</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, idx) => (
            <Card key={idx} className="border-none shadow-sm transition-all hover:shadow-md bg-neutral-50/50 dark:bg-neutral-900/50 backdrop-blur-sm">
              <CardContent className="flex items-center gap-4 p-6">
                <div className={`${stat.bg} rounded-2xl p-3 shadow-inner`}>
                  <stat.icon className={`h-6 w-6 ${stat.color}`} />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">{stat.title}</p>
                  <div className="mt-0.5 flex items-baseline gap-2">
                    {statsData.loading ? (
                      <Loader2 className="h-4 w-4 animate-spin text-neutral-300" />
                    ) : (
                      <h3 className="text-2xl font-black tracking-tight text-neutral-900 dark:text-white">{stat.value}</h3>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Tools Section */}
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1 px-1">
          <h2 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">Access Control & Tools</h2>
          <p className="text-neutral-500 dark:text-neutral-400 text-sm">Quickly navigate to core management modules.</p>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {tools.map((tool, idx) => (
            <Card
              key={idx}
              className="group relative overflow-hidden border-none bg-neutral-50 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg dark:bg-neutral-900/80 backdrop-blur-sm border border-neutral-200/50 dark:border-white/5"
              role="button"
              onClick={() => navigate(tool.link)}
            >
              <div className={`absolute top-0 right-0 h-40 w-40 translate-x-20 -translate-y-20 rounded-full bg-gradient-to-br ${tool.color} opacity-5 transition-transform group-hover:scale-150`} />
              <CardHeader className="relative z-10">
                <div className={`mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${tool.color} text-white shadow-xl transition-transform group-hover:scale-110`}>
                  <tool.icon className="h-6 w-6" />
                </div>
                <CardTitle className="text-xl font-bold dark:text-white">{tool.title}</CardTitle>
                <CardDescription className="text-base text-neutral-500 dark:text-neutral-400">{tool.description}</CardDescription>
              </CardHeader>
              <CardContent className="relative z-10">
                <div className="flex items-center text-sm font-bold text-neutral-600 dark:text-neutral-300 group-hover:text-primary transition-colors">
                  Open Module <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Results Section */}
      {(generatedTables.length > 0 || previewTables.length > 0) && (
        <section id="generated-schedules" className="flex flex-col gap-6 animate-in slide-in-from-bottom-4 duration-700">
          <div className="flex flex-col gap-1 px-1">
            <div className="flex items-center gap-2">
              <div className="h-8 w-1 bg-blue-500 rounded-full" />
              <h2 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">Generated Results</h2>
            </div>
            <p className="text-neutral-500 dark:text-neutral-400 text-sm">Successfully optimized timetables for the current academic session.</p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {/* Render Preview Tables */}
            {previewTables.map((tt, idx) => (
              <Card key={idx} className="group relative overflow-hidden border-none bg-neutral-50/50 dark:bg-neutral-900/30 backdrop-blur-sm shadow-sm transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl border border-neutral-200/50 dark:border-white/5 rounded-[2rem]">
                <div className="absolute top-0 right-0 h-32 w-32 translate-x-16 -translate-y-16 rounded-full bg-indigo-500 opacity-5 transition-transform group-hover:scale-150" />

                <CardHeader className="bg-neutral-100/50 dark:bg-neutral-800/20 pb-6 relative z-10">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-white dark:bg-neutral-800 rounded-2xl shadow-sm text-indigo-500 group-hover:scale-110 transition-transform duration-500">
                        <FileText className="h-5 w-5" />
                      </div>
                      <CardTitle className="text-xl font-bold text-neutral-900 dark:text-white">Preview</CardTitle>
                    </div>
                    <div className="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest border border-indigo-500/20 shadow-sm">
                      {tt.semester}
                    </div>
                  </div>
                  <CardDescription className="flex items-center gap-2 mt-4 font-bold text-neutral-600 dark:text-neutral-400 uppercase tracking-tighter text-xs">
                    <GraduationCap className="h-4 w-4 text-indigo-500" />
                    {tt.field}
                  </CardDescription>
                </CardHeader>

                <CardContent className="pt-8 relative z-10">
                  <div className="flex flex-col gap-6">
                    <div className="px-4 py-3 bg-white/40 dark:bg-neutral-950/20 rounded-2xl border border-neutral-200/30 dark:border-white/5">
                      <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400 leading-relaxed">
                        Generated Preview. Click validate to save.
                      </p>
                    </div>
                    
                    <div className="flex gap-3">
                      <Button
                        className="flex-1 rounded-2xl bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 shadow-xl transition-all font-bold"
                        onClick={() => navigate("/dashboard/time-table/export", { state: { data: tt } })}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        View Preview
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}

            {/* Render Existing/Saved Tables (if any) */}
            {generatedTables.map((tt) => (
              <Card key={tt.id} className="group relative overflow-hidden border-none bg-neutral-50/50 dark:bg-neutral-900/30 backdrop-blur-sm shadow-sm transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl border border-neutral-200/50 dark:border-white/5 rounded-[2rem]">
                <div className="absolute top-0 right-0 h-32 w-32 translate-x-16 -translate-y-16 rounded-full bg-indigo-500 opacity-5 transition-transform group-hover:scale-150" />

                <CardHeader className="bg-neutral-100/50 dark:bg-neutral-800/20 pb-6 relative z-10">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-white dark:bg-neutral-800 rounded-2xl shadow-sm text-indigo-500 group-hover:scale-110 transition-transform duration-500">
                        <FileText className="h-5 w-5" />
                      </div>
                      <CardTitle className="text-xl font-bold text-neutral-900 dark:text-white">{tt.university_year}</CardTitle>
                    </div>
                    <div className="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest border border-indigo-500/20 shadow-sm">
                      S{tt.semester}
                    </div>
                  </div>
                  <CardDescription className="flex items-center gap-2 mt-4 font-bold text-neutral-600 dark:text-neutral-400 uppercase tracking-tighter text-xs">
                    <GraduationCap className="h-4 w-4 text-indigo-500" />
                    {tt.field}
                  </CardDescription>
                </CardHeader>

                <CardContent className="pt-8 relative z-10">
                  <div className="flex flex-col gap-6">
                    <div className="px-4 py-3 bg-white/40 dark:bg-neutral-950/20 rounded-2xl border border-neutral-200/30 dark:border-white/5">
                      <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400 leading-relaxed">
                        Academic plan optimization complete. Verified for resource conflicts.
                      </p>
                    </div>

                    <div className="flex gap-3">
                      <Button
                        asChild
                        className="flex-1 rounded-2xl bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 shadow-xl transition-all font-bold"
                      >
                        <a href={getFullUrl(tt.url)} target="_blank" rel="noopener noreferrer">
                          <Eye className="h-4 w-4 mr-2" />
                          View Results
                        </a>
                      </Button>
                      <Button
                        asChild
                        variant="outline"
                        className="flex-1 rounded-2xl border-neutral-200 dark:border-neutral-800 dark:hover:bg-neutral-800 font-bold transition-all"
                      >
                        <a href={getFullUrl(tt.url)} download>
                          <Download className="h-4 w-4 mr-2" />
                          Download
                        </a>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          
          {rawSeances && (
            <div className="flex justify-center gap-4 mt-4">
               <Button
                size="lg"
                variant="outline"
                className="rounded-full border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 min-w-[200px] transition-all"
                onClick={handleGenerate}
                disabled={generating || saving}
              >
                <RefreshCw className={`mr-2 h-4 w-4 ${generating ? "animate-spin" : ""}`} />
                Regenerate
              </Button>

               <Button
                size="lg"
                className="rounded-full bg-emerald-500 text-white hover:bg-emerald-600 min-w-[200px] transition-all shadow-lg shadow-emerald-500/20"
                onClick={handleValidate}
                disabled={saving}
              >
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Check className="mr-2 h-4 w-4" />
                    Validate Timetables
                  </>
                )}
              </Button>
            </div>
          )}
        </section>
      )}

      {/* Bottom Section */}
      {/* <section className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 border-none bg-neutral-100/30 dark:bg-neutral-900/40 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg font-bold text-neutral-900 dark:text-white">
              <BrainCircuit className="h-5 w-5 text-indigo-500" />
              Optimization Engine
            </CardTitle>
            <CardDescription className="text-neutral-500 dark:text-neutral-400">System health and recommendation status</CardDescription>
          </CardHeader>
          <CardContent className="flex h-32 flex-col items-center justify-center text-center">
            <Sparkles className="h-6 w-6 text-neutral-400/50" />
            <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed max-w-sm font-medium">
              Your academic data is consistent. The engine is ready to generate optimized timetables based on current resource counts.
            </p>
          </CardContent>
        </Card>

        <Card className="border-none bg-neutral-900 text-white dark:bg-neutral-800 dark:border dark:border-white/5 shadow-2xl">
          <CardHeader>
            <CardTitle className="text-inherit font-bold">Documentation</CardTitle>
            <CardDescription className="text-neutral-400">Get started quickly</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p className="text-xs leading-relaxed opacity-80 font-medium tracking-tight">
              Learn how to define constraints and use the AI generator to its full potential.
            </p>
            <Button variant="secondary" className="w-full bg-white text-black hover:bg-neutral-200 dark:bg-white dark:text-black dark:hover:bg-neutral-100 rounded-full font-bold">
              User Guide
            </Button>
          </CardContent>
        </Card>
      </section> */}
    </div>
  );
}