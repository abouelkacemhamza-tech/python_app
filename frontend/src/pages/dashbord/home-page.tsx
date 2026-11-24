import { useEffect, useState } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";
import {
  Users,
  BookOpen,
  Building2,
  GraduationCap,
  Calendar,
  Sparkles,
  ArrowRight,
  Loader2,
  Eye,
  Check,
  RefreshCw,
  AlertTriangle,
  Layers,
  Network,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getTeachers } from "@/api/teacher";
import { getModules } from "@/api/module";
import { getRooms } from "@/api/room";
import { getCohorts } from "@/api/cohort";
import { getMajors } from "@/api/major";
import {
  generateSchedule,
  getRun,
  validateRun,
  type GenerationMode,
  type GenerationResult,
  type RunDetail,
} from "@/api/generation";

const CACHE_KEY = "last_generation_run";

interface Stats {
  majors: number;
  teachers: number;
  modules: number;
  rooms: number;
  cohorts: number;
  loading: boolean;
}

interface GenerationError {
  message: string;
  items: string[];
}

export default function HomePage() {
  const { changeBreadCrumb } = useOutletContext<{ changeBreadCrumb: (title: string) => void }>();
  const navigate = useNavigate();

  const [stats, setStats] = useState<Stats>({ majors: 0, teachers: 0, modules: 0, rooms: 0, cohorts: 0, loading: true });
  const [mode, setMode] = useState<GenerationMode>("best");
  const [generating, setGenerating] = useState(false);
  const [validating, setValidating] = useState(false);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [runDetail, setRunDetail] = useState<RunDetail | null>(null);
  const [genError, setGenError] = useState<GenerationError | null>(null);
  const [message, setMessage] = useState("");
  const [validated, setValidated] = useState(false);

  const fetchStats = async () => {
    try {
      const [majors, teachers, modules, rooms, cohorts] = await Promise.all([
        getMajors(), getTeachers(), getModules(), getRooms(), getCohorts(),
      ]);
      setStats({
        majors: majors.length, teachers: teachers.length, modules: modules.length,
        rooms: rooms.length, cohorts: cohorts.length, loading: false,
      });
    } catch (e) {
      console.error("Failed to fetch dashboard stats:", e);
      setStats((s) => ({ ...s, loading: false }));
    }
  };

  const loadRun = async (runId: number) => {
    try {
      const detail = await getRun(runId);
      setRunDetail(detail);
      return detail;
    } catch (e) {
      console.error("Failed to load run:", e);
      localStorage.removeItem(CACHE_KEY);
      return null;
    }
  };

  useEffect(() => {
    changeBreadCrumb("Overview");
    void fetchStats();
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      const runId = Number(cached);
      if (runId) {
        void loadRun(runId).then((detail) => {
          if (detail) setMessage("Restored the last generated timetable.");
        });
      }
    }
  }, [changeBreadCrumb]);

  const handleGenerate = async () => {
    setGenerating(true);
    setGenError(null);
    setResult(null);
    setRunDetail(null);
    setValidated(false);
    setMessage("Running the scheduling engine (RL model + greedy)...");
    try {
      const res = await generateSchedule(mode);
      setResult(res);
      if (res.valid && res.run_id) {
        localStorage.setItem(CACHE_KEY, String(res.run_id));
        await loadRun(res.run_id);
        setMessage(`Timetable generated (${res.method}, quality ${res.soft_score.toFixed(2)}). Review it, then validate to publish and create the PDFs.`);
        setTimeout(() => document.getElementById("generated-schedules")?.scrollIntoView({ behavior: "smooth" }), 300);
      } else {
        localStorage.removeItem(CACHE_KEY);
        setMessage("");
      }
    } catch (e: unknown) {
      const detail = (e as { response?: { data?: { detail?: { message?: string; errors?: string[]; issues?: string[] } | string } } }).response?.data?.detail;
      if (detail && typeof detail === "object") {
        setGenError({ message: detail.message ?? "Generation failed.", items: detail.errors ?? detail.issues ?? [] });
      } else {
        setGenError({ message: typeof detail === "string" ? detail : "Generation failed. Check the backend logs.", items: [] });
      }
      setMessage("");
    } finally {
      setGenerating(false);
    }
  };

  const handleValidate = async () => {
    if (!result?.run_id) return;
    setValidating(true);
    try {
      await validateRun(result.run_id);
      setValidated(true);
      setMessage("Timetable published and PDFs generated. Find them in the Time Table page.");
    } catch (e: unknown) {
      const detail = (e as { response?: { data?: { detail?: string } } }).response?.data?.detail;
      setMessage(typeof detail === "string" ? detail : "Validation failed.");
    } finally {
      setValidating(false);
    }
  };

  const cohortCards = (() => {
    if (!runDetail?.data) return [];
    const labels = new Map(runDetail.cohorts.map((c) => [c.id, c.label]));
    const counts = new Map<string, number>();
    for (const p of runDetail.data.placements) {
      counts.set(p.year_id, (counts.get(p.year_id) ?? 0) + 1);
    }
    return [...counts.entries()].map(([id, n]) => ({ id, label: labels.get(id) ?? id, sessions: n }));
  })();

  const statCards = [
    { title: "Majors", value: stats.majors, icon: Network, color: "text-indigo-500", bg: "bg-indigo-500/10" },
    { title: "Cohorts", value: stats.cohorts, icon: GraduationCap, color: "text-orange-500", bg: "bg-orange-500/10" },
    { title: "Teachers", value: stats.teachers, icon: Users, color: "text-blue-500", bg: "bg-blue-500/10" },
    { title: "Modules", value: stats.modules, icon: BookOpen, color: "text-purple-500", bg: "bg-purple-500/10" },
    { title: "Rooms", value: stats.rooms, icon: Building2, color: "text-emerald-500", bg: "bg-emerald-500/10" },
  ];

  const tools = [
    { title: "Majors", description: "Study fields; each one holds its academic years.", icon: Network, link: "/dashboard/majors", color: "from-indigo-600 to-blue-500" },
    { title: "Cohorts", description: "Academic years, student counts and TP groups.", icon: GraduationCap, link: "/dashboard/cohorts", color: "from-orange-600 to-amber-500" },
    { title: "Teachers", description: "Teaching staff and their weekly hour limits.", icon: Users, link: "/dashboard/teachers", color: "from-blue-600 to-cyan-500" },
    { title: "Modules", description: "Subjects per cohort: 2h, 4h or 6h, with allowed teachers.", icon: BookOpen, link: "/dashboard/modules", color: "from-purple-600 to-pink-500" },
    { title: "Rooms", description: "Rooms, capacities and the session types they host.", icon: Building2, link: "/dashboard/rooms", color: "from-emerald-600 to-teal-500" },
    { title: "Timetables", description: "Generation history, weekly grids and PDF exports.", icon: Calendar, link: "/dashboard/time-table", color: "from-yellow-600 to-orange-500" },
  ];
  const needsSetup = !stats.loading && (stats.majors === 0 || stats.cohorts === 0 || stats.modules === 0);

  return (
    <div className="flex flex-col gap-8 p-4 md:p-8 animate-in fade-in duration-700 bg-white dark:bg-neutral-950 min-h-full">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-neutral-900 px-8 py-12 text-white shadow-2xl border border-white/5">
        <div className="relative z-10 flex flex-col gap-4 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-medium backdrop-blur-md border border-white/10 w-fit">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            <span className="text-emerald-50/90">Reinforcement-Learning Scheduler</span>
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight md:text-6xl">
            Streamline your <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">Academic Future</span>
          </h1>
          <p className="text-lg text-neutral-300/90">
            Generate the whole university's weekly timetable with the trained RL model and a constraint-aware greedy solver   zero conflicts guaranteed.
          </p>
          <div className="mt-4 flex flex-col gap-4">
            <div className="flex flex-wrap gap-4 items-center">
              <Select value={mode} onValueChange={(v) => setMode(v as GenerationMode)}>
                <SelectTrigger className="w-[220px] bg-white/10 border-white/20 text-white backdrop-blur-md">
                  <SelectValue placeholder="Solver mode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="best">Best (RL + greedy)</SelectItem>
                  <SelectItem value="rl">RL model only</SelectItem>
                  <SelectItem value="greedy">Greedy only (fast)</SelectItem>
                </SelectContent>
              </Select>

              <Button size="lg" className="rounded-full bg-white text-black hover:bg-neutral-200 min-w-[200px] transition-all" onClick={handleGenerate} disabled={generating}>
                {generating ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generating...</>) : (<>Generate Schedule <ArrowRight className="ml-2 h-4 w-4" /></>)}
              </Button>
            </div>
            {message && (
              <p className="text-sm font-semibold text-emerald-400 animate-in fade-in duration-300">{message}</p>
            )}
          </div>
        </div>
        <div className="absolute -right-20 -top-20 h-96 w-96 rounded-full bg-blue-600/20 blur-[100px]" />
        <div className="absolute -bottom-20 right-20 h-96 w-96 rounded-full bg-purple-600/10 blur-[100px]" />
      </section>

      {/* Generation error */}
      {genError && (
        <Card className="border-red-200 bg-red-50 dark:bg-red-950/20 dark:border-red-900">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-700 dark:text-red-400 text-lg">
              <AlertTriangle className="h-5 w-5" /> Generation refused
            </CardTitle>
            <CardDescription className="text-red-600/90 dark:text-red-300/80">{genError.message}</CardDescription>
          </CardHeader>
          {genError.items.length > 0 && (
            <CardContent>
              <ul className="list-disc pl-5 text-sm text-red-600 dark:text-red-300 space-y-1 max-h-48 overflow-y-auto">
                {genError.items.slice(0, 20).map((item, i) => <li key={i}>{item}</li>)}
                {genError.items.length > 20 && <li>…and {genError.items.length - 20} more</li>}
              </ul>
            </CardContent>
          )}
          <CardContent className="pt-0 text-xs text-red-600/80 dark:text-red-300/70">
            Every session needs a room that hosts its exact activity type (COURSE, TD, TP or
            COURSE+TD) with enough capacity, and a teacher allowed to teach it. 4h and 6h modules
            use COURSE+TD 4h blocks.
          </CardContent>
        </Card>
      )}

      {/* Setup hint */}
      {needsSetup && (
        <Card className="border-indigo-200 bg-indigo-50/70 dark:bg-indigo-950/20 dark:border-indigo-900">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-indigo-700 dark:text-indigo-300 text-lg">
              <Network className="h-5 w-5" /> Your data is not complete yet
            </CardTitle>
            <CardDescription className="text-indigo-700/80 dark:text-indigo-300/80">
              Create at least one major, one cohort and one module   with teachers and rooms   before
              generating a timetable.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => navigate("/dashboard/majors")}>
              <Network className="mr-2 h-4 w-4" /> Majors
            </Button>
            <Button size="sm" variant="outline" onClick={() => navigate("/dashboard/cohorts")}>
              <GraduationCap className="mr-2 h-4 w-4" /> Cohorts
            </Button>
            <Button size="sm" variant="outline" onClick={() => navigate("/dashboard/teachers")}>
              <Users className="mr-2 h-4 w-4" /> Teachers
            </Button>
            <Button size="sm" variant="outline" onClick={() => navigate("/dashboard/rooms")}>
              <Building2 className="mr-2 h-4 w-4" /> Rooms
            </Button>
            <Button size="sm" variant="outline" onClick={() => navigate("/dashboard/modules")}>
              <BookOpen className="mr-2 h-4 w-4" /> Modules
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Invalid result */}
      {result && !result.valid && (
        <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-900">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-700 dark:text-amber-400 text-lg">
              <AlertTriangle className="h-5 w-5" /> No valid timetable found
            </CardTitle>
            <CardDescription className="text-amber-700/90 dark:text-amber-300/80">{result.message}</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-amber-700 dark:text-amber-300">
            Completion: {(result.completion * 100).toFixed(1)}%   hard violations: {result.hard_violations}.
            The run is kept in the history. Adjust the data (more teachers/rooms, fewer hours) and try again.
          </CardContent>
        </Card>
      )}

      {/* Stats */}
      <div className="flex flex-col gap-4">
        <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-neutral-500 px-1">Resource Overview</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {statCards.map((stat, idx) => (
            <Card key={idx} className="border-none shadow-sm transition-all hover:shadow-md bg-neutral-50/50 dark:bg-neutral-900/50">
              <CardContent className="flex items-center gap-4 p-6">
                <div className={`${stat.bg} rounded-2xl p-3 shadow-inner`}>
                  <stat.icon className={`h-6 w-6 ${stat.color}`} />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">{stat.title}</p>
                  <div className="mt-0.5 flex items-baseline gap-2">
                    {stats.loading ? <Loader2 className="h-4 w-4 animate-spin text-neutral-300" /> : (
                      <h3 className="text-2xl font-black tracking-tight text-neutral-900 dark:text-white">{stat.value}</h3>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Tools */}
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1 px-1">
          <h2 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">Access Control & Tools</h2>
          <p className="text-neutral-500 dark:text-neutral-400 text-sm">Quickly navigate to core management modules.</p>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {tools.map((tool, idx) => (
            <Card key={idx} className="group relative overflow-hidden border-none bg-neutral-50 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg dark:bg-neutral-900/80 cursor-pointer" role="button" onClick={() => navigate(tool.link)}>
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

      {/* Results */}
      {runDetail?.data && (
        <section id="generated-schedules" className="flex flex-col gap-6 animate-in slide-in-from-bottom-4 duration-700">
          <div className="flex flex-col gap-1 px-1">
            <div className="flex items-center gap-2">
              <div className="h-8 w-1 bg-blue-500 rounded-full" />
              <h2 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
                Generated Timetable   Run #{runDetail.run.id}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm text-neutral-500">
              <Badge variant="secondary">{runDetail.run.method}</Badge>
              <Badge variant="secondary">mode: {runDetail.run.mode}</Badge>
              <Badge variant="secondary">{runDetail.data.n_activities} sessions</Badge>
              <Badge variant="secondary">quality {runDetail.run.soft_score?.toFixed(3)}</Badge>
              {runDetail.run.is_published && <Badge className="bg-emerald-500">published</Badge>}
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {cohortCards.map((c) => (
              <Card key={c.id} className="group relative overflow-hidden border-none bg-neutral-50/50 dark:bg-neutral-900/30 shadow-sm transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl rounded-[2rem]">
                <CardHeader className="bg-neutral-100/50 dark:bg-neutral-800/20 pb-4 relative z-10">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-white dark:bg-neutral-800 rounded-2xl shadow-sm text-indigo-500">
                        <Layers className="h-5 w-5" />
                      </div>
                      <CardTitle className="text-lg font-bold text-neutral-900 dark:text-white">{c.label}</CardTitle>
                    </div>
                  </div>
                  <CardDescription className="mt-2 text-xs font-bold uppercase tracking-tighter text-neutral-500">
                    {c.sessions} scheduled sessions
                  </CardDescription>
                </CardHeader>
                <CardContent className="relative z-10">
                  <Button className="w-full rounded-2xl bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 shadow-xl font-bold"
                    onClick={() => navigate(`/dashboard/time-table/export?run=${runDetail.run.id}&cohort=${c.id}`)}>
                    <Eye className="h-4 w-4 mr-2" /> View timetable
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="flex justify-center gap-4 mt-2">
            <Button size="lg" variant="outline" className="rounded-full min-w-[200px]" onClick={handleGenerate} disabled={generating || validating}>
              <RefreshCw className={`mr-2 h-4 w-4 ${generating ? "animate-spin" : ""}`} /> Regenerate
            </Button>
            <Button size="lg" className="rounded-full bg-emerald-500 text-white hover:bg-emerald-600 min-w-[220px] shadow-lg shadow-emerald-500/20" onClick={handleValidate} disabled={validating || validated}>
              {validating ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</>) : validated ? (<><Check className="mr-2 h-4 w-4" /> Published</>) : (<><Check className="mr-2 h-4 w-4" /> Validate & create PDFs</>)}
            </Button>
          </div>
        </section>
      )}

    </div>
  );
}