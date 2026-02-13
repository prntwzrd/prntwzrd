"use client";

import Sidebar from "@/components/Sidebar";
import StatsBar from "@/components/StatsBar";
import RFQList from "@/components/RFQList";
import RFQDetail from "@/components/RFQDetail";
import ActivityFeed from "@/components/ActivityFeed";

export default function Dashboard() {
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Stats */}
        <div className="p-4 pb-0">
          <StatsBar />
        </div>

        {/* Main content */}
        <div className="flex-1 flex min-h-0 p-4 gap-4">
          {/* RFQ List */}
          <div className="w-80 shrink-0 glass-card rounded-xl overflow-hidden flex flex-col">
            <RFQList />
          </div>

          {/* RFQ Detail */}
          <div className="flex-1 glass-card rounded-xl overflow-hidden flex flex-col min-w-0">
            <RFQDetail />
          </div>

          {/* Activity Feed */}
          <div className="w-72 shrink-0 overflow-y-auto">
            <ActivityFeed />
          </div>
        </div>
      </div>
    </div>
  );
}
