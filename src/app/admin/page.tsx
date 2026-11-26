import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AdminPanelClient } from "@/components/AdminPanelClient";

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
