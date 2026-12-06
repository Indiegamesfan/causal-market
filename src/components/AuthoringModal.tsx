import {
  Check,
  Copy,
  Download,
  FileJson,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useGraphStore } from '../store/graphStore';
import { useUiStore } from '../store/uiStore';
import type {
  CausalEdge,
  CausalNode,
  ConfidenceLevel,
  LagBucket,
  NodeCategory,
} from '../types/graph';

type ModalTab = 'node' | 'edge' | 'json';

const LAG_TO_DAYS: Record<LagBucket, 1 | 21 | 90 | 180> = {
  immediate: 1,
  weeks: 21,
  months: 90,
  quarters: 180,
};

function slugifyId(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function AuthoringModal() {
  const authoringOpen = useUiStore((s) => s.authoringOpen);
  const setAuthoringOpen = useUiStore((s) => s.setAuthoringOpen);
  const selectedNodeId = useUiStore((s) => s.selectedNodeId);
  const setSelectedNodeId = useUiStore((s) => s.setSelectedNodeId);

  const nodes = useGraphStore((s) => s.nodes);
  const edges = useGraphStore((s) => s.edges);
  const addNode = useGraphStore((s) => s.addNode);
  const updateNode = useGraphStore((s) => s.updateNode);
  const deleteNode = useGraphStore((s) => s.deleteNode);
  const addEdge = useGraphStore((s) => s.addEdge);
  const updateEdge = useGraphStore((s) => s.updateEdge);
  const deleteEdge = useGraphStore((s) => s.deleteEdge);
  const importGraph = useGraphStore((s) => s.importGraph);
  const resetToDefault = useGraphStore((s) => s.resetToDefault);

  const [tab, setTab] = useState<ModalTab>('node');
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Node Editor State
  const [editingNodeId, setEditingNodeId] = useState<string>('__new__');
  const [nodeId, setNodeId] = useState('');
  const [nodeLabel, setNodeLabel] = useState('');
  const [nodeCategory, setNodeCategory] = useState<NodeCategory>('sector');
  const [nodeSubcategory, setNodeSubcategory] = useState('');
  const [nodeRegion, setNodeRegion] = useState('Global');
  const [nodeTicker, setNodeTicker] = useState('');
  const [nodeUnit, setNodeUnit] = useState('');
  const [nodeTags, setNodeTags] = useState('');

  // Edge Editor State
  const [editingEdgeId, setEditingEdgeId] = useState<string>('__new__');
  const [edgeId, setEdgeId] = useState('');
  const [edgeSource, setEdgeSource] = useState('');
  const [edgeTarget, setEdgeTarget] = useState('');
  const [edgePolarity, setEdgePolarity] = useState<1 | -1>(1);
  const [edgeStrength, setEdgeStrength] = useState(0.5);
  const [edgeLag, setEdgeLag] = useState<LagBucket>('immediate');
  const [edgeConfidence, setEdgeConfidence] =
    useState<ConfidenceLevel>('medium');
  const [edgeMechanism, setEdgeMechanism] = useState('');

  // JSON Tab State
  const [jsonText, setJsonText] = useState('');
  const [copied, setCopied] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const loadNodeIntoForm = (id: string) => {
    setEditingNodeId(id);
    setFeedback(null);
    if (id === '__new__') {
      setNodeId('');
      setNodeLabel('');
      setNodeCategory('sector');
      setNodeSubcategory('');
      setNodeRegion('Global');
      setNodeTicker('');
      setNodeUnit('');
      setNodeTags('');
      return;
    }
    const found = nodes.find((n) => n.id === id);
    if (!found) return;
    setNodeId(found.id);
    setNodeLabel(found.label);
    setNodeCategory(found.category);
    setNodeSubcategory(found.subcategory);
    setNodeRegion(found.region);
    setNodeTicker(found.ticker ?? '');
    setNodeUnit(found.unit ?? '');
    setNodeTags(found.tags.join(', '));
  };

  const loadEdgeIntoForm = (id: string) => {
    setEditingEdgeId(id);
    setFeedback(null);
    if (id === '__new__') {
      setEdgeId('');
      setEdgeSource(nodes[0]?.id ?? '');
      setEdgeTarget(nodes[1]?.id ?? nodes[0]?.id ?? '');
      setEdgePolarity(1);
      setEdgeStrength(0.5);
      setEdgeLag('immediate');
      setEdgeConfidence('medium');
      setEdgeMechanism('');
      return;
    }
    const found = edges.find((e) => e.id === id);
    if (!found) return;
    setEdgeId(found.id);
    setEdgeSource(found.source);
    setEdgeTarget(found.target);
    setEdgePolarity(found.polarity);
    setEdgeStrength(found.strength);
    setEdgeLag(found.lag);
    setEdgeConfidence(found.confidence);
    setEdgeMechanism(found.mechanism);
  };

  useEffect(() => {
    if (!authoringOpen) return;
    setFeedback(null);
    setConfirmReset(false);
    if (selectedNodeId && nodes.some((n) => n.id === selectedNodeId)) {
      loadNodeIntoForm(selectedNodeId);
    } else {
      loadNodeIntoForm('__new__');
    }
    loadEdgeIntoForm('__new__');
    setJsonText(JSON.stringify({ version: 1, nodes, edges }, null, 2));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authoringOpen]);

  if (!authoringOpen) return null;

  const handleSaveNode = (e: React.FormEvent) => {
    e.preventDefault();
    const finalId =
      editingNodeId === '__new__'
        ? nodeId.trim() || slugifyId(nodeLabel)
        : editingNodeId;
    if (!finalId || !nodeLabel.trim() || !nodeSubcategory.trim() || !nodeRegion.trim()) {
      setFeedback({
        type: 'err',
        text: 'ID, Label, Subcategory, and Region are required.',
      });
      return;
    }

    const payload: CausalNode = {
      id: finalId,
      label: nodeLabel.trim(),
      category: nodeCategory,
      subcategory: nodeSubcategory.trim(),
      region: nodeRegion.trim(),
      ticker: nodeTicker.trim() || undefined,
      unit: nodeUnit.trim() || undefined,
      tags: nodeTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    };

    if (editingNodeId === '__new__') {
      if (nodes.some((n) => n.id === finalId)) {
        setFeedback({
          type: 'err',
          text: `Node ID "${finalId}" already exists.`,
        });
        return;
      }
      addNode(payload);
      setEditingNodeId(finalId);
      setNodeId(finalId);
      setFeedback({ type: 'ok', text: `Added node "${payload.label}".` });
    } else {
      updateNode(editingNodeId, payload);
      setFeedback({ type: 'ok', text: `Updated node "${payload.label}".` });
    }
  };

  const handleSaveEdge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!edgeSource || !edgeTarget || edgeSource === edgeTarget) {
      setFeedback({
        type: 'err',
        text: 'Source and Target must be two distinct nodes.',
      });
      return;
    }
    if (!edgeMechanism.trim()) {
      setFeedback({
        type: 'err',
        text: 'Mechanism description is required.',
      });
      return;
    }

    const finalId =
      editingEdgeId === '__new__'
        ? edgeId.trim() || `e-${edgeSource}-${edgeTarget}-${Date.now().toString(36)}`
        : editingEdgeId;

    const payload: CausalEdge = {
      id: finalId,
      source: edgeSource,
      target: edgeTarget,
      polarity: edgePolarity,
      strength: Math.max(0, Math.min(1, edgeStrength)),
      lag: edgeLag,
      lagDays: LAG_TO_DAYS[edgeLag],
      confidence: edgeConfidence,
      mechanism: edgeMechanism.trim(),
    };

    if (editingEdgeId === '__new__') {
      addEdge(payload);
      setEditingEdgeId(finalId);
      setEdgeId(finalId);
      setFeedback({ type: 'ok', text: 'Added causal edge.' });
    } else {
      updateEdge(editingEdgeId, payload);
      setFeedback({ type: 'ok', text: 'Updated causal edge.' });
    }
  };

  const handleCopyJson = async () => {
    const out = JSON.stringify({ version: 1, nodes, edges }, null, 2);
    setJsonText(out);
    try {
      await navigator.clipboard.writeText(out);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setFeedback({ type: 'err', text: 'Clipboard write failed.' });
    }
  };

  const handleDownloadJson = () => {
    const out = JSON.stringify({ version: 1, nodes, edges }, null, 2);
    const blob = new Blob([out], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'causal-market-graph.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = () => {
    const res = importGraph(jsonText);
    if (res.ok) {
      setFeedback({
        type: 'ok',
        text: `Imported ${res.nodeCount} nodes and ${res.edgeCount} edges.`,
      });
    } else {
      setFeedback({ type: 'err', text: res.error ?? 'Import failed.' });
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setJsonText(text);
    const res = importGraph(text);
    if (res.ok) {
      setFeedback({
        type: 'ok',
        text: `Imported ${res.nodeCount} nodes and ${res.edgeCount} edges from ${file.name}.`,
      });
    } else {
      setFeedback({ type: 'err', text: res.error ?? 'Import failed.' });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-slate-700/90 bg-[#0d1320] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2">
            <FileJson className="h-4 w-4 text-sky-400" />
            <h2 className="text-sm font-semibold text-slate-100">
              Causal Graph Authoring &amp; JSON
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setAuthoringOpen(false)}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 border-b border-slate-800 bg-[#090d16] px-4 py-2">
          {(
            [
              { id: 'node', label: 'Add / Edit Node' },
              { id: 'edge', label: 'Add / Edit Edge' },
              { id: 'json', label: 'Import / Export JSON' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setFeedback(null);
                if (t.id === 'json') {
                  setJsonText(
                    JSON.stringify({ version: 1, nodes, edges }, null, 2)
                  );
                }
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                tab === t.id
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {feedback && (
          <div
            className={`mx-4 mt-3 rounded-md border px-3 py-2 text-xs ${
              feedback.type === 'ok'
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                : 'border-rose-500/40 bg-rose-500/15 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'node' && (
            <form onSubmit={handleSaveNode} className="space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Select Node to Edit or Create New
                </label>
                <div className="flex items-center gap-2">
                  <select
                    value={editingNodeId}
                    onChange={(e) => loadNodeIntoForm(e.target.value)}
                    className="flex-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500"
                  >
                    <option value="__new__">+ Create New Node</option>
                    {nodes.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.label} ({n.id})
                      </option>
                    ))}
                  </select>
                  {editingNodeId !== '__new__' && (
                    <button
                      type="button"
                      onClick={() => {
                        const removed = editingNodeId;
                        deleteNode(removed);
                        if (selectedNodeId === removed) {
                          setSelectedNodeId(null);
                        }
                        loadNodeIntoForm('__new__');
                        setFeedback({
                          type: 'ok',
                          text: `Deleted node "${removed}".`,
                        });
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-rose-500/40 bg-rose-500/15 px-2.5 py-1.5 text-xs text-rose-300 hover:bg-rose-500/25"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Label *
                  </label>
                  <input
                    type="text"
                    required
                    value={nodeLabel}
                    onChange={(e) => {
                      setNodeLabel(e.target.value);
                      if (editingNodeId === '__new__' && !nodeId) {
                        // Keep ID auto-derived if left blank
                      }
                    }}
                    placeholder="e.g. Copper Miners"
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-100 outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Node ID {editingNodeId === '__new__' ? '(auto if blank)' : ''}
                  </label>
                  <input
                    type="text"
                    disabled={editingNodeId !== '__new__'}
                    value={
                      editingNodeId === '__new__'
                        ? nodeId || slugifyId(nodeLabel)
                        : nodeId
                    }
                    onChange={(e) => setNodeId(e.target.value)}
                    placeholder="copper-miners"
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-100 outline-none focus:border-sky-500 disabled:opacity-60"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Category *
                  </label>
                  <select
                    value={nodeCategory}
                    onChange={(e) =>
                      setNodeCategory(e.target.value as NodeCategory)
                    }
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-100 outline-none focus:border-sky-500"
                  >
                    <option value="driver">Driver</option>
                    <option value="commodity">Commodity</option>
                    <option value="macro">Macro &amp; FX</option>
                    <option value="sector">Sector</option>
                    <option value="index">Index</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Subcategory *
                  </label>
                  <input
                    type="text"
                    required
                    value={nodeSubcategory}
                    onChange={(e) => setNodeSubcategory(e.target.value)}
                    placeholder="e.g. Industrial Metals"
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-100 outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Region *
                  </label>
                  <input
                    type="text"
                    required
                    value={nodeRegion}
                    onChange={(e) => setNodeRegion(e.target.value)}
                    placeholder="Global / US / EU / Asia"
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-100 outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Ticker (optional)
                  </label>
                  <input
                    type="text"
                    value={nodeTicker}
                    onChange={(e) => setNodeTicker(e.target.value)}
                    placeholder="e.g. COPX"
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-100 outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Unit (optional)
                  </label>
                  <input
                    type="text"
                    value={nodeUnit}
                    onChange={(e) => setNodeUnit(e.target.value)}
                    placeholder="$/bbl, bps, index"
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-100 outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={nodeTags}
                    onChange={(e) => setNodeTags(e.target.value)}
                    placeholder="energy, inflation, shipping"
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-100 outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-md bg-sky-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>
                    {editingNodeId === '__new__' ? 'Create Node' : 'Save Node'}
                  </span>
                </button>
              </div>
            </form>
          )}

          {tab === 'edge' && (
            <form onSubmit={handleSaveEdge} className="space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Select Edge to Edit or Create New
                </label>
                <div className="flex items-center gap-2">
                  <select
                    value={editingEdgeId}
                    onChange={(e) => loadEdgeIntoForm(e.target.value)}
                    className="flex-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500"
                  >
                    <option value="__new__">+ Create New Causal Link</option>
                    {edges.map((ed) => (
                      <option key={ed.id} value={ed.id}>
                        {ed.source} {ed.polarity > 0 ? '→ (+)' : '→ (-)'}{' '}
                        {ed.target} ({ed.strength})
                      </option>
                    ))}
                  </select>
                  {editingEdgeId !== '__new__' && (
                    <button
                      type="button"
                      onClick={() => {
                        const removed = editingEdgeId;
                        deleteEdge(removed);
                        loadEdgeIntoForm('__new__');
                        setFeedback({ type: 'ok', text: 'Deleted edge.' });
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-rose-500/40 bg-rose-500/15 px-2.5 py-1.5 text-xs text-rose-300 hover:bg-rose-500/25"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Source Node *
                  </label>
                  <select
                    value={edgeSource}
                    onChange={(e) => setEdgeSource(e.target.value)}
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-100 outline-none focus:border-sky-500"
                  >
                    {nodes.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Target Node *
                  </label>
                  <select
                    value={edgeTarget}
                    onChange={(e) => setEdgeTarget(e.target.value)}
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-100 outline-none focus:border-sky-500"
                  >
                    {nodes.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Polarity
                  </label>
                  <select
                    value={edgePolarity}
                    onChange={(e) =>
                      setEdgePolarity(Number(e.target.value) === -1 ? -1 : 1)
                    }
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-100 outline-none focus:border-sky-500"
                  >
                    <option value={1}>+1 (Positive / Same)</option>
                    <option value={-1}>-1 (Negative / Inverse)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Strength ({edgeStrength.toFixed(2)})
                  </label>
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={edgeStrength}
                    onChange={(e) =>
                      setEdgeStrength(parseFloat(e.target.value))
                    }
                    className="w-full accent-sky-400 mt-1.5"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Lag Horizon
                  </label>
                  <select
                    value={edgeLag}
                    onChange={(e) => setEdgeLag(e.target.value as LagBucket)}
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-100 outline-none focus:border-sky-500"
                  >
                    <option value="immediate">Immediate (1d)</option>
                    <option value="weeks">Weeks (21d)</option>
                    <option value="months">Months (90d)</option>
                    <option value="quarters">Quarters (180d)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Confidence
                  </label>
                  <select
                    value={edgeConfidence}
                    onChange={(e) =>
                      setEdgeConfidence(e.target.value as ConfidenceLevel)
                    }
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-100 outline-none focus:border-sky-500"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Causal Mechanism *
                </label>
                <textarea
                  required
                  rows={3}
                  value={edgeMechanism}
                  onChange={(e) => setEdgeMechanism(e.target.value)}
                  placeholder="Explain the economic transmission mechanism..."
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-100 outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-md bg-sky-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>
                    {editingEdgeId === '__new__' ? 'Create Edge' : 'Save Edge'}
                  </span>
                </button>
              </div>
            </form>
          )}

          {tab === 'json' && (
            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyJson()}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-slate-400" />
                    )}
                    <span>{copied ? 'Copied' : 'Copy JSON'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadJson}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                  >
                    <Download className="h-3.5 w-3.5 text-slate-400" />
                    <span>Download</span>
                  </button>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800">
                    <Upload className="h-3.5 w-3.5 text-slate-400" />
                    <span>Upload .json</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      onChange={(e) => void handleFileUpload(e)}
                      className="hidden"
                    />
                  </label>
                </div>

                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 text-xs font-medium text-amber-300 hover:bg-amber-500/25"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset to Seed Graph</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        resetToDefault();
                        setConfirmReset(false);
                        setFeedback({
                          type: 'ok',
                          text: 'Graph reset to built-in seed data.',
                        });
                      }}
                      className="rounded-md bg-rose-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-400"
                    >
                      Confirm Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="rounded-md border border-slate-700 px-2 py-1.5 text-xs text-slate-300"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>

              <textarea
                rows={15}
                value={jsonText}
                onChange={(e) => setJsonText(e.target.value)}
                spellCheck={false}
                className="w-full rounded-lg border border-slate-700 bg-[#090d16] p-3 font-mono text-[11px] text-slate-200 outline-none focus:border-sky-500"
              />

              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400 tabular-nums">
                  Current graph: {nodes.length} nodes, {edges.length} edges
                </span>
                <button
                  type="button"
                  onClick={handleImportJson}
                  className="inline-flex items-center gap-1.5 rounded-md bg-sky-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Validate &amp; Import JSON</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
