import { useRef, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Printer, ArrowLeft } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import ensiasLogo from "@/assets/ensiasdt.png";

type Session = {
    title: string;
    type: string;
    professor: string;
    room: string;
};

type DaySchedule = {
    day: string;
    slots: {
        [time: string]: Session[];
    };
};

type ScheduleItem = {
    day: string;
    start_time: string;
    course: string;
    professor: string;
    room: string;
    type?: string;
};

const TIME_SLOTS = [
    { label: "8H30 - 10H15", value: "08:30" },
    { label: "10H30 - 12H15", value: "10:30" },
    { label: "14H30 - 16H15", value: "14:30" },
    { label: "16H30 - 18H15", value: "16:30" },
];

const DAY_MAPPING: { [key: string]: string } = {
    "Monday": "LUN",
    "Tuesday": "MAR",
    "Wednesday": "MER",
    "Thursday": "JEU",
    "Friday": "VEN",
    "Saturday": "SAM",
    "Sunday": "DIM"
};

const DEFAULT_MOCK_DATA: DaySchedule[] = [
    {
        day: "LUN",
        slots: {
            "08:30": [{ title: "Exemple Cour", type: "Cour", professor: "Prof. Exemple", room: "101" }],
        }
    }
];

export default function TimetableExportPage() {
    const printRef = useRef<HTMLDivElement>(null);
    const location = useLocation();
    const { data } = location.state || {}; // Expecting { data: { field, semester, schedule: [...] } }

    const tableData = useMemo(() => {
        if (!data || !data.schedule) return DEFAULT_MOCK_DATA;

        const scheduleMap: { [day: string]: DaySchedule } = {};
        
        // Initialize days
        Object.values(DAY_MAPPING).forEach(d => {
            scheduleMap[d] = { day: d, slots: {} };
        });

        // Populate slots
        data.schedule.forEach((item: ScheduleItem) => {
            const mappedDay = DAY_MAPPING[item.day];
            if (!mappedDay) return;

            const startTime = item.start_time; // Assuming format "08:30" matches TIME_SLOTS values
            
            if (!scheduleMap[mappedDay].slots[startTime]) {
                scheduleMap[mappedDay].slots[startTime] = [];
            }

            scheduleMap[mappedDay].slots[startTime].push({
                title: item.course,
                type: item.type || "",
                professor: item.professor,
                room: item.room
            });
        });

        // Filter out empty days if desired, or keep specific ordering
        const orderedDays = ["LUN", "MAR", "MER", "JEU", "VEN", "SAM"];
        return orderedDays.map(d => scheduleMap[d]).filter(Boolean);
    }, [data]);

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="p-4 md:p-8 min-h-screen bg-neutral-50 dark:bg-neutral-950">
            {/* Action Bar (Hidden on print) */}
            <div className="mb-8 flex flex-col sm:flex-row items-center justify-between gap-4 print:hidden">
                <div className="flex items-center gap-4">
                    <Button variant="outline" asChild className="rounded-xl border-neutral-200 dark:border-neutral-800">
                        <Link to="/dashboard/time-table">
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            Back
                        </Link>
                    </Button>
                    <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Timetable Export</h1>
                </div>
                <div className="flex items-center gap-3">
                    <Button
                        onClick={handlePrint}
                        className="rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white shadow-lg shadow-indigo-500/20"
                    >
                        <Printer className="h-4 w-4 mr-2" />
                        Print to PDF
                    </Button>
                </div>
            </div>

            {/* Printable Content */}
            <div
                ref={printRef}
                className="mx-auto bg-white p-8 shadow-2xl rounded-[2rem] print:shadow-none print:p-0 print:rounded-none max-w-[1200px] printable-area"
            >
                {/* Header */}
                <div className="flex flex-col items-center text-center mb-6">
                    <div className="flex items-center gap-6 mb-3">
                        <img src={ensiasLogo} alt="ENSIAS Logo" className="h-14 w-auto" />
                    </div>

                    <div className="space-y-0.5">
                        <h2 className="text-xl font-bold text-neutral-900">{data?.field || "Ingénierie Logicielle"}</h2>
                        <h3 className="text-lg font-bold text-neutral-800 underline">Emploi du temps du {data?.semester || "Semestre 1"} - Session d'Automne</h3>
                        <p className="text-md font-bold text-neutral-700">Année Universitaire 2024-2025</p>
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto print:overflow-visible">
                    <table className="w-full border-collapse border-2 border-black text-[13px] leading-none">
                        <thead>
                            <tr className="bg-[#0070c0] text-white">
                                <th className="border-2 border-black w-10 py-1"></th>
                                {TIME_SLOTS.map((slot, i) => (
                                    <th key={i} className="border-2 border-black py-1 px-1 text-center font-bold text-[11px] uppercase" colSpan={1}>
                                        {slot.label}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {tableData.map((dayData, dayIdx) => (
                                <tr key={dayIdx}>
                                    <td className="border-2 border-black font-bold text-center text-black bg-white w-10 vertical-text py-1">
                                        <div className="rotate-180 [writing-mode:vertical-lr]">{dayData.day}</div>
                                    </td>
                                    {TIME_SLOTS.map((slot, slotIdx) => {
                                        const sessions = dayData.slots[slot.value] || [];
                                        return (
                                            <td key={slotIdx} className="border-2 border-black py-1.5 align-top text-black bg-neutral-50/20">
                                                {sessions.length > 0 ? (
                                                    <div className="flex flex-col h-full divide-y-2 divide-black min-h-[45px]">
                                                        {sessions.map((session, sIdx) => (
                                                            <div key={sIdx} className="flex flex-col items-center justify-center p-1">
                                                                <p className="font-bold text-center mb-0.5 text-[11px]">{session.title} ({session.type})</p>
                                                                <p className="text-center font-medium bg-neutral-100/50 w-full border-y border-black/10 py-0.5 text-[10px]">{session.professor} | {session.room}</p>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <div className="h-full min-h-[45px]"></div>
                                                )}
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <style>{`
                @media print {
                    @page {
                        size: landscape;
                        margin: 0;
                    }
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
                    .print\\:hidden {
                        display: none !important;
                    }
                    /* Container should fill the entire landscape page */
                    .printable-area {
                        position: absolute !important;
                        top: 0 !important;
                        left: 0 !important;
                        width: 100% !important;
                        height: 100% !important;
                        max-width: none !important;
                        margin: 0 !important;
                        padding: 1.5cm !important;
                        box-shadow: none !important;
                        background: white !important;
                        transform: none !important;
                        display: flex !important;
                        flex-direction: column !important;
                    }
                    .printable-area > * {
                        width: 100% !important;
                    }
                    table {
                        width: 100% !important;
                        table-layout: auto !important;
                        border-collapse: collapse !important;
                    }
                    .bg-\\[\\#0070c0\\] {
                        background-color: #0070c0 !important;
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }
                }
                .vertical-text {
                    writing-mode: vertical-rl;
                    text-orientation: mixed;
                }
            `}</style>
        </div>
    );
}