import React, { useState, useEffect, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import Link from '@/components/shared/Link';
import {
  ShoppingBag,
  MessageSquare,
  CreditCard,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Users,
  Package,
  Image as ImageIcon,
  BarChart3,
} from 'lucide-react';
import { useAuth, getAdminAuthHeaders } from '@/context/AuthContext';
import { DivisionType } from '@/types';

interface AdminOutletContext {
  selectedDivisionFilter?: DivisionType | 'all';
}

interface DivisionMetrics {
  orders: number;
  enquiries: number;
  revenue: number;
  pendingPayments: number;
}

interface MonthlyPoint {
  label: string;
  year: number;
  orders: number;
  enquiries: number;
  revenue: number;
}

interface DashboardKpiData {
  period: { start: string; label: string; division: string };
  kpis: {
    revenue: { current: number; previous: number; trendPercent: number };
    orders: { current: number; previous: number; trendPercent: number };
    enquiries: { current: number; previous: number; trendPercent: number };
    pendingVerifications: { current: number; trendPercent: number | null };
  };
  allTime?: {
    revenue: number;
    pendingAmount: number;
    orders: number;
    enquiries: number;
    verifiedPayments: number;
    pendingVerifications: number;
    rejectedPayments: number;
    customers: number;
    products: number;
    mediaAssets: number;
  };
  ordersByStatus?: Record<string, number>;
  enquiriesByStatus?: Record<string, number>;
  byDivision?: Record<string, DivisionMetrics>;
  monthlySeries?: MonthlyPoint[];
  recentOrders?: Array<{
    id: string;
    division: string;
    status: string;
    total_etb?: number;
    shipping_name?: string;
    shipping_email?: string;
    created_at: string;
  }>;
  recentEnquiries?: Array<{
    id: string;
    division: string;
    status: string;
    subject?: string;
    customer_name?: string;
    customer_email?: string;
    created_at: string;
  }>;
}

interface PaymentRecord {
  id: string;
  division: string;
  order_id: string | null;
  enquiry_id: string | null;
  customer_email: string;
  amount_etb: number;
  payment_method: string;
  proof_file_url: string | null;
  transaction_reference: string | null;
  status: string;
  created_at: string;
}

const DIVISION_LABELS: Record<string, { label: string; color: string; bar: string }> = {
  bvibe: { label: 'B-VIBE Garment', color: 'text-[#C84B1A]', bar: 'bg-[#C84B1A]' },
  tx: { label: 'Tx Digital', color: 'text-[#2563EB]', bar: 'bg-[#2563EB]' },
  consulting: { label: 'Consulting', color: 'text-[#C8961E]', bar: 'bg-[#C8961E]' },
  branding: { label: 'Branding', color: 'text-[#06D6A0]', bar: 'bg-[#06D6A0]' },
};

function TrendBadge({ value }: { value: number | null | undefined }) {
  if (value === null || value === undefined) return null;
  const positive = value >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
        positive ? 'bg-[#06D6A0]/15 text-[#06D6A0]' : 'bg-[#C84B1A]/15 text-[#C84B1A]'
      }`}
    >
      {positive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
      {positive ? '+' : ''}
      {value}%
    </span>
  );
}

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const outletCtx = useOutletContext<AdminOutletContext | undefined>();
  const divisionFilter = outletCtx?.selectedDivisionFilter || 'all';
  const isSuperAdmin = user?.role === 'super_admin';
  const division = user?.division;

  const [scopeMode, setScopeMode] = useState<'allTime' | 'month'>('allTime');
  const [kpiData, setKpiData] = useState<DashboardKpiData | null>(null);
  const [pendingPayments, setPendingPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTelemetryData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const headers = getAdminAuthHeaders();
      const params = new URLSearchParams();
      if (isSuperAdmin && divisionFilter && divisionFilter !== 'all') {
        params.set('division', divisionFilter);
      }
      const query = params.toString() ? `?${params.toString()}` : '';

      const payParams = new URLSearchParams({ status: 'payment_submitted' });
      if (isSuperAdmin && divisionFilter && divisionFilter !== 'all') {
        payParams.set('division', divisionFilter);
      }

      const [kpiRes, paymentsRes] = await Promise.all([
        fetch(`/api/admin/dashboard/kpis${query}`, { headers }),
        fetch(`/api/admin/payments?${payParams.toString()}`, { headers }),
      ]);

      const errors: string[] = [];
      if (kpiRes.ok) {
        const kpiJson = await kpiRes.json();
        if (kpiJson.kpis) setKpiData(kpiJson);
      } else {
        const d = await kpiRes.json().catch(() => ({}));
        errors.push(d.error || `KPIs request failed (HTTP ${kpiRes.status})`);
      }

      if (paymentsRes.ok) {
        const paymentsJson = await paymentsRes.json();
        setPendingPayments(Array.isArray(paymentsJson.payments) ? paymentsJson.payments : []);
      } else {
        const d = await paymentsRes.json().catch(() => ({}));
        errors.push(d.error || `Payments request failed (HTTP ${paymentsRes.status})`);
      }

      if (errors.length > 0) {
        setError(errors.join(' · '));
      }
    } catch (err) {
      console.error('Fetch dashboard telemetry error:', err);
      setError(err instanceof Error ? err.message : 'Failed to load telemetry');
    } finally {
      setLoading(false);
    }
  }, [divisionFilter, isSuperAdmin]);

  useEffect(() => {
    fetchTelemetryData();
  }, [fetchTelemetryData]);

  const showAllTime = scopeMode === 'allTime' && Boolean(kpiData?.allTime);
  const rev = showAllTime ? kpiData!.allTime!.revenue : (kpiData?.kpis?.revenue?.current ?? 0);
  const ordersCount = showAllTime ? kpiData!.allTime!.orders : (kpiData?.kpis?.orders?.current ?? 0);
  const enquiriesCount = showAllTime ? kpiData!.allTime!.enquiries : (kpiData?.kpis?.enquiries?.current ?? 0);
  const pendingCount = kpiData?.allTime?.pendingVerifications ?? kpiData?.kpis?.pendingVerifications?.current ?? pendingPayments.length;
  const pendingAmount = kpiData?.allTime?.pendingAmount ?? 0;

  const monthlySeries = kpiData?.monthlySeries || [];
  const maxRevenue = Math.max(1, ...monthlySeries.map((m) => m.revenue));
  const maxOrders = Math.max(1, ...monthlySeries.map((m) => m.orders + m.enquiries));
  const byDivision = kpiData?.byDivision || {};
  const maxDivOrders = Math.max(1, ...Object.values(byDivision).map((d) => d.orders + d.enquiries));

  return (
    <div className="space-y-8 font-jakarta">
      {/* Top Banner */}
      <div className="bg-[#111318] border border-white/10 p-6 sm:p-8 rounded-3xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 shadow-2xl">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs uppercase font-bold text-[#06D6A0] tracking-wider">
              {isSuperAdmin ? 'Super Admin HQ Operations' : `${division?.toUpperCase()} Division Portal`}
            </span>
            {isSuperAdmin && divisionFilter !== 'all' && (
              <span className="px-2 py-0.5 rounded-full bg-[#C8961E]/20 text-[#C8961E] text-[10px] font-bold uppercase">
                Filter: {divisionFilter}
              </span>
            )}
          </div>
          <h1 className="text-3xl font-cormorant font-bold text-[#F4F1EC] mt-1">
            {isSuperAdmin ? 'Enterprise Operations & Live Telemetry' : `${division?.toUpperCase()} Division Dashboard`}
          </h1>
          <p className="text-xs text-[#8A9AAF] mt-1">
            Live Supabase analytics for orders, enquiries, revenue, and payment proof verification.
            {kpiData?.period?.label && <> · Active month: <strong className="text-[#F4F1EC]">{kpiData.period.label}</strong></>}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl bg-[#080A0F] border border-white/10 p-1 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setScopeMode('allTime')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                scopeMode === 'allTime' ? 'bg-[#C8961E] text-[#080A0F]' : 'text-[#8A9AAF] hover:text-white'
              }`}
            >
              All-Time
            </button>
            <button
              type="button"
              onClick={() => setScopeMode('month')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                scopeMode === 'month' ? 'bg-[#C8961E] text-[#080A0F]' : 'text-[#8A9AAF] hover:text-white'
              }`}
            >
              This Month
            </button>
          </div>
          <button
            type="button"
            onClick={fetchTelemetryData}
            disabled={loading}
            className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[#8A9AAF] hover:text-white transition-colors disabled:opacity-50"
            title="Refresh Telemetry Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <Link href="/admin/payments" className="px-4 py-2.5 bg-[#06D6A0] text-[#080A0F] rounded-xl font-bold text-xs uppercase flex items-center gap-2 shadow-lg">
            Review Proofs ({pendingCount})
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-[#C84B1A]/10 border border-[#C84B1A]/40 text-[#C84B1A] rounded-2xl text-xs font-bold flex items-center justify-between gap-4">
          <span>{error}</span>
          <button type="button" onClick={fetchTelemetryData} className="underline shrink-0">
            Retry
          </button>
        </div>
      )}

      {loading && !kpiData ? (
        <div className="flex items-center justify-center py-12 text-[#8A9AAF] text-sm">
          <Loader2 className="w-6 h-6 animate-spin mr-2 text-[#06D6A0]" /> Loading live Supabase analytics…
        </div>
      ) : (
        <>
          {/* Primary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-[#111318] border border-white/10 p-6 rounded-2xl space-y-2">
              <div className="flex items-center justify-between text-xs text-[#8A9AAF]">
                <span>Pending Proof Verifications</span>
                <AlertTriangle className="w-4 h-4 text-purple-400" />
              </div>
              <div className="text-3xl font-bold text-purple-400 font-mono-code">{pendingCount}</div>
              <div className="text-[10px] text-[#8A9AAF]">
                {pendingAmount > 0 ? `${pendingAmount.toLocaleString()} ETB awaiting review` : 'All receipts reviewed'}
              </div>
            </div>

            <div className="bg-[#111318] border border-white/10 p-6 rounded-2xl space-y-2">
              <div className="flex items-center justify-between text-xs text-[#8A9AAF]">
                <span>{showAllTime ? 'Total Enquiries' : 'Monthly Enquiries'}</span>
                <MessageSquare className="w-4 h-4 text-[#2563EB]" />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-3xl font-bold text-[#2563EB] font-mono-code">{enquiriesCount}</span>
                {!showAllTime && <TrendBadge value={kpiData?.kpis?.enquiries?.trendPercent} />}
              </div>
              <div className="text-[10px] text-[#8A9AAF]">
                {showAllTime
                  ? `${kpiData?.kpis?.enquiries?.current ?? 0} this month`
                  : `vs ${kpiData?.kpis?.enquiries?.previous ?? 0} last month`}
              </div>
            </div>

            <div className="bg-[#111318] border border-white/10 p-6 rounded-2xl space-y-2">
              <div className="flex items-center justify-between text-xs text-[#8A9AAF]">
                <span>{showAllTime ? 'Total Orders' : 'Monthly Orders'}</span>
                <ShoppingBag className="w-4 h-4 text-[#C8961E]" />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-3xl font-bold text-[#C8961E] font-mono-code">{ordersCount}</span>
                {!showAllTime && <TrendBadge value={kpiData?.kpis?.orders?.trendPercent} />}
              </div>
              <div className="text-[10px] text-[#8A9AAF]">
                {showAllTime
                  ? `${kpiData?.kpis?.orders?.current ?? 0} this month`
                  : `vs ${kpiData?.kpis?.orders?.previous ?? 0} last month`}
              </div>
            </div>

            <div className="bg-[#111318] border border-white/10 p-6 rounded-2xl space-y-2">
              <div className="flex items-center justify-between text-xs text-[#8A9AAF]">
                <span>{showAllTime ? 'Verified Revenue' : 'Monthly Revenue'}</span>
                <CheckCircle2 className="w-4 h-4 text-[#06D6A0]" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-2xl font-bold text-[#06D6A0] font-mono-code">{rev.toLocaleString()} ETB</span>
                {!showAllTime && <TrendBadge value={kpiData?.kpis?.revenue?.trendPercent} />}
              </div>
              <div className="text-[10px] text-[#8A9AAF]">
                {showAllTime
                  ? `${kpiData?.allTime?.verifiedPayments ?? 0} verified payments`
                  : `vs ${(kpiData?.kpis?.revenue?.previous ?? 0).toLocaleString()} ETB last month`}
              </div>
            </div>
          </div>

          {/* Secondary Catalog / Platform Strip */}
          {kpiData?.allTime && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#111318] border border-white/10 px-5 py-4 rounded-2xl flex items-center justify-between">
                <div>
                  <div className="text-[10px] uppercase font-bold text-[#8A9AAF]">Registered Customers</div>
                  <div className="text-xl font-bold font-mono-code text-[#F4F1EC]">{kpiData.allTime.customers}</div>
                </div>
                <Users className="w-5 h-5 text-[#C8961E]" />
              </div>
              <div className="bg-[#111318] border border-white/10 px-5 py-4 rounded-2xl flex items-center justify-between">
                <div>
                  <div className="text-[10px] uppercase font-bold text-[#8A9AAF]">B-VIBE Live Products</div>
                  <div className="text-xl font-bold font-mono-code text-[#F4F1EC]">{kpiData.allTime.products}</div>
                </div>
                <Package className="w-5 h-5 text-[#C84B1A]" />
              </div>
              <div className="bg-[#111318] border border-white/10 px-5 py-4 rounded-2xl flex items-center justify-between">
                <div>
                  <div className="text-[10px] uppercase font-bold text-[#8A9AAF]">Media Library Assets</div>
                  <div className="text-xl font-bold font-mono-code text-[#F4F1EC]">{kpiData.allTime.mediaAssets}</div>
                </div>
                <ImageIcon className="w-5 h-5 text-[#06D6A0]" />
              </div>
            </div>
          )}

          {/* Live Charts & Division Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* 6-Month Activity Chart */}
            <div className="lg:col-span-7 bg-[#111318] border border-white/10 rounded-3xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-cormorant font-bold text-[#F4F1EC] flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-[#C8961E]" /> 6-Month Activity &amp; Revenue Trend
                  </h2>
                  <p className="text-[11px] text-[#8A9AAF]">Live orders, enquiries, and verified ETB revenue from Supabase.</p>
                </div>
              </div>

              <div className="grid grid-cols-6 gap-3 items-end h-44 pt-4">
                {monthlySeries.map((point) => {
                  const revPct = Math.max(point.revenue > 0 ? 12 : 4, Math.round((point.revenue / maxRevenue) * 100));
                  const volTotal = point.orders + point.enquiries;
                  const volPct = Math.max(volTotal > 0 ? 14 : 4, Math.round((volTotal / maxOrders) * 100));
                  return (
                    <div key={`${point.label}-${point.year}`} className="flex flex-col items-center gap-2 h-full justify-end">
                      <div className="text-[9px] font-mono-code text-[#8A9AAF] text-center truncate w-full" title={`${point.revenue.toLocaleString()} ETB · ${point.orders} orders · ${point.enquiries} enquiries`}>
                        {volTotal > 0 ? `${volTotal}` : '0'}
                      </div>
                      <div className="w-full flex items-end justify-center gap-1 h-28">
                        <div
                          className="w-1/2 max-w-[18px] rounded-t-md bg-[#06D6A0]/80 transition-all"
                          style={{ height: `${revPct}%` }}
                          title={`Verified Revenue: ${point.revenue.toLocaleString()} ETB`}
                        />
                        <div
                          className="w-1/2 max-w-[18px] rounded-t-md bg-[#C8961E]/85 transition-all"
                          style={{ height: `${volPct}%` }}
                          title={`Orders: ${point.orders} | Enquiries: ${point.enquiries}`}
                        />
                      </div>
                      <div className="text-[10px] font-bold text-[#8A9AAF]">{point.label}</div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-5 text-[10px] text-[#8A9AAF] pt-2 border-t border-white/10">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[#06D6A0]" /> Verified Revenue (ETB)</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[#C8961E]" /> Orders + Enquiries</span>
              </div>
            </div>

            {/* Division Breakdown */}
            <div className="lg:col-span-5 bg-[#111318] border border-white/10 rounded-3xl p-6 space-y-5">
              <div>
                <h2 className="text-lg font-cormorant font-bold text-[#F4F1EC]">Division Performance</h2>
                <p className="text-[11px] text-[#8A9AAF]">Live totals across orders, enquiries, and verified revenue.</p>
              </div>
              <div className="space-y-4">
                {Object.entries(byDivision).map(([key, metrics]) => {
                  const meta = DIVISION_LABELS[key] || { label: key.toUpperCase(), color: 'text-[#F4F1EC]', bar: 'bg-[#C8961E]' };
                  const volume = metrics.orders + metrics.enquiries;
                  const pct = Math.max(volume > 0 ? 8 : 0, Math.round((volume / maxDivOrders) * 100));
                  return (
                    <div key={key} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className={`font-bold ${meta.color}`}>{meta.label}</span>
                        <span className="font-mono-code text-[11px] text-[#F4F1EC]">
                          {metrics.revenue.toLocaleString()} ETB
                        </span>
                      </div>
                      <div className="h-2 bg-[#080A0F] rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${meta.bar} transition-all`} style={{ width: `${pct}%` }} />
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-[#8A9AAF]">
                        <span>{metrics.orders} orders · {metrics.enquiries} enquiries</span>
                        {metrics.pendingPayments > 0 && (
                          <span className="text-purple-400 font-bold">{metrics.pendingPayments} pending</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Orders & Enquiries Status Pills */}
          {(kpiData?.ordersByStatus || kpiData?.enquiriesByStatus) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-[#111318] border border-white/10 rounded-3xl p-6 space-y-3">
                <h3 className="text-base font-cormorant font-bold text-[#F4F1EC]">Orders by Status</h3>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(kpiData.ordersByStatus || {}).map(([status, count]) => (
                    <span key={status} className="px-3 py-1.5 rounded-xl bg-[#080A0F] border border-white/10 text-[11px] text-[#F4F1EC]">
                      <span className="uppercase font-bold text-[#C8961E]">{status.replace(/_/g, ' ')}</span>: <strong className="font-mono-code">{count}</strong>
                    </span>
                  ))}
                  {Object.keys(kpiData.ordersByStatus || {}).length === 0 && (
                    <span className="text-xs text-[#8A9AAF]">No orders recorded yet.</span>
                  )}
                </div>
              </div>
              <div className="bg-[#111318] border border-white/10 rounded-3xl p-6 space-y-3">
                <h3 className="text-base font-cormorant font-bold text-[#F4F1EC]">Enquiries by Status</h3>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(kpiData.enquiriesByStatus || {}).map(([status, count]) => (
                    <span key={status} className="px-3 py-1.5 rounded-xl bg-[#080A0F] border border-white/10 text-[11px] text-[#F4F1EC]">
                      <span className="uppercase font-bold text-[#2563EB]">{status.replace(/_/g, ' ')}</span>: <strong className="font-mono-code">{count}</strong>
                    </span>
                  ))}
                  {Object.keys(kpiData.enquiriesByStatus || {}).length === 0 && (
                    <span className="text-xs text-[#8A9AAF]">No enquiries recorded yet.</span>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Immediate Attention Queue */}
      <div className="bg-[#111318] border border-white/10 rounded-3xl p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-cormorant font-bold text-[#F4F1EC]">
              Uploaded Receipts Requiring Verification ({pendingPayments.length})
            </h2>
            <p className="text-xs text-[#8A9AAF]">Review incoming bank transfer screenshots &amp; mobile money receipts.</p>
          </div>
          <Link href="/admin/payments" className="text-xs text-[#06D6A0] font-bold hover:underline flex items-center gap-1">
            View All ({pendingPayments.length}) <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {pendingPayments.length === 0 ? (
          <div className="text-center py-8 text-xs text-[#8A9AAF]">
            No payment proofs pending review. All customer receipts up to date!
          </div>
        ) : (
          <div className="space-y-3">
            {pendingPayments.map((payment) => (
              <div key={payment.id} className="p-4 bg-[#080A0F] border border-purple-500/30 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  {payment.proof_file_url ? (
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-black border border-white/10 shrink-0">
                      <img src={payment.proof_file_url} alt="Receipt thumbnail" loading="lazy" decoding="async" className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <CreditCard className="w-8 h-8 text-[#C8961E]" />
                  )}

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-code text-xs font-bold text-purple-400">
                        #{payment.order_id || payment.enquiry_id || payment.id}
                      </span>
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-white/5 text-[#8A9AAF]">{payment.division}</span>
                      <span className="text-xs text-[#F4F1EC] font-bold">{payment.customer_email}</span>
                    </div>
                    <div className="text-xs text-[#8A9AAF] mt-0.5">
                      Amount: <strong className="text-[#C84B1A] font-mono-code">{Number(payment.amount_etb).toLocaleString()} ETB</strong>
                      {payment.transaction_reference && <> · Tx Ref: <strong className="text-[#06D6A0]">{payment.transaction_reference}</strong></>}
                    </div>
                  </div>
                </div>

                <Link
                  href="/admin/payments"
                  className="px-4 py-2 bg-purple-600 text-white font-bold rounded-xl text-xs uppercase hover:bg-purple-500 transition-colors shrink-0"
                >
                  Inspect &amp; Verify Receipt →
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
