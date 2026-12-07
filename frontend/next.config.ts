import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/journal-results", destination: "/dashboard/journal-results", permanent: true },
      { source: "/constraints", destination: "/dashboard/constraints", permanent: true },
      { source: "/timetable", destination: "/dashboard/timetable", permanent: true },
      { source: "/generator", destination: "/dashboard/generator", permanent: true },
      { source: "/conflict-graph", destination: "/dashboard/conflict-graph", permanent: true },
      { source: "/analytics", destination: "/dashboard/analytics", permanent: true },
      { source: "/exports", destination: "/dashboard/exports", permanent: true },
      { source: "/courses", destination: "/dashboard/courses", permanent: true },
      { source: "/faculty", destination: "/dashboard/faculty", permanent: true },
      { source: "/departments", destination: "/dashboard/departments", permanent: true },
      { source: "/rooms", destination: "/dashboard/rooms", permanent: true },
      { source: "/student-groups", destination: "/dashboard/student-groups", permanent: true },
      { source: "/semesters", destination: "/dashboard/semesters", permanent: true },
      { source: "/enrollment", destination: "/dashboard/enrollment", permanent: true },
      { source: "/settings", destination: "/dashboard/settings", permanent: true },
      { source: "/help", destination: "/dashboard/help", permanent: true },
    ];
  },
};


export default nextConfig;
