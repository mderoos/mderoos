import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useStore } from "../../store/useStore";
import type { Config, SystemConfig, EmulatorConfig, ScanResult } from "../../types";

// ── Helpers ──────────────────────────────────────────────────────────────────

function newSystem(): SystemConfig {
  return {
    id: `system-${Date.now()}`,
    name: "",
    rom_path: "",
    emulator_id: "retroarch",
    extensions: [],
  };
}

function newEmulator(): EmulatorConfig {
  return {
    id: `emu-${Date.now()}`,
    name: "",
    executable_path: "",
    args: ["{rom}"],
  };
}

// ── Sub-components ───────────────────────────────────────────────────────────

function SectionHeader({ title }: { title: string }) {
  return (
    <h2 className="text-xs font-semibold uppercase tracking-widest text-accent-purple mb-3 mt-6 first:mt-0">
      {title}
    </h2>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs text-text-muted">{label}</span>
      {children}
    </label>
  );
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={[
        "bg-bg-card border border-border-subtle rounded-md px-3 py-1.5 text-sm text-text-primary",
        "placeholder-text-dim focus:outline-none focus:border-accent-purple transition-colors",
        props.className ?? "",
      ].join(" ")}
    />
  );
}

// ── Settings page ────────────────────────────────────────────────────────────

