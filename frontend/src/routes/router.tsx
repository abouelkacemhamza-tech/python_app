import { createBrowserRouter, Navigate } from "react-router-dom";
import Layout from "@/layouts/layout";
import HomePage from "@/pages/dashbord/home-page";
import TeachersPage from "@/pages/dashbord/teachers-page";
import ModulesPage from "@/pages/dashbord/modules-page";
import MajorsPage from "@/pages/dashbord/majors-page";
import CohortsPage from "@/pages/dashbord/cohorts-page";
import RoomsPage from "@/pages/dashbord/rooms-page";
import LoginPage from "@/pages/login-page";
import ErrorPage from "@/pages/ErrorPage";
import ProtectedRoute from "@/context/ProtectedRoute";
import PublicRoute from "@/context/PublicRoute";
import SignUpPage from "@/pages/SignUpPage";
import ProfilePage from "@/pages/profile-page";
import ResetPasswordPage from "@/pages/ResetPasswordPage";
import TimeTablePage from "@/pages/dashbord/time-table-page";
import RunViewPage from "@/pages/dashbord/run-view-page";
import TimetableExportPage from "@/pages/timetable-export-page";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Navigate to="/dashboard" replace />,
    errorElement: <ErrorPage />,
  },
  {
    element: <PublicRoute />,
    children: [
      { path: "/login", element: <LoginPage />, errorElement: <ErrorPage /> },
      { path: "/reset-password", element: <ResetPasswordPage />, errorElement: <ErrorPage /> },
      { path: "/sign-up", element: <SignUpPage />, errorElement: <ErrorPage /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: "/dashboard",
        element: <Layout />,
        errorElement: <ErrorPage />,
        children: [
          { index: true, element: <HomePage /> },
          { path: "majors", element: <MajorsPage /> },
          { path: "cohorts", element: <CohortsPage /> },
          { path: "teachers", element: <TeachersPage /> },
          { path: "modules", element: <ModulesPage /> },
          { path: "rooms", element: <RoomsPage /> },
          { path: "time-table", element: <TimeTablePage /> },
          { path: "time-table/run/:runId", element: <RunViewPage /> },
          { path: "time-table/export", element: <TimetableExportPage /> },
          { path: "profile", element: <ProfilePage /> },
        ],
      },
    ],
  },
]);