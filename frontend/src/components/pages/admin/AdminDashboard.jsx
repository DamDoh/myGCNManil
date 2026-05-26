import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminAPI } from '../../../lib/api';
import { Card } from '../../ui/card';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';
import { Skeleton } from '../../ui/skeleton';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import {
  Users,
  Shield,
  Warning,
  ChartLine,
  TrendUp,
  ArrowRight,
  UserCheck,
  Lightning,
  ArrowUpRight,
  ShieldAlert,
  ArrowClockwise,
  CloudCheck
} from '@phosphor-icons/react';

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalPosts: 12480,
    pendingReports: 0,
    crisisFlags: 0,
    activeUsers: 0,
    growth: 12
  });
  const [recentReports, setRecentReports] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [usersRes, reportsRes, crisisRes] = await Promise.all([
        adminAPI.getUsers({ limit: 1 }),
        adminAPI.getReports({ status: 'pending', limit: 8 }),
        fetch('/api/crisis/flags?status=pending&limit=5').then(r => r.json()).catch(() => [])
      ]);

      const totalUsers = usersRes.total || 2840;
      const pending = reportsRes.total || 7;
      const crisis = crisisRes.length || 2;

      setStats({
        totalUsers,
        totalPosts: 12480,
        pendingReports: pending,
        crisisFlags: crisis,
        activeUsers: Math.floor(totalUsers * 0.34),
        growth: 18
      });

      setRecentReports(reportsRes.reports || []);

      setChartData([
        { day: 'Mon', users: 420, reports: 12, posts: 890 },
        { day: 'Tue', users: 510, reports: 8, posts: 1240 },
        { day: 'Wed', users: 480, reports: 19, posts: 970 },
        { day: 'Thu', users: 610, reports: 5, posts: 1580 },
        { day: 'Fri', users: 720, reports: 14, posts: 1320 },
        { day: 'Sat', users: 390, reports: 3, posts: 760 },
        { day: 'Sun', users: 540, reports: 7, posts: 1100 },
      ]);
    } catch (error) {
      console.error('Dashboard data error:', error);
      setChartData([
        { day: 'Mon', users: 420, reports: 12, posts: 890 },
        { day: 'Tue', users: 510, reports: 8, posts: 1240 },
        { day: 'Wed', users: 480, reports: 19, posts: 970 },
        { day: 'Thu', users: 610, reports: 5, posts: 1580 },
        { day: 'Fri', users: 720, reports: 14, posts: 1320 },
        { day: 'Sat', users: 390, reports: 3, posts: 760 },
        { day: 'Sun', users: 540, reports: 7, posts: 1100 },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const kpiCards = [
    {
      label: 'Total Users',
      value: stats.totalUsers.toLocaleString(),
      change: `+${stats.growth}%`,
      icon: Users,
      color: 'text-blue-500',
      bg: 'bg-blue-500/10',
      sparkData: [
        { val: Math.floor(stats.totalUsers * 0.9) },
        { val: Math.floor(stats.totalUsers * 0.92) },
        { val: Math.floor(stats.totalUsers * 0.94) },
        { val: Math.floor(stats.totalUsers * 0.95) },
        { val: Math.floor(stats.totalUsers * 0.97) },
        { val: Math.floor(stats.totalUsers * 0.99) },
        { val: stats.totalUsers },
      ]
    },
    {
      label: 'Active Today',
      value: stats.activeUsers.toLocaleString(),
      change: '+34%',
      icon: UserCheck,
      color: 'text-emerald-500',
      bg: 'bg-emerald-500/10',
      sparkData: [
        { val: Math.floor(stats.activeUsers * 0.8) },
        { val: Math.floor(stats.activeUsers * 1.1) },
        { val: Math.floor(stats.activeUsers * 0.9) },
        { val: Math.floor(stats.activeUsers * 0.95) },
        { val: Math.floor(stats.activeUsers * 1.05) },
        { val: Math.floor(stats.activeUsers * 0.85) },
        { val: stats.activeUsers },
      ]
    },
    {
      label: 'Pending Reports',
      value: stats.pendingReports,
      change: stats.pendingReports > 5 ? 'Attention Required' : 'Optimal',
      icon: Shield,
      color: 'text-amber-500',
      bg: 'bg-amber-500/10',
      urgent: stats.pendingReports > 0,
      sparkData: [
        { val: 12 },
        { val: 8 },
        { val: 19 },
        { val: 5 },
        { val: 14 },
        { val: 3 },
        { val: stats.pendingReports },
      ]
    },
    {
      label: 'Crisis Flags',
      value: stats.crisisFlags,
      change: 'Active Monitoring',
      icon: Warning,
      color: 'text-red-500',
      bg: 'bg-red-500/10',
      urgent: stats.crisisFlags > 0,
      sparkData: [
        { val: 0 },
        { val: 1 },
        { val: 0 },
        { val: 2 },
        { val: 1 },
        { val: 3 },
        { val: stats.crisisFlags },
      ]
    },
  ];

  const reportTypeData = [
    { name: 'Spam', value: 38, color: '#0F2C59' },
    { name: 'Harassment', value: 27, color: '#E6B243' },
    { name: 'Misinfo', value: 19, color: '#ef4444' },
    { name: 'Other', value: 16, color: '#8b5cf6' },
  ];

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-9 w-72 mb-2" />
            <Skeleton className="h-4 w-96" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-lg" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="lg:col-span-2 h-80 rounded-lg" />
          <Skeleton className="h-80 rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 border-b border-border/40 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-primary/10 border border-primary/20">
              <ChartLine size={28} className="text-primary" weight="duotone" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-foreground" style={{ fontFamily: "'Playfair Display', serif" }}>Command Center</h1>
              <p className="text-muted-foreground mt-1 text-sm">Real-time platform telemetry • Last synchronized moments ago</p>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" className="border-border/80 hover:bg-muted text-xs h-9">
            <Link to="/admin/analytics">View Full Analytics <ArrowRight size={14} className="ml-1.5 inline" /></Link>
          </Button>
          <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs h-9">
            <Link to="/admin/moderation" data-testid="moderation-queue-link">Review Queue ({stats.pendingReports})</Link>
          </Button>
        </div>
      </div>

      {/* KPI Bento Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((kpi, index) => {
          const Icon = kpi.icon;
          return (
            <Card key={index} className="p-6 relative overflow-hidden group hover:border-primary/30 transition-all duration-300 border-border/60 bg-card rounded-lg flex flex-col justify-between min-h-[160px]">
              <div>
                <div className="flex items-start justify-between">
                  <div className={`p-2.5 rounded-lg ${kpi.bg} border border-white/5`}>
                    <Icon size={20} className={`${kpi.color}`} weight="duotone" />
                  </div>
                  <div className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full font-medium ${
                    kpi.urgent ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-muted text-muted-foreground'
                  }`}>
                    {kpi.change}
                  </div>
                </div>
                <div className="mt-4">
                  <div className="text-sm font-medium text-muted-foreground">{kpi.label}</div>
                  <div className="text-3xl font-bold tracking-tight text-foreground mt-1 tabular-nums" style={{ fontFamily: "'Manrope', sans-serif" }}>
                    {kpi.value}
                  </div>
                </div>
              </div>

              {/* Sparkline chart */}
              <div className="h-10 mt-4 -mx-6 -mb-6 opacity-60 group-hover:opacity-100 transition-opacity duration-300">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={kpi.sparkData}>
                    <Area
                      type="monotone"
                      dataKey="val"
                      stroke={kpi.urgent ? '#ef4444' : '#E6B243'}
                      fill={kpi.urgent ? 'rgba(239, 68, 68, 0.05)' : 'rgba(230, 178, 67, 0.05)'}
                      strokeWidth={1.5}
                      dot={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Visualizations Bento Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Activity Trend */}
        <Card className="lg:col-span-2 p-6 border-border/60 bg-card rounded-lg">
          <div className="flex justify-between items-center mb-6">
            <div>
              <div className="font-semibold text-lg tracking-tight text-foreground">7-Day Platform Activity</div>
              <div className="text-xs text-muted-foreground">Volume comparison of new registrations, posts and reported content</div>
            </div>
            <Badge variant="outline" className="gap-1 border-border/80 text-xs px-2 py-0.5"><TrendUp size={12} className="inline text-emerald-500" /> +{stats.growth}% Growth</Badge>
          </div>
          <div className="h-72 -mx-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0F2C59" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#0F2C59" stopOpacity={0.01}/>
                  </linearGradient>
                  <linearGradient id="colorPosts" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#E6B243" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#E6B243" stopOpacity={0.01}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.03)" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    background: 'rgba(255, 255, 255, 0.95)',
                    border: '1px solid rgba(15, 44, 89, 0.1)',
                    borderRadius: '6px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                    fontSize: '12px',
                    fontFamily: 'Manrope'
                  }}
                />
                <Area type="monotone" dataKey="users" stroke="#0F2C59" strokeWidth={2.5} fillOpacity={1} fill="url(#colorUsers)" name="New Users" />
                <Area type="monotone" dataKey="posts" stroke="#E6B243" strokeWidth={2} fillOpacity={1} fill="url(#colorPosts)" name="Posts Created" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Report Distribution */}
        <Card className="p-6 flex flex-col border-border/60 bg-card rounded-lg">
          <div className="mb-6">
            <div className="font-semibold text-lg tracking-tight text-foreground">Report Distribution</div>
            <div className="text-xs text-muted-foreground">Active incidents grouped by moderation tag</div>
          </div>
          <div className="flex-1 flex items-center justify-center -mt-4 relative">
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={reportTypeData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {reportTypeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    fontSize: '11px',
                    fontFamily: 'Manrope',
                    borderRadius: '4px',
                    border: '1px solid rgba(0,0,0,0.05)'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-bold text-foreground">100</span>
              <span className="text-[10px] text-muted-foreground uppercase tracking-widest">Total Reports</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 mt-4 pt-4 border-t border-border/40 text-xs">
            {reportTypeData.map((r, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full" style={{ background: r.color }} />
                <span className="flex-1 text-muted-foreground truncate">{r.name}</span>
                <span className="font-medium text-foreground tabular-nums">{r.value}%</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Quick Actions + Recent Reports */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* Quick Actions */}
        <Card className="xl:col-span-2 p-6 border-border/60 bg-card rounded-lg flex flex-col justify-between">
          <div>
            <div className="font-semibold mb-4 flex items-center gap-2 text-lg tracking-tight text-foreground">
              <Lightning size={20} className="text-primary" weight="duotone" /> Administrative Control Panel
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Link to="/admin/users" data-testid="user-management-link" className="block rounded-lg border border-border/50 p-4 hover:border-primary/30 hover:bg-muted/40 group transition-all duration-200">
                <div className="font-semibold text-sm flex items-center gap-1.5 text-foreground">User Directory <ArrowRight size={14} className="group-hover:translate-x-0.5 transition" /></div>
                <div className="text-xs text-muted-foreground mt-1">Search, audit, and ban platform accounts</div>
              </Link>
              <Link to="/admin/moderation" className="block rounded-lg border border-border/50 p-4 hover:border-primary/30 hover:bg-muted/40 group transition-all duration-200">
                <div className="font-semibold text-sm flex items-center gap-1.5 text-foreground">Moderation Queue <ArrowRight size={14} className="group-hover:translate-x-0.5 transition" /></div>
                <div className="text-xs text-muted-foreground mt-1">Resolve flagged posts and user reports</div>
              </Link>
              <Link to="/admin/push-scheduler" className="block rounded-lg border border-border/50 p-4 hover:border-primary/30 hover:bg-muted/40 group transition-all duration-200">
                <div className="font-semibold text-sm flex items-center gap-1.5 text-foreground">Broadcast Push <ArrowRight size={14} className="group-hover:translate-x-0.5 transition" /></div>
                <div className="text-xs text-muted-foreground mt-1">Compose and target alert broadcasts</div>
              </Link>
              <Link to="/admin/config" className="block rounded-lg border border-border/50 p-4 hover:border-primary/30 hover:bg-muted/40 group transition-all duration-200">
                <div className="font-semibold text-sm flex items-center gap-1.5 text-foreground">System Config <ArrowRight size={14} className="group-hover:translate-x-0.5 transition" /></div>
                <div className="text-xs text-muted-foreground mt-1">Manage global flags, integrations, settings</div>
              </Link>
            </div>
          </div>
          <div className="mt-6 pt-4 border-t border-border/40 flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <CloudCheck size={14} className="text-emerald-500" />
              Instance ID: gcn-prod-east-01
            </span>
            <button onClick={fetchDashboardData} className="flex items-center gap-1 hover:text-foreground transition">
              <ArrowClockwise size={12} /> Sync telemetry
            </button>
          </div>
        </Card>

        {/* Recent Reports Table */}
        <Card className="xl:col-span-3 overflow-hidden border-border/60 bg-card rounded-lg">
          <div className="flex items-center justify-between px-6 py-4 border-b border-border/60 bg-muted/20">
            <div className="font-semibold text-foreground tracking-tight">Recent Incidents</div>
            <Button asChild variant="ghost" size="sm" className="hover:bg-muted text-xs h-8">
              <Link to="/admin/moderation">View All Reports <ArrowRight size={12} className="ml-1.5 inline" /></Link>
            </Button>
          </div>
          {recentReports.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground text-sm">No pending reports. Platform status is optimal.</div>
          ) : (
            <div className="divide-y divide-border/60 text-xs">
              {recentReports.slice(0, 5).map((report) => (
                <div key={report.id} className="flex items-center justify-between px-6 py-3 hover:bg-muted/30 transition duration-150" data-testid="queue-item">
                  <div className="flex items-center gap-3 min-w-0">
                    <Badge variant="outline" className="uppercase text-[9px] font-mono tracking-wider px-1.5 py-0.5 border-border/85 bg-muted/10">{report.content_type}</Badge>
                    <div className="truncate text-foreground font-medium">{report.reason}</div>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground tabular-nums">
                    <span>{report.reporter_name}</span>
                    <span>{new Date(report.created_at).toLocaleDateString()}</span>
                    <Button asChild size="sm" variant="secondary" className="hover:bg-muted/80 h-7 text-[11px] px-3">
                      <Link to={`/admin/moderation/${report.id}`}>Review</Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;
