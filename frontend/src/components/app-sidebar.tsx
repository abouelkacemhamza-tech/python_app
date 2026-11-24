"use client";

import * as React from "react";
import { BookOpen, Home, User, Network, LandPlot, Calendar, GraduationCap } from "lucide-react";

import { NavMain } from "@/components/nav-main";
import { NavUser } from "@/components/nav-user";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import logo from "@/assets/logo2.png";
import logo_witout_text from "@/assets/logo-witout-text.png";

const data = [
  {
    title: "Home",
    url: "/dashboard",
    icon: Home,
  },
  {
    title: "Majors",
    url: "/dashboard/majors",
    icon: Network,
  },
  {
    title: "Cohorts",
    url: "/dashboard/cohorts",
    icon: GraduationCap,
  },
  {
    title: "Teachers",
    url: "/dashboard/teachers",
    icon: User,
  },
  {
    title: "Modules",
    url: "/dashboard/modules",
    icon: BookOpen,
  },
  {
    title: "Rooms",
    url: "/dashboard/rooms",
    icon: LandPlot,
  },
  {
    title: "Time Table",
    url: "/dashboard/time-table",
    icon: Calendar,
  },
];

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { open } = useSidebar();

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <div className="h-20 flex items-center justify-center">
          {open ? (
            <img src={logo} alt="logo" className="w-30" />
          ) : (
            <img src={logo_witout_text} alt="logo" className="w-10" />
          )}
        </div>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
