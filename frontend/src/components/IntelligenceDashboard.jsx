import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Network,
  Scale,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import FraudGraphCanvas from './FraudGraphCanvas';

export default function IntelligenceDashboard({
  currentUser,
  authToken,
  fullGraph,
  onSwitchToModerator,
  onRefreshGlobal,
}) {
  const [subTab, setSubTab] = useState('graph'); // graph | reports | appeals | benchmark
  const [overview, setOverview] = useState(null);
  const [benchmark, setBenchmark] = useState(null);
  const [reportFilter, setReportFilter] = useState('ALL');
  const [selectedNode, setSelectedNode] = useState(null);
  const [loading, setLoading] = useState(false);
  const [brigadeResult, setBrigadeResult] = useState(null);
  const [simulating, setSimulating] = useState(false);

  async function triggerBrigadingDemo() {
    setSimulating(true);
    try {
      const res = await fetch('/api/demo/simulate-brigading?target_identifier=01711000555', {
        method: 'POST',
      });
      const data = await res.json();
      setBrigadeResult(data);
      await fetchAdminData();
      onRefreshGlobal();
    } finally {
      setSimulating(false);
    }
  }

  async function fetchAdminData() {
    setLoading(true);
    try {
      const [ovRes, bmRes] = await Promise.all([
        fetch('/api/admin/overview'),
        fetch('/api/benchmark'),
      ]);
      const ov = await ovRes.json();
      const bm = await bmRes.json();
      setOverview(ov);
      setBenchmark(bm);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchAdminData();
  }, [fullGraph]);

  async function handleModerateReport(reportId, newStatus) {
    if (currentUser?.role !== 'moderator') {
      onSwitchToModerator();
      return;
    }
    const res = await fetch(`/api/admin/reports/${reportId}/moderate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        new_status: newStatus,
        moderator_note: `Moderator decision: ${newStatus}`,
      }),
    });
    if (res.ok) {
      await fetchAdminData();
      onRefreshGlobal();
    }
  }

  async function handleResolveAppeal(appealId, decision) {
    if (currentUser?.role !== 'moderator') {
      onSwitchToModerator();
      return;
    }
    const res = await fetch(`/api/admin/appeals/${appealId}/resolve`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        decision,
        moderator_note:
          decision === 'ACCEPTED'
            ? 'Verified SIM reassignment / counter-evidence; record cleared.'
            : 'Corroborated independent receipts outweigh appeal claim.',
      }),
    });
    if (res.ok) {
      await fetchAdminData();
      onRefreshGlobal();
    }
  }

  const kpis = overview?.kpis || {};
  const filteredReports = (overview?.reports || []).filter(
    (r) => reportFilter === 'ALL' || r.status === reportFilter
  );

  return (
    <div className="w-full max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10 py-8 space-y-6">
      {/* Header Banner */}
      <div className="bg-black text-white rounded-2xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded-full bg-crimson text-white text-[10px] font-extrabold uppercase tracking-wider">
              Central Intelligence Dashboard
            </span>
            <span className="text-xs font-semibold text-zinc-400">
              SYNTHETIC TEST DATA
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            STELLA SHIELD Threat & Governance Console
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Syndicate graph discovery, Sybil brigading quarantine, due-process appeals, and STELLA-Synth-BD evaluation metrics.
          </p>
        </div>

        {currentUser?.role !== 'moderator' && (
          <button
            onClick={onSwitchToModerator}
            className="bg-white text-black text-xs font-extrabold px-4 py-2.5 rounded-full hover:bg-zinc-200 transition shrink-0"
          >
            Switch to Moderator Role to Approve/Resolve →
          </button>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Reports', val: kpis.total_reports ?? '—', accent: 'text-black' },
          { label: 'Corroborated', val: kpis.corroborated_reports ?? '—', accent: 'text-emerald-700' },
          { label: 'Sybil Quarantined', val: kpis.quarantined_brigading ?? '—', accent: 'text-crimson' },
          { label: 'Pending Appeals', val: kpis.pending_appeals ?? '—', accent: 'text-amber-600' },
          { label: 'Active Mule Rings', val: kpis.active_syndicate_rings ?? '—', accent: 'text-black' },
        ].map((item) => (
          <div key={item.label} className="bg-surface rounded-2xl p-4">
            <div className="text-xs font-bold text-zinc-500">{item.label}</div>
            <div className={`text-2xl sm:text-3xl font-black mt-1 ${item.accent}`}>{item.val}</div>
          </div>
        ))}
      </div>

      {/* Navigation Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'graph', label: 'Fraud Syndicate Graph', icon: Network },
          { id: 'reports', label: 'Moderation & Sybil Quarantine', icon: ShieldCheck },
          { id: 'appeals', label: 'Appeals & Audit Trail', icon: Scale },
          { id: 'benchmark', label: 'STEM Benchmark (STELLA-Synth-BD)', icon: Activity },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold transition ${
                subTab === tab.id
                  ? 'bg-black text-white'
                  : 'bg-surface-pill text-black hover:bg-zinc-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: CYTOSCAPE FRAUD SYNDICATE GRAPH */}
      {subTab === 'graph' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
            <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between">
              <div className="text-sm font-extrabold text-black">
                Interactive Heterogeneous Fraud Graph (Phones, MFS Wallets, Phishing URLs & Script Clusters)
              </div>
              <span className="text-[11px] font-bold text-zinc-500">
                Click any node to inspect
              </span>
            </div>
            <FraudGraphCanvas
              graphData={fullGraph}
              mode="full"
              heightClass="h-[460px]"
              onSelectNode={(n) => setSelectedNode(n)}
            />
          </div>

          <div className="lg:col-span-4 space-y-4">
            {selectedNode ? (
              <div className="bg-black text-white rounded-2xl p-5 space-y-2.5">
                <span className="px-2.5 py-0.5 rounded bg-crimson text-[10px] font-extrabold uppercase">
                  {selectedNode.ring_id || 'ISOLATED NODE'} • {selectedNode.node_type}
                </span>
                <h3 className="text-xl font-black">{selectedNode.label}</h3>
                <div className="text-xs text-zinc-300 space-y-1">
                  <div>Service / Layer: <strong>{selectedNode.provider}</strong></div>
                  <div>Independent Reports: <strong>{selectedNode.independent_reports}</strong></div>
                  <div>Graph Degree Centrality: <strong>{selectedNode.centrality}</strong></div>
                  <div>Severity Band: <strong>{selectedNode.severity}</strong></div>
                </div>
              </div>
            ) : (
              <div className="bg-surface rounded-2xl p-5 text-xs font-medium text-zinc-600">
                Select any node in the graph canvas to inspect its syndicate cluster, centrality, and corroboration status.
              </div>
            )}

            <div className="bg-surface rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-extrabold text-black">
                Discovered Multi-Entity Fraud Syndicates
              </h3>
              {(overview?.rings || []).map((r) => (
                <div key={r.ring_id} className="bg-white rounded-xl p-3.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-crimson">{r.ring_id}</span>
                    <span className="text-[11px] font-bold text-zinc-500">
                      {r.node_count} Linked Nodes
                    </span>
                  </div>
                  <div className="text-xs font-bold text-black">
                    Phishing Infrastructure: {r.phishing_domains.join(', ') || 'Script Cluster'}
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    Members: {r.sample_members.join(' • ')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: REPORT MODERATION & BRIGADING QUARANTINE */}
      {subTab === 'reports' && (
        <div className="space-y-5">
          {/* Dedicated Admin Sybil Defense Simulator (Cleanly housed in Moderation, not Citizen Form) */}
          <div className="bg-surface rounded-2xl border border-zinc-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="inline-block text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-crimson text-white mb-1.5">
                Sybil Defense Simulator
              </span>
              <h3 className="text-sm font-extrabold text-black">
                Test Automated Brigading Quarantine Against Innocent Merchant (017XX-XXX555)
              </h3>
              <p className="text-xs text-zinc-600 mt-0.5">
                Simulates 3 throwaway accounts submitting copy-paste text &amp; reused perceptual dHash screenshots.
              </p>
            </div>
            <button
              type="button"
              onClick={triggerBrigadingDemo}
              disabled={simulating}
              className="bg-black text-white text-xs font-extrabold px-5 py-2.5 rounded-xl hover:bg-zinc-800 transition shrink-0"
            >
              {simulating ? 'Running...' : 'Run 3-Bot Attack Test'}
            </button>
          </div>

          {brigadeResult && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs space-y-1">
              <div className="font-extrabold text-emerald-800">
                ✓ Attack Quarantined — Innocent Merchant {brigadeResult.target_masked} stayed{' '}
                {brigadeResult.protected_merchant_profile.risk_level} (Score{' '}
                {brigadeResult.protected_merchant_profile.risk_score}/100).
              </div>
              {brigadeResult.attack_attempts.map((a) => (
                <div key={a.report_id} className="text-emerald-900">
                  • {a.actor}: <strong>{a.status}</strong> — {a.quarantine_reason}
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {['ALL', 'CORROBORATED', 'QUARANTINED_BRIGADING', 'SUBMITTED', 'REJECTED'].map((st) => (
              <button
                key={st}
                onClick={() => setReportFilter(st)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold ${
                  reportFilter === st ? 'bg-black text-white' : 'bg-surface text-zinc-700'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredReports.map((r) => (
              <div
                key={r.id}
                className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 max-w-3xl">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-black text-black">
                      #{r.id} • {r.masked_display} ({r.provider})
                    </span>
                    <span
                      className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${
                        r.status === 'QUARANTINED_BRIGADING'
                          ? 'bg-crimson text-white'
                          : r.status === 'CORROBORATED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-zinc-200 text-zinc-800'
                      }`}
                    >
                      {r.status}
                    </span>
                    <span className="text-xs text-zinc-500">
                      Reporter: {r.reporter_name} (Trust {r.silent_trust_weight})
                    </span>
                  </div>
                  <div className="text-xs font-bold text-zinc-800">{r.scam_category}</div>
                  <p className="text-xs text-zinc-600">{r.narrative_redacted}</p>
                  {r.quarantine_reason && (
                    <div className="text-xs font-bold text-crimson flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {r.quarantine_reason}
                    </div>
                  )}
                  {r.evidence_image_url && (
                    <a
                      href={r.evidence_image_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-black underline"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Open Auto-Redacted Receipt (dHash: {r.evidence_dhash})
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleModerateReport(r.id, 'CORROBORATED')}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-black text-white text-xs font-bold hover:bg-zinc-800"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Corroborate
                  </button>
                  <button
                    onClick={() => handleModerateReport(r.id, 'REJECTED')}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-surface text-black text-xs font-bold hover:bg-zinc-200"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: APPEALS & AUDIT LOG */}
      {subTab === 'appeals' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-3">
            <h3 className="text-base font-extrabold text-black">Dispute & SIM-Recycling Appeals</h3>
            {(overview?.appeals || []).map((a) => (
              <div key={a.id} className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-black text-black">
                      Appeal #{a.id} • {a.masked_display} ({a.primary_provider})
                    </span>
                    <div className="text-xs text-zinc-500">
                      {a.reason_type} • Filed by {a.appellant_name} • OTP Verified: {a.otp_verified ? 'Yes' : 'No'}
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold">
                    {a.status}
                  </span>
                </div>
                <p className="text-xs text-zinc-700">{a.explanation}</p>
                {a.counter_evidence_note && (
                  <div className="text-xs text-zinc-500">Proof Note: {a.counter_evidence_note}</div>
                )}
                <div className="flex gap-2">
                  <button
                    onClick={() => handleResolveAppeal(a.id, 'ACCEPTED')}
                    className="bg-black text-white text-xs font-bold px-3.5 py-2 rounded-lg"
                  >
                    Accept & Clear Record
                  </button>
                  <button
                    onClick={() => handleResolveAppeal(a.id, 'REJECTED')}
                    className="bg-surface text-black text-xs font-bold px-3.5 py-2 rounded-lg"
                  >
                    Reject Appeal
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 space-y-3">
            <h3 className="text-base font-extrabold text-black">Immutable Governance Audit Trail</h3>
            <div className="bg-surface rounded-2xl p-4 space-y-3 max-h-[520px] overflow-y-auto">
              {(overview?.audit_logs || []).map((log) => (
                <div key={log.id} className="bg-white rounded-xl p-3.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold text-crimson">
                      {log.action_type}
                    </span>
                    <span className="text-[10px] text-zinc-400">
                      {new Date(log.created_at).toLocaleTimeString()}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-black">{log.actor_name}</div>
                  <p className="text-xs text-zinc-600">{log.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: QUANTITATIVE STEM BENCHMARK SUITE */}
      {subTab === 'benchmark' && benchmark && (
        <div className="space-y-5">
          <div className="bg-surface rounded-2xl p-5">
            <div className="text-xs font-extrabold uppercase text-crimson mb-1">
              {benchmark.ai_nlp_and_url.dataset_name}
            </div>
            <p className="text-xs text-zinc-600">{benchmark.disclaimer}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-black text-white rounded-2xl p-5 space-y-2">
              <div className="text-xs font-bold text-zinc-400">Code-Mixed Scam NLP F1-Score</div>
              <div className="text-3xl font-black">
                {(benchmark.ai_nlp_and_url.overall.f1 * 100).toFixed(1)}%
              </div>
              <div className="text-xs text-zinc-300">
                Precision {(benchmark.ai_nlp_and_url.overall.precision * 100).toFixed(1)}% • Recall{' '}
                {(benchmark.ai_nlp_and_url.overall.recall * 100).toFixed(1)}% ({benchmark.ai_nlp_and_url.held_out_test_samples} held-out test msgs)
              </div>
            </div>

            <div className="bg-black text-white rounded-2xl p-5 space-y-2">
              <div className="text-xs font-bold text-zinc-400">URL Phishing Detector Accuracy</div>
              <div className="text-3xl font-black">
                {(benchmark.ai_nlp_and_url.url_detector.accuracy * 100).toFixed(1)}%
              </div>
              <div className="text-xs text-zinc-300">
                False Positive Rate: {(benchmark.ai_nlp_and_url.url_detector.false_positive_rate * 100).toFixed(1)}%
              </div>
            </div>

            <div className="bg-black text-white rounded-2xl p-5 space-y-2">
              <div className="text-xs font-bold text-zinc-400">Blind-Index Search Latency (p95)</div>
              <div className="text-3xl font-black">{benchmark.performance.p95_latency_ms} ms</div>
              <div className="text-xs text-zinc-300">
                Median p50: {benchmark.performance.p50_latency_ms} ms • 0 Raw PII Stored
              </div>
            </div>
          </div>

          {/* Language Slice Breakdown Table */}
          <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-zinc-200 text-sm font-extrabold text-black">
              Per-Language Slice Evaluation (Bangla, Banglish, English, Mixed)
            </div>
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-surface text-zinc-600 font-bold">
                <tr>
                  <th className="px-5 py-3">Language Slice</th>
                  <th className="px-5 py-3">Held-Out Samples</th>
                  <th className="px-5 py-3">Precision</th>
                  <th className="px-5 py-3">Recall</th>
                  <th className="px-5 py-3">F1-Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 font-semibold">
                {Object.entries(benchmark.ai_nlp_and_url.per_language).map(([lang, m]) => (
                  <tr key={lang}>
                    <td className="px-5 py-3 font-extrabold uppercase">{lang}</td>
                    <td className="px-5 py-3">{m.samples_test}</td>
                    <td className="px-5 py-3">{(m.precision * 100).toFixed(1)}%</td>
                    <td className="px-5 py-3">{(m.recall * 100).toFixed(1)}%</td>
                    <td className="px-5 py-3 text-emerald-700 font-black">
                      {(m.f1 * 100).toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {loading && <div className="text-xs text-zinc-400">Refreshing intelligence metrics...</div>}
    </div>
  );
}
