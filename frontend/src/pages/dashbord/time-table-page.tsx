import { useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { Calendar, Eye, Loader2, Trash2, CheckCircle2, XCircle, Search, FilterX } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { getRuns, deleteRun, type RunSummary } from "@/api/generation";

export default function TimeTablePage() {
  const { changeBreadCrumb } = useOutletContext<{ changeBreadCrumb: (title: string) => void }>();
  const navigate = useNavigate();
  const [runs, setRuns] = useState<RunSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [runToDelete, setRunToDelete] = useState<RunSummary | null>(null);
  const [error, setError] = useState("");

  const fetchRuns = async () => {
    try {
      setRuns(await getRuns());
    } catch (e) {
      console.error("Failed to fetch runs:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    changeBreadCrumb("Time Table");
    void fetchRuns();
  }, [changeBreadCrumb]);

  const filtered = useMemo(() => {
    return runs.filter((r) => {
      const matchSearch =
        !search ||
        String(r.id).includes(search) ||
        r.method.toLowerCase().includes(search.toLowerCase()) ||
        r.mode.toLowerCase().includes(search.toLowerCase());
      const matchStatus =
        statusFilter === "all" ||
        (statusFilter === "valid" && r.is_valid) ||
        (statusFilter === "invalid" && !r.is_valid) ||
        (statusFilter === "published" && r.is_published);
      return matchSearch && matchStatus;
    });
  }, [runs, search, statusFilter]);

  const confirmDelete = async () => {
    if (!runToDelete) return;
    setError("");
    try {
      await deleteRun(runToDelete.id);
      await fetchRuns();
    } catch (e: unknown) {
      const detail = (e as { response?: { data?: { detail?: string } } }).response?.data?.detail;
      setError(detail || "Failed to delete the run.");
    } finally {
      setRunToDelete(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-indigo-500" />
          <p className="text-sm font-medium text-neutral-500 animate-pulse">Loading generation history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 p-4 md:p-8 animate-in fade-in duration-700 bg-white dark:bg-neutral-950 min-h-full">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-500/10 rounded-2xl">
            <Calendar className="h-6 w-6 text-indigo-500" />
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-neutral-900 dark:text-white">Timetable Runs</h1>
        </div>
        <p className="text-neutral-500 dark:text-neutral-400 max-w-2xl font-medium">
          Every generation is kept here. Open a run to see the weekly grids, publish it and download the PDFs.
        </p>
      </div>

      <Card className="border-none bg-neutral-100/40 dark:bg-neutral-900/40 shadow-sm rounded-3xl">
        <CardContent className="p-4 flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
            <Input
              placeholder="Search by run id, method or mode..."
              className="pl-12 bg-white/50 dark:bg-neutral-900/50 border-none rounded-2xl h-12"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-3">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[170px] bg-white/50 dark:bg-neutral-900/50 border-none rounded-2xl h-12">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All runs</SelectItem>
                <SelectItem value="valid">Valid only</SelectItem>
                <SelectItem value="invalid">Failed only</SelectItem>
                <SelectItem value="published">Published</SelectItem>
              </SelectContent>
            </Select>
            {(search || statusFilter !== "all") && (
              <Button variant="ghost" size="icon" className="rounded-2xl h-12 w-12" onClick={() => { setSearch(""); setStatusFilter("all"); }}>
                <FilterX className="h-5 w-5" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filtered.length > 0 ? (
          filtered.map((run) => (
            <Card key={run.id} className="group relative overflow-hidden border-none bg-neutral-50/50 dark:bg-neutral-900/30 shadow-sm transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl rounded-[2rem]">
              <CardHeader className="bg-neutral-100/50 dark:bg-neutral-800/20 pb-4 relative z-10">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl font-bold text-neutral-900 dark:text-white">Run #{run.id}</CardTitle>
                  {run.is_valid ? (
                    <Badge className="bg-emerald-500"><CheckCircle2 className="h-3 w-3 mr-1" /> valid</Badge>
                  ) : (
                    <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" /> failed</Badge>
                  )}
                </div>
                <CardDescription className="text-xs text-neutral-500">
                  {new Date(run.created_at).toLocaleString()}
                </CardDescription>
              </CardHeader>
              <CardContent className="relative z-10 flex flex-col gap-4">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary">{run.method}</Badge>
                  <Badge variant="secondary">mode: {run.mode}</Badge>
                  {run.is_valid && run.soft_score != null && (
                    <Badge variant="secondary">quality {run.soft_score.toFixed(3)}</Badge>
                  )}
                  {run.is_published && <Badge className="bg-indigo-500">published</Badge>}
                </div>
                <p className="text-sm text-neutral-500">
                  {run.is_valid
                    ? `${run.n_placements} scheduled sessions.`
                    : `Incomplete: ${run.hard_violations} hard violations.`}
                </p>
                <div className="flex gap-3">
                  <Button
                    className="flex-1 rounded-2xl bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 font-bold"
                    onClick={() => navigate(`/dashboard/time-table/run/${run.id}`)}
                  >
                    <Eye className="h-4 w-4 mr-2" /> Open
                  </Button>
                  <Button variant="outline" size="icon" className="rounded-2xl text-red-500 hover:text-red-600" onClick={() => setRunToDelete(run)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="col-span-full flex flex-col items-center justify-center min-h-[40vh] text-center p-12 bg-neutral-50/50 dark:bg-neutral-900/20 rounded-[3rem] border-2 border-dashed border-neutral-200 dark:border-white/5">
            <Calendar className="h-16 w-16 text-neutral-300 dark:text-neutral-700 mb-4" />
            <h3 className="text-2xl font-black text-neutral-900 dark:text-white mb-2">No runs yet</h3>
            <p className="text-neutral-500 max-w-md mb-6">
              Generate your first timetable from the Overview page once your majors, cohorts, teachers, rooms and modules are in place.
            </p>
            <Button onClick={() => navigate("/dashboard")} className="rounded-full bg-indigo-500 hover:bg-indigo-600 text-white px-8 font-bold">
              Go to Overview
            </Button>
          </div>
        )}
      </div>

      <AlertDialog open={!!runToDelete} onOpenChange={(o) => !o && setRunToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete run #{runToDelete?.id}?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the timetable and its PDFs permanently. Input data (majors, modules,
              teachers, rooms) is not affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700 text-white">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}