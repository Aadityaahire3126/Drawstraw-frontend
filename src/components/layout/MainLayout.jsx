
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Navbar from "./navbar";

export default function MainLayout() {
  return (
    <div className="min-h-screen bg-[#F4F7FB]">
      <Sidebar />

      <div className="min-h-screen pl-64">
        <Navbar />

        <main className="min-h-[calc(100vh-88px)] p-5 md:p-8">
          <div className="mx-auto w-full max-w-[1600px]">
            <Outlet />
          </div>
        </main>

        <footer className="px-8 pb-5 text-center text-[11px] text-slate-400">
          © {new Date().getFullYear()} DataStraw Workforce Management System
        </footer>
      </div>
    </div>
  );
}
