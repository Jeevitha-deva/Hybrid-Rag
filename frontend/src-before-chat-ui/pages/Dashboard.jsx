
import { useEffect, useState } from "react";

import Sidebar from "../components/Sidebar";
import StatusCard from "../components/StatusCard";
import OverviewCard from "../components/OverviewCard";
import { checkBackendHealth } from "../api/health";

function Dashboard() {
  const [backendStatus, setBackendStatus] = useState({
    status: "pending",
    message: "Checking backend connection..."
  });

  useEffect(() => {
    async function fetchHealth() {
      const result = await checkBackendHealth();
      setBackendStatus(result);
    }

    fetchHealth();
  }, []);

  return (
    <div className="dashboard-layout">

      <Sidebar />

      <main className="main-content">

        <header className="dashboard-header">
          <div>
            <h1>Dashboard</h1>
            <p>Welcome to your Hybrid RAG Pipeline</p>
          </div>
        </header>

        <section className="overview-section">
          <h2>Overview</h2>

          <div className="overview-grid">
            <OverviewCard
              title="Total Documents"
              value="0"
              description="Documents uploaded"
            />

            <OverviewCard
              title="Total Queries"
              value="0"
              description="Questions processed"
            />

            <OverviewCard
              title="Retrieved Chunks"
              value="0"
              description="Chunks retrieved"
            />
          </div>
        </section>

        <section className="status-section">
          <h2>System Status</h2>

          <div className="status-grid">

            <StatusCard
              title="Backend API"
              status={backendStatus.status}
              description={backendStatus.message}
            />

            <StatusCard
              title="Vector Database"
              status="pending"
              description="Database setup pending"
            />

            <StatusCard
              title="Retrieval Engine"
              status="pending"
              description="Retrieval setup pending"
            />

          </div>
        </section>

      </main>
    </div>
  );
}

export default Dashboard;
