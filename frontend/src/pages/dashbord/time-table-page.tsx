import { useEffect, useMemo, useState } from "react";
import {
    Calendar,
    GraduationCap,
    Eye,
    Download,
    Search,
    FilterX,
    FileText,
    Loader2
} from "lucide-react";
import { useOutletContext } from "react-router-dom";
import { getTimeTables, type TimeTableRead } from "@/api/time-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import axiosInstance from "@/axios/axios";

export default function TimeTablePage() {
    const { changeBreadCrumb } = useOutletContext<{ changeBreadCrumb: (title: string) => void }>();

    const [timeTables, setTimeTables] = useState<TimeTableRead[]>([]);
    const [loading, setLoading] = useState(true);

    // Filter States
    const [searchQuery, setSearchQuery] = useState("");
    const [yearFilter, setYearFilter] = useState("all");
    const [semesterFilter, setSemesterFilter] = useState("all");
    const [fieldFilter, setFieldFilter] = useState("all");

    const downloadPdf = async (tt: TimeTableRead) => {
        const response = await axiosInstance.get(`/time-tables/${tt.id}/download`, {
            responseType: "blob",
        });
        const url = window.URL.createObjectURL(response.data);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${tt.field}_S${tt.semester}_${tt.university_year}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
    };

    const viewPdf = async (tt: TimeTableRead) => {
        const viewer = window.open("about:blank", "_blank");
        if (!viewer) {
            window.alert("Autorisez les fenêtres pop-up pour afficher le PDF.");
            return;
        }

        try {
            const response = await axiosInstance.get(`/time-tables/${tt.id}/download`, {
                responseType: "blob",
            });
            viewer.location.href = window.URL.createObjectURL(response.data);
        } catch (error) {
            viewer.close();
            console.error("Failed to view timetable PDF:", error);
            window.alert("Impossible d'afficher le PDF de cet emploi du temps.");
        }
    };

    useEffect(() => {
        changeBreadCrumb("Time Table");
        const fetchData = async () => {
            try {
                const data = await getTimeTables();
                setTimeTables(data);
            } catch (error) {
                console.error("Failed to fetch time tables:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [changeBreadCrumb]);

    // Derived unique values for filters
    const years = useMemo(() => ["all", ...new Set(timeTables.map(t => t.university_year))], [timeTables]);
    const fields = useMemo(() => ["all", ...new Set(timeTables.map(t => t.field))], [timeTables]);

    const filteredTimeTables = useMemo(() => {
        return timeTables.filter(tt => {
            const matchSearch =
                tt.university_year.toLowerCase().includes(searchQuery.toLowerCase()) ||
                tt.field.toLowerCase().includes(searchQuery.toLowerCase());

            const matchYear = yearFilter === "all" || tt.university_year === yearFilter;
            const matchSemester = semesterFilter === "all" || tt.semester.toString() === semesterFilter;
            const matchField = fieldFilter === "all" || tt.field === fieldFilter;

            return matchSearch && matchYear && matchSemester && matchField;
        });
    }, [timeTables, searchQuery, yearFilter, semesterFilter, fieldFilter]);

    const clearFilters = () => {
        setSearchQuery("");
        setYearFilter("all");
        setSemesterFilter("all");
        setFieldFilter("all");
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-[60vh]">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="h-12 w-12 animate-spin text-indigo-500" />
                    <p className="text-sm font-medium text-neutral-500 animate-pulse">Synchronizing academic data...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-8 p-4 md:p-8 animate-in fade-in duration-700 bg-white dark:bg-neutral-950 min-h-full">
            {/* Header Section */}
            <div className="flex flex-col gap-2">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-indigo-500/10 rounded-2xl">
                        <Calendar className="h-6 w-6 text-indigo-500" />
                    </div>
                    <h1 className="text-4xl font-extrabold tracking-tight text-neutral-900 dark:text-white">Academic Schedules</h1>
                </div>
                <p className="text-neutral-500 dark:text-neutral-400 max-w-2xl font-medium">
                    Access and manage optimized timetables for all university years and academic fields.
                </p>
            </div>

            {/* Glassmorphic Filter Bar */}
            <Card className="border-none bg-neutral-100/40 dark:bg-neutral-900/40 backdrop-blur-md shadow-sm border border-neutral-200/50 dark:border-white/5 rounded-3xl overflow-hidden">
                <CardContent className="p-4 flex flex-col lg:flex-row gap-4">
                    <div className="relative flex-1 group">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400 transition-colors group-focus-within:text-indigo-500" />
                        <Input
                            placeholder="Search by year or field..."
                            className="pl-12 bg-white/50 dark:bg-neutral-900/50 border-none rounded-2xl h-12 text-base focus-visible:ring-2 focus-visible:ring-indigo-500/20 placeholder:text-neutral-400"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <Select value={yearFilter} onValueChange={setYearFilter}>
                            <SelectTrigger className="w-[160px] bg-white/50 dark:bg-neutral-900/50 border-none rounded-2xl h-12 font-medium focus:ring-2 focus:ring-indigo-500/20">
                                <SelectValue placeholder="Academic Year" />
                            </SelectTrigger>
                            <SelectContent className="rounded-2xl border-none shadow-2xl">
                                {years.map(y => (
                                    <SelectItem key={y} value={y} className="rounded-xl">{y === "all" ? "All Years" : y}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Select value={semesterFilter} onValueChange={setSemesterFilter}>
                            <SelectTrigger className="w-[140px] bg-white/50 dark:bg-neutral-900/50 border-none rounded-2xl h-12 font-medium focus:ring-2 focus:ring-indigo-500/20">
                                <SelectValue placeholder="Semester" />
                            </SelectTrigger>
                            <SelectContent className="rounded-2xl border-none shadow-2xl">
                                <SelectItem value="all" className="rounded-xl">All Semesters</SelectItem>
                                <SelectItem value="1" className="rounded-xl">Semester 1</SelectItem>
                                <SelectItem value="2" className="rounded-xl">Semester 2</SelectItem>
                            </SelectContent>
                        </Select>

                        <Select value={fieldFilter} onValueChange={setFieldFilter}>
                            <SelectTrigger className="w-[160px] bg-white/50 dark:bg-neutral-900/50 border-none rounded-2xl h-12 font-medium focus:ring-2 focus:ring-indigo-500/20">
                                <SelectValue placeholder="Field" />
                            </SelectTrigger>
                            <SelectContent className="rounded-2xl border-none shadow-2xl">
                                {fields.map(f => (
                                    <SelectItem key={f} value={f} className="rounded-xl">{f === "all" ? "All Fields" : f}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        {(searchQuery || yearFilter !== "all" || semesterFilter !== "all" || fieldFilter !== "all") && (
                            <Button variant="ghost" size="icon" onClick={clearFilters} className="rounded-2xl h-12 w-12 text-neutral-400 hover:text-indigo-500 hover:bg-indigo-500/10 transition-colors">
                                <FilterX className="h-5 w-5" />
                            </Button>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Grid Section */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredTimeTables.length > 0 ? (
                    filteredTimeTables.map((tt) => (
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
                                            onClick={() => void viewPdf(tt)}
                                            className="flex-1 rounded-2xl bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 shadow-xl transition-all font-bold"
                                        >
                                            <Eye className="h-4 w-4 mr-2" />
                                            View
                                        </Button>
                                        <Button
                                            asChild
                                            variant="outline"
                                            className="flex-1 rounded-2xl border-neutral-200 dark:border-neutral-800 dark:hover:bg-neutral-800 font-bold transition-all"
                                        >
                                            <a
                                                href="#"
                                                onClick={(event) => {
                                                    event.preventDefault();
                                                    void downloadPdf(tt);
                                                }}
                                            >
                                                <Download className="h-4 w-4 mr-2" />
                                                Export
                                            </a>
                                        </Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))
                ) : (
                    <div className="col-span-full flex flex-col items-center justify-center min-h-[50vh] text-center p-12 bg-neutral-50/50 dark:bg-neutral-900/20 rounded-[3rem] border-2 border-dashed border-neutral-200 dark:border-white/5 animate-in zoom-in duration-700">
                        <div className="relative mb-8">
                            <div className="absolute inset-0 bg-indigo-500 rounded-full blur-[80px] opacity-10 animate-pulse"></div>
                            <div className="relative p-8 bg-white dark:bg-neutral-900 rounded-[2.5rem] shadow-2xl border border-white/10">
                                <Calendar className="h-20 w-20 text-neutral-200 dark:text-neutral-800" />
                            </div>
                        </div>
                        <h3 className="text-3xl font-black text-neutral-900 dark:text-white mb-4 tracking-tight">No results matched your search</h3>
                        <p className="text-neutral-500 dark:text-neutral-400 max-w-md mx-auto mb-8 text-lg font-medium leading-relaxed">
                            We couldn't find any timetables matching the current filters. Try refining your selection.
                        </p>
                        <Button
                            onClick={clearFilters}
                            className="bg-indigo-500 hover:bg-indigo-600 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-100 rounded-full px-8 font-bold shadow-xl shadow-indigo-500/20"
                        >
                            <FilterX className="h-5 w-5 mr-3" />
                            Clear all filters
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}