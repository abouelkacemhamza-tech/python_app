import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Printer, ArrowLeft, Loader2 } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import ensiasLogo from "@/assets/ensiasdt.png";
import { getRun, type RunDetail } from "@/api/generation";
import { TimetableGrid } from "@/components/reusable/TimetableGrid";

export default function TimetableExportPage() {
  const [params] = useSearchParams();
  const runId = Number(params.get("run"));
  const cohortId = params.get("cohort") ?? "";

  const [detail, setDetail] = useState<RunDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!runId) {
      setError("No run specified. Open a timetable from the Overview or the Time Table page.");
      setLoading(false);
      return;
    }
    getRun(runId)
      .then(setDetail)
      .catch(() => setError("Could not load this timetable."))
      .finally(() => setLoading(false));
  }, [runId]);

  const cohort = detail?.cohorts.find((c) => c.id === cohortId);
  const placements = useMemo(
    () => (detail?.data ? detail.data.placements.filter((p) => p.year_id === cohortId) : []),
    [detail, cohortId]
  );

  const now = new Date();
  const acadStart = now.getMonth() + 1 >= 9 ? now.getFullYear() : now.getFullYear() - 1;

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin text-indigo-500" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 min-h-screen bg-neutral-50 dark:bg-neutral-950">
      {/* Action bar (hidden on print) */}
      <div className="mb-8 flex flex-col sm:flex-row items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-4">
          <Button variant="outline" asChild className="rounded-xl border-neutral-200 dark:border-neutral-800">
            <Link to={runId ? `/dashboard/time-table/run/${runId}` : "/dashboard/time-table"}>
              <ArrowLeft className="h-4 w-4 mr-2" /> Back
            </Link>
          </Button>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Timetable Export</h1>
        </div>
        <Button onClick={() => window.print()} className="rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white shadow-lg shadow-indigo-500/20">
          <Printer className="h-4 w-4 mr-2" /> Print to PDF
        </Button>
      </div>

      {error && <p className="text-red-600 print:hidden">{error}</p>}

      {/* Printable content */}
      <div className="mx-auto bg-white p-8 shadow-2xl rounded-[2rem] print:shadow-none print:p-0 print:rounded-none max-w-[1200px] printable-area">
        <div className="flex flex-col items-center text-center mb-6">
          <img src={ensiasLogo} alt="ENSIAS Logo" className="h-14 w-auto mb-3" />
          <div className="space-y-0.5">
            <h2 className="text-xl font-bold text-neutral-900">
              {cohort?.label ?? cohortId ?? "Timetable"}
            </h2>
            <h3 className="text-lg font-bold text-neutral-800 underline">
              Emploi du temps   Année Universitaire {acadStart}-{acadStart + 1}
            </h3>
            {detail && (
              <p className="text-sm font-medium text-neutral-600">
                Run #{detail.run.id} ({detail.run.method})   {detail.data?.n_activities ?? 0} sessions
                {detail.run.soft_score != null ? `   quality ${detail.run.soft_score.toFixed(3)}` : ""}
              </p>
            )}
          </div>
        </div>

        {placements.length > 0 ? (
          <TimetableGrid placements={placements} />
        ) : (
          !error && <p className="text-center text-neutral-500 py-12">No sessions to display for this cohort.</p>
        )}
      </div>

      <style>{`
        @media print {
          @page { size: landscape; margin: 0; }
          html, body {
            width: 100% !important;
            height: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            overflow: visible !important;
          }
          header,
          [data-sidebar="sidebar"],
          [data-sidebar="sidebar-trigger"],
          nav,
          .print\\:hidden { display: none !important; }
          .printable-area {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
            padding: 1.5cm !important;
            box-shadow: none !important;
            background: white !important;
          }
          .printable-area table { width: 100% !important; }
          .printable-area th {
            background-color: #0070c0 !important;
            color: white !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .printable-area td, .printable-area th {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>
    </div>
  );
}