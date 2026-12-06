import { useEffect } from 'react';
import { AuthoringModal } from './components/AuthoringModal';
import { GraphCanvas } from './components/GraphCanvas';
import { MorningBriefingView } from './components/MorningBriefingView';
import { NodeInspector } from './components/NodeInspector';
import { PathFinderView } from './components/PathFinderView';
import { TopBar } from './components/TopBar';
import { useBriefingStore } from './store/briefingStore';
import { useUiStore } from './store/uiStore';

export function App() {
  const activeView = useUiStore((s) => s.activeView);
  const selectedNodeId = useUiStore((s) => s.selectedNodeId);
  const loadBriefing = useBriefingStore((s) => s.loadBriefing);

  useEffect(() => {
    void loadBriefing();
  }, [loadBriefing]);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0a0e17] text-slate-100">
      <TopBar />

      <main className="relative flex flex-1 min-h-0 overflow-hidden">
        <div className="flex-1 min-w-0 h-full overflow-hidden">
          {activeView === 'briefing' && <MorningBriefingView />}
          {activeView === 'graph' && <GraphCanvas />}
          {activeView === 'pathfinder' && <PathFinderView />}
        </div>

        {selectedNodeId && <NodeInspector />}
      </main>

      <AuthoringModal />
    </div>
  );
}

export default App;
