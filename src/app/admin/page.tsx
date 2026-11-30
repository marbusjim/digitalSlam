import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AdminPanelClient } from "@/components/AdminPanelClient";

export const metadata: Metadata = {
  title: "Administración · Slam Book 2026",
};

export default function AdminPage() {
  return (
    <>
      <Navbar />
      <main className="w-full pt-16 flex-1 bg-[#F8FAFC]">
        <AdminPanelClient />
      </main>
      <Footer />
    </>
  );
}
