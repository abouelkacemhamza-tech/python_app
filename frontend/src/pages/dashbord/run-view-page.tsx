import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import { ArrowLeft, Check, Download, Eye, Loader2, Printer } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getRun, validateRun, type RunDetail } from "@/api/generation";
import { getTimeTables, fetchPdfBlobUrl, type TimeTableRead } from "@/api/time-table";
import { TimetableGrid } from "@/components/reusable/TimetableGrid";

export default function RunViewPage() {
  const { runId } = useParams<{ runId: string }>();
  const { changeBreadCrumb } = useOutletContext<{ changeBreadCrumb: (title: string) => void }>();
  const navigate = useNavigate();

  const [detail, setDetail] = useState<RunDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cohortId, setCohortId] = useState<string>("");
  const [pdfs, setPdfs] = useState<TimeTableRead[]>([]);
  const [validating, setValidating] = useState(false);
  const [message, setMessage] = useState("");

  const id = Number(runId);

  const fetchAll = useCallback(async () => {
    try {
      const [d, t] = await Promise.all([getRun(id), getTimeTables()]);
      setDetail(d);
      setPdfs(t.filter((p) => p.run_id === id));
      if (d.cohorts.length > 0) {
        setCohortId((current) => current || d.cohorts[0].id);
      }
    } catch (e: unknown) {
      const detail = (e as { response?: { data?: { detail?: string } } }).response?.data?.detail;
      setError(detail || "Failed to load the run.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    changeBreadCrumb(`Run #${runId}`);
    void fetchAll();
  }, [fetchAll, changeBreadCrumb, runId]);

  const placements = useMemo(() => {
    if (!detail?.data) return [];
    return detail.data.placements.filter((p) => p.year_id === cohortId);
  }, [detail, cohortId]);

  const handleValidate = async () => {
    setValidating(true);
    setMessage("");
    try {
      const res = await validateRun(id);
      setPdfs(res.pdfs);
      setMessage("Published. PDFs are ready below.");
      await fetchAll();
    } catch (e: unknown) {
      const detail = (e as { response?: { data?: { detail?: string } } }).response?.data?.detail;
      setMessage(typeof detail === "string" ? detail : "Validation failed.");
    } finally {
      setValidating(false);
    }
  };

  const viewPdf = async (tt: TimeTableRead) => {
    const viewer = window.open("about:blank", "_blank");
    try {
      const url = await fetchPdfBlobUrl(tt.id);
      if (viewer) viewer.location.assign(url);
      else window.location.assign(url);
    } catch {
      viewer?.close();
      setMessage("Could not open the PDF.");
    }
  };

  const downloadPdf = async (tt: TimeTableRead) => {
    try {
      const url = await fetchPdfBlobUrl(tt.id);
      const link = document.createElement("a");
      link.href = url;
      link.download = `timetable_run${tt.run_id}_${tt.cohort_id}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setMessage("Could not download the PDF.");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Loader2 className="h-12 w-12 animate-spin text-indigo-500" />
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="p-8">
        <p className="text-red-600">{error || "Run not found."}</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate("/dashboard/time-table")}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to runs
        </Button>
      </div>
    );
  }

  const { run } = detail;

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8 animate-in fade-in duration-500">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" className="rounded-xl" onClick={() => navigate("/dashboard/time-table")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Run #{run.id}</h1>
            <p className="text-sm text-neutral-500">{new Date(run.created_at).toLocaleString()}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{run.method}</Badge>
          <Badge variant="secondary">mode: {run.mode}</Badge>
          {run.is_valid ? <Badge className="bg-emerald-500">valid</Badge> : <Badge variant="destructive">failed</Badge>}
          {run.soft_score != null && <Badge variant="secondary">quality {run.soft_score.toFixed(3)}</Badge>}
          {run.is_published && <Badge className="bg-indigo-500">published</Badge>}
        </div>
      </div>

      {!run.is_valid && (
        <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950/20">
          <CardContent className="p-4 text-sm text-amber-700 dark:text-amber-300">
            This run did not produce a complete valid timetable ({run.hard_violations} hard violations).
            Nothing was placed; adjust the data and generate again.
          </CardContent>
        </Card>
      )}

      {run.is_valid && (
        <>
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <CardTitle className="text-lg">Weekly timetable</CardTitle>
                <div className="flex flex-wrap items-center gap-3">
                  <Select value={cohortId} onValueChange={setCohortId}>
                    <SelectTrigger className="w-[260px]">
                      <SelectValue placeholder="Select a cohort" />
                    </SelectTrigger>
                    <SelectContent>
                      {detail.cohorts.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.label} ({c.student_count} students)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button variant="outline" onClick={() => navigate(`/dashboard/time-table/export?run=${run.id}&cohort=${cohortId}`)}>
                    <Printer className="h-4 w-4 mr-2" /> Print view
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {placements.length > 0 ? (
                <TimetableGrid placements={placements} />
              ) : (
                <p className="text-sm text-neutral-500 py-8 text-center">No sessions for this cohort in this run.</p>
              )}
            </CardContent>
          </Card>

          <div className="flex flex-wrap items-center gap-4">
            <Button
              className="rounded-full bg-emerald-500 hover:bg-emerald-600 text-white min-w-[220px] shadow-lg shadow-emerald-500/20"
              onClick={handleValidate}
              disabled={validating}
            >
              {validating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
              {run.is_published ? "Regenerate PDFs" : "Validate & create PDFs"}
            </Button>
            {message && <p className="text-sm font-medium text-emerald-600">{message}</p>}
          </div>

          {pdfs.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">PDF exports</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {pdfs.map((tt) => (
                  <div key={tt.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3">
                    <div>
                      <p className="font-semibold text-sm">{tt.title}</p>
                      <p className="text-xs text-neutral-500">{tt.cohort_id}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => viewPdf(tt)}>
                        <Eye className="h-4 w-4 mr-1" /> View
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => downloadPdf(tt)}>
                        <Download className="h-4 w-4 mr-1" /> Download
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}