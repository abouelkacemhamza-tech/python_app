import { createBrowserRouter, Navigate } from "react-router-dom";
import Layout from "@/layouts/layout";
import HomePage from "@/pages/dashbord/home-page";
import ProfessorsPage from "@/pages/dashbord/professors-page";
import CoursesPage from "@/pages/dashbord/courses-page";
import FieldsPage from "@/pages/dashbord/fields-page";
import RoomsPage from "@/pages/dashbord/rooms-page";
import LoginPage from "@/pages/login-page";
import ErrorPage from "@/pages/ErrorPage";
import ProtectedRoute from "@/context/ProtectedRoute";
import PublicRoute from "@/context/PublicRoute";
import SignUpPage from "@/pages/SignUpPage";
import ProfilePage from "@/pages/profile-page";
import ResetPasswordPage from "@/pages/ResetPasswordPage";
import TimeTablePage from "@/pages/dashbord/time-table-page";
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
          { path: "professors", element: <ProfessorsPage /> },
          { path: "courses", element: <CoursesPage /> },
          { path: "fields", element: <FieldsPage /> },
          { path: "rooms", element: <RoomsPage /> },
          { path: "time-table", element: <TimeTablePage /> },
          { path: "time-table/export", element: <TimetableExportPage /> },
          { path: "profile", element: <ProfilePage /> },
        ],
      },
    ],
  },
]);
