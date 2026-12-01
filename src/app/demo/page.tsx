import DashboardLayout from "../(dashboard)/layout";
import DashboardPage from "../(dashboard)/page";
import { DemoSessionBootstrap } from "@/components/layout/DemoSessionBootstrap";

export const metadata = {
  title: "VyaparPilot AI - Interactive Demo Console",
  description:
    "Interactive merchant copilot demo powered by the VANIK trust engine. Live chat, streaming evidence graph DAG, and hash-verified action approvals.",
};

export default function DemoPage() {
  return (
    <DashboardLayout>
      <DemoSessionBootstrap />
      <DashboardPage />
    </DashboardLayout>
  );
}
