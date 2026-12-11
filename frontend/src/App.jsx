import React, { useEffect, useState } from 'react';
import { Monitor, RotateCcw, Smartphone, Users, X } from 'lucide-react';
import CitizenApp from './components/CitizenApp';
import IntelligenceDashboard from './components/IntelligenceDashboard';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [workspaceMode, setWorkspaceMode] = useState('citizen'); // citizen | admin
  const [frameMode, setFrameMode] = useState('responsive'); // responsive | phone
  const [personas, setPersonas] = useState([]);
  const [cheatSheet, setCheatSheet] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [authToken, setAuthToken] = useState('');
  const [fullGraph, setFullGraph] = useState({ nodes: [], edges: [], rings: [] });
  const [notifications, setNotifications] = useState([]);
  const [showPersonaModal, setShowPersonaModal] = useState(false);
  const [resetting, setResetting] = useState(false);

  // Auto-dismiss pitch-black splash screen after 1.5s on initial load
  useEffect(() => {
    const t = setTimeout(() => setShowSplash(false), 1500);
    return () => clearTimeout(t);
  }, []);

  async function loadBootstrapData() {
    try {
      const [csRes, grRes, nfRes] = await Promise.all([
        fetch('/api/demo/cheat-sheet'),
        fetch('/api/graph'),
        fetch('/api/notifications'),
      ]);
      const cs = await csRes.json();
      const gr = await grRes.json();
      const nf = await nfRes.json();

      setCheatSheet(cs.test_identifiers || []);
      setPersonas(cs.demo_personas || []);
      setFullGraph(gr);
      setNotifications(nf.notifications || []);

      if (!currentUser && cs.demo_personas?.length > 0) {
        const defaultUser = cs.demo_personas[0];
        setCurrentUser(defaultUser);
        setAuthToken(defaultUser.token);
      }
    } catch (err) {
      console.error('Failed to connect to STELLA SHIELD API:', err);
    }
  }

  useEffect(() => {
    loadBootstrapData();
  }, []);

  function selectPersona(p) {
    setCurrentUser(p);
    setAuthToken(p.token);
    setShowPersonaModal(false);
  }

  function switchToModerator() {
    const mod = personas.find((p) => p.role === 'moderator');
    if (mod) {
      setCurrentUser(mod);
      setAuthToken(mod.token);
    } else {
      setShowPersonaModal(true);
    }
  }

  async function handleResetDemo() {
    setResetting(true);
    try {
      await fetch('/api/demo/reset', { method: 'POST' });
      await loadBootstrapData();
    } finally {
      setResetting(false);
    }
  }

  // Pure Pitch-Black Signature Splash Screen
  if (showSplash) {
    return (
      <div
        onClick={() => setShowSplash(false)}
        className="fixed inset-0 z-50 bg-black text-white flex flex-col items-center justify-between py-12 px-6 cursor-pointer select-none"
      >
        <div className="text-xs font-semibold text-zinc-500 tracking-widest uppercase">
          SYNTHETIC PROTOTYPE • WORTEC 2027
        </div>

        <div className="flex flex-col items-center">
          <div className="text-5xl sm:text-7xl font-black tracking-tight text-white leading-none">
            STELLA
          </div>
          <div className="mt-3 bg-crimson px-6 py-2">
            <span className="text-2xl sm:text-3xl font-extrabold tracking-wide text-white block leading-none">
              SHIELD
            </span>
          </div>
        </div>

        <div className="text-center space-y-2">
          <p className="text-sm font-medium text-zinc-400">Think Before You Transfer.</p>
          <p className="text-[11px] text-zinc-600">Tap anywhere to enter</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-black flex flex-col">
      {/* Top Competition Control Strip */}
      <header className="sticky top-0 z-30 bg-black text-white px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2 border-b border-zinc-800">
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={() => setShowSplash(true)}
            title="Replay Splash Screen"
            className="flex items-center gap-1.5 font-black text-xs sm:text-sm tracking-tight"
          >
            <span>STELLA</span>
            <span className="bg-crimson px-1.5 py-0.5 text-[10px] sm:text-xs font-extrabold">
              SHIELD
            </span>
          </button>

          {/* Citizen App vs Central Intelligence Dashboard Toggle */}
          <div className="flex items-center bg-zinc-900 rounded-full p-0.5">
            <button
              onClick={() => setWorkspaceMode('citizen')}
              className={`px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold transition ${
                workspaceMode === 'citizen' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Citizen App
            </button>
            <button
              onClick={() => setWorkspaceMode('admin')}
              className={`px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold transition ${
                workspaceMode === 'admin' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Admin Console
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {/* Responsive vs Phone Preview Frame toggle on wider screens */}
          {workspaceMode === 'citizen' && (
            <button
              onClick={() => setFrameMode(frameMode === 'responsive' ? 'phone' : 'responsive')}
              title="Toggle Responsive Fluid View / Mobile Frame Preview"
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-900 hover:bg-zinc-800 text-[11px] font-bold text-zinc-300"
            >
              {frameMode === 'responsive' ? (
                <>
                  <Smartphone className="w-3.5 h-3.5" /> Mobile Frame
                </>
              ) : (
                <>
                  <Monitor className="w-3.5 h-3.5" /> Full Responsive
                </>
              )}
            </button>
          )}

          {/* Active Persona Switcher (essential for multi-user independent report live demo) */}
          <button
            onClick={() => setShowPersonaModal(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-900 hover:bg-zinc-800 text-[11px] font-bold text-white"
          >
            <Users className="w-3.5 h-3.5 text-crimson" />
            <span className="max-w-[110px] sm:max-w-none truncate">
              {currentUser ? `${currentUser.name.split(' ')[0]} (${currentUser.role})` : 'Persona'}
            </span>
          </button>

          <button
            onClick={handleResetDemo}
            disabled={resetting}
            title="Reset Synthetic Demo Dataset"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-zinc-900 hover:bg-zinc-800 text-[11px] font-bold text-zinc-300"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{resetting ? 'Resetting...' : 'Reset Demo'}</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1">
        {workspaceMode === 'citizen' ? (
          <CitizenApp
            currentUser={currentUser}
            authToken={authToken}
            cheatSheet={cheatSheet}
            fullGraph={fullGraph}
            notifications={notifications}
            onRefreshGlobal={loadBootstrapData}
            onOpenAccountModal={() => setShowPersonaModal(true)}
            onOpenAdminConsole={() => setWorkspaceMode('admin')}
            frameMode={frameMode}
          />
        ) : (
          <IntelligenceDashboard
            currentUser={currentUser}
            authToken={authToken}
            fullGraph={fullGraph}
            onSwitchToModerator={switchToModerator}
            onRefreshGlobal={loadBootstrapData}
          />
        )}
      </main>

      {/* Persona Switcher Modal for Multi-User Live Judging Demo */}
      {showPersonaModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black text-black">Switch Demo Account</h2>
                <p className="text-xs text-zinc-500">
                  Switch between independent citizens, merchant appellant, and moderator during live judging.
                </p>
              </div>
              <button
                onClick={() => setShowPersonaModal(false)}
                className="p-1.5 rounded-full hover:bg-surface"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              {personas.map((p) => (
                <button
                  key={p.id}
                  onClick={() => selectPersona(p)}
                  className={`w-full p-3.5 rounded-xl text-left flex items-center justify-between transition ${
                    currentUser?.id === p.id
                      ? 'bg-black text-white'
                      : 'bg-surface hover:bg-zinc-200 text-black'
                  }`}
                >
                  <div>
                    <div className="text-sm font-extrabold">{p.name}</div>
                    <div
                      className={`text-xs ${
                        currentUser?.id === p.id ? 'text-zinc-300' : 'text-zinc-500'
                      }`}
                    >
                      {p.email} • {p.phone_masked}
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-crimson text-white text-[10px] font-extrabold uppercase">
                    {p.role}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