export default function Settings() {
  const { setConfig } = useStore();
  const [config, setLocalConfig] = useState<Config | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);
  const [scanResults, setScanResults] = useState<Record<string, ScanResult>>({});
  const [scanning, setScanning] = useState<Record<string, boolean>>({});

  useEffect(() => {
    invoke<Config>("load_config").then(setLocalConfig);
  }, []);

  if (!config) {
    return (
      <div className="flex items-center justify-center h-full text-text-dim text-sm">
        Loading config…
      </div>
    );
  }

  async function handleSave() {
    if (!config) return;
    setSaving(true);
    try {
      await invoke("save_config", { config });
      setConfig(config);
      setSavedMsg(true);
      setTimeout(() => setSavedMsg(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  async function handleScan(system: SystemConfig) {
    setScanning((s) => ({ ...s, [system.id]: true }));
    try {
      const result = await invoke<ScanResult>("scan_roms", {
        systemId: system.id,
        path: system.rom_path,
        extensions: system.extensions,
      });
      setScanResults((r) => ({ ...r, [system.id]: result }));
    } catch (e) {
      setScanResults((r) => ({
        ...r,
        [system.id]: { added: 0, skipped: 0, total: 0 },
      }));
    } finally {
      setScanning((s) => ({ ...s, [system.id]: false }));
    }
  }

  function updateSystem(idx: number, partial: Partial<SystemConfig>) {
    setLocalConfig((c) => {
      if (!c) return c;
      const systems = c.systems.map((s, i) =>
        i === idx ? { ...s, ...partial } : s
      );
      return { ...c, systems };
    });
  }

  function updateEmulator(idx: number, partial: Partial<EmulatorConfig>) {
    setLocalConfig((c) => {
      if (!c) return c;
      const emulators = c.emulators.map((e, i) =>
        i === idx ? { ...e, ...partial } : e
      );
      return { ...c, emulators };
    });
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-2xl mx-auto px-6 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-lg font-semibold text-text-primary">Settings</h1>
          <div className="flex items-center gap-3">
            {savedMsg && (
              <span className="text-accent-cyan text-sm">Saved!</span>
            )}
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 bg-accent-purple hover:bg-accent-purpleDim disabled:opacity-50
                         text-white text-sm font-medium rounded-lg shadow-neon transition-colors"
            >
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>

        {/* Systems */}
        <SectionHeader title="Systems" />
        <div className="space-y-4">
          {config.systems.map((sys, idx) => (
            <div
              key={sys.id}
              className="bg-bg-card border border-border-subtle rounded-lg p-4 space-y-3"
            >
              <div className="grid grid-cols-2 gap-3">
                <Field label="Name">
                  <Input
                    value={sys.name}
                    placeholder="Super Nintendo"
                    onChange={(e) => updateSystem(idx, { name: e.target.value })}
                  />
                </Field>
                <Field label="System ID (unique)">
                  <Input
                    value={sys.id}
                    placeholder="snes"
                    onChange={(e) => updateSystem(idx, { id: e.target.value })}
                  />
                </Field>
              </div>
              <Field label="ROM folder path">
                <Input
                  value={sys.rom_path}
                  placeholder="C:\ROMs\SNES"
                  onChange={(e) =>
                    updateSystem(idx, { rom_path: e.target.value })
                  }
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Emulator ID">
                  <Input
                    value={sys.emulator_id}
                    placeholder="retroarch"
                    onChange={(e) =>
                      updateSystem(idx, { emulator_id: e.target.value })
                    }
                  />
                </Field>
                <Field label="Extensions (comma-separated)">
                  <Input
                    value={sys.extensions.join(", ")}
                    placeholder="sfc, smc, zip"
                    onChange={(e) =>
                      updateSystem(idx, {
                        extensions: e.target.value
                          .split(",")
                          .map((x) => x.trim().toLowerCase())
                          .filter(Boolean),
                      })
                    }
                  />
                </Field>
              </div>
              <div className="flex items-center gap-3 pt-1">
                <button
                  onClick={() => handleScan(sys)}
                  disabled={scanning[sys.id]}
                  className="px-3 py-1.5 border border-border-accent text-accent-purple hover:bg-accent-purple/10
                             disabled:opacity-50 rounded-md text-xs transition-colors"
                >
                  {scanning[sys.id] ? "Scanning…" : "Scan ROMs"}
                </button>
                {scanResults[sys.id] && (
                  <span className="text-xs text-text-muted">
                    {scanResults[sys.id].added} added,{" "}
                    {scanResults[sys.id].skipped} skipped (
                    {scanResults[sys.id].total} total)
                  </span>
                )}
                <button
                  onClick={() =>
                    setLocalConfig((c) =>
                      c
                        ? {
                            ...c,
                            systems: c.systems.filter((_, i) => i !== idx),
                          }
                        : c
                    )
                  }
                  className="ml-auto text-text-dim hover:text-red-400 text-xs transition-colors"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
          <button
            onClick={() =>
              setLocalConfig((c) =>
                c ? { ...c, systems: [...c.systems, newSystem()] } : c
              )
            }
            className="w-full py-2 border border-dashed border-border-subtle text-text-dim hover:text-text-primary
                       hover:border-accent-purple rounded-lg text-sm transition-colors"
          >
            + Add system
          </button>
        </div>

        {/* Emulators */}
        <SectionHeader title="Emulators" />
        <div className="space-y-4">
          {config.emulators.map((emu, idx) => (
            <div
              key={emu.id}
              className="bg-bg-card border border-border-subtle rounded-lg p-4 space-y-3"
            >
              <div className="grid grid-cols-2 gap-3">
                <Field label="Name">
                  <Input
                    value={emu.name}
                    placeholder="RetroArch"
                    onChange={(e) =>
                      updateEmulator(idx, { name: e.target.value })
                    }
                  />
                </Field>
                <Field label="Emulator ID (unique)">
                  <Input
                    value={emu.id}
                    placeholder="retroarch"
                    onChange={(e) =>
                      updateEmulator(idx, { id: e.target.value })
                    }
                  />
                </Field>
              </div>
              <Field label="Path to executable">
                <Input
                  value={emu.executable_path}
                  placeholder="C:\RetroArch\retroarch.exe"
                  onChange={(e) =>
                    updateEmulator(idx, { executable_path: e.target.value })
                  }
                />
              </Field>
              <Field label='Arguments (use {rom} for the ROM path, {core} for core)'>
                <Input
                  value={emu.args.join(" ")}
                  placeholder="-L {core} {rom}"
                  onChange={(e) =>
                    updateEmulator(idx, {
                      args: e.target.value.split(/\s+/).filter(Boolean),
                    })
                  }
                />
              </Field>
              <div className="flex justify-end">
                <button
                  onClick={() =>
                    setLocalConfig((c) =>
                      c
                        ? {
                            ...c,
                            emulators: c.emulators.filter((_, i) => i !== idx),
                          }
                        : c
                    )
                  }
                  className="text-text-dim hover:text-red-400 text-xs transition-colors"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
          <button
            onClick={() =>
              setLocalConfig((c) =>
                c ? { ...c, emulators: [...c.emulators, newEmulator()] } : c
              )
            }
            className="w-full py-2 border border-dashed border-border-subtle text-text-dim hover:text-text-primary
                       hover:border-accent-purple rounded-lg text-sm transition-colors"
          >
            + Add emulator
          </button>
        </div>

        {/* IGDB */}
        <SectionHeader title="IGDB API (for cover art & metadata)" />
        <div className="bg-bg-card border border-border-subtle rounded-lg p-4 space-y-3">
          <p className="text-xs text-text-muted leading-relaxed">
            Get your credentials at{" "}
            <span className="text-accent-cyan">dev.twitch.tv/console</span>.
            Create an app → copy Client ID and generate a Client Secret.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Client ID">
              <Input
                type="password"
                value={config.igdb?.client_id ?? ""}
                placeholder="••••••••"
                onChange={(e) =>
                  setLocalConfig((c) =>
                    c
                      ? {
                          ...c,
                          igdb: {
                            client_id: e.target.value,
                            client_secret: c.igdb?.client_secret ?? "",
                          },
                        }
                      : c
                  )
                }
              />
            </Field>
            <Field label="Client Secret">
              <Input
                type="password"
                value={config.igdb?.client_secret ?? ""}
                placeholder="••••••••"
                onChange={(e) =>
                  setLocalConfig((c) =>
                    c
                      ? {
                          ...c,
                          igdb: {
                            client_id: c.igdb?.client_id ?? "",
                            client_secret: e.target.value,
                          },
                        }
                      : c
                  )
                }
              />
            </Field>
          </div>
        </div>
      </div>
    </div>
  );
}
