import { useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { invoke } from "@tauri-apps/api/core";
import { useStore } from "./store/useStore";
import Sidebar from "./components/Sidebar/Sidebar";
import GameGrid from "./components/GameGrid/GameGrid";
import Settings from "./components/Settings/Settings";
import type { Config } from "./types";

export default function App() {
  const { systems, setConfig, selectedSystemId, setSelectedSystemId } =
    useStore();

  useEffect(() => {
    invoke<Config>("load_config").then((config) => {
      setConfig(config);
      if (config.systems.length > 0) {
        setSelectedSystemId(config.systems[0].id);
      }
    });
  }, []);

  const defaultRoute =
    selectedSystemId != null
      ? `/system/${selectedSystemId}`
      : systems.length > 0
      ? `/system/${systems[0].id}`
      : "/settings";

  return (
    <div className="flex h-screen bg-bg-primary text-text-primary font-ui overflow-hidden">
      <Sidebar />

      <main className="flex-1 overflow-hidden">
        <Routes>
          <Route path="/" element={<Navigate to={defaultRoute} replace />} />
          <Route path="/system/:systemId" element={<GameGrid />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </main>
    </div>
  );
}
