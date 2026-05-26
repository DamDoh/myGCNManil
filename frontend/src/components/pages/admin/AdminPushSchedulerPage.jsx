import React, { useEffect, useState } from 'react';
import { Button } from '../../ui/button';
import { Card } from '../../ui/card';
import { Input } from '../../ui/input';
import { Textarea } from '../../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { toast } from 'sonner';
import api from '../../../lib/api';
import {
  PaperPlaneTilt,
  Clock,
  Broadcast,
  ListBullets,
  ArrowClockwise,
  Prohibit
} from '@phosphor-icons/react';

const AdminPushSchedulerPage = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: '',
    body: '',
    send_at: '',
    audienceType: 'all',
    audienceValue: '',
  });

  const fetchList = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/push/schedule');
      setItems(data.items || []);
    } catch (e) {
      toast.error('Failed to load scheduled pushes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchList();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.body.trim() || !form.send_at) {
      toast.error('Title, body, and send_at are required');
      return;
    }
    try {
      await api.post('/push/schedule', {
        title: form.title.trim(),
        body: form.body.trim(),
        send_at: new Date(form.send_at).toISOString(),
        audience: {
          type: form.audienceType,
          value: form.audienceType === 'all' ? null : form.audienceValue || null,
        },
      });
      toast.success('Push broadcast successfully scheduled');
      setForm({ title: '', body: '', send_at: '', audienceType: 'all', audienceValue: '' });
      fetchList();
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Failed to schedule');
    }
  };

  const cancel = async (id) => {
    if (!window.confirm('Cancel this scheduled push?')) return;
    try {
      await api.delete(`/push/schedule/${id}`);
      toast.success('Cancelled');
      fetchList();
    } catch {
      toast.error('Cancel failed');
    }
  };

  return (
    <div className="min-h-screen bg-[var(--gcn-bg-base)]" data-testid="admin-push-scheduler-page">
      <div className="max-w-4xl mx-auto py-10 space-y-8">
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-border/40 pb-6">
          <div className="p-3 rounded-xl bg-primary/10 border border-primary/20">
            <Broadcast size={28} className="text-primary" weight="duotone" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground" style={{ fontFamily: "'Playfair Display', serif" }}>Push Broadcast Scheduler</h1>
            <p className="text-muted-foreground mt-1 text-sm">Schedule and manage notification broadcasts targeting platform subsets or global users</p>
          </div>
        </div>

        {/* Compose Form */}
        <Card className="p-6 border-border/60 bg-card rounded-lg">
          <form className="space-y-4" onSubmit={submit}>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Notification Title</label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Consensus Round #2 Complete"
                maxLength={120}
                data-testid="push-schedule-title"
                className="h-10 border-border/70 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Alert Body Content</label>
              <Textarea
                value={form.body}
                onChange={(e) => setForm({ ...form, body: e.target.value })}
                placeholder="Write the summary to be displayed on participants' devices..."
                rows={3}
                maxLength={500}
                data-testid="push-schedule-body"
                className="border-border/70 text-sm"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Delivery Timestamp (local time)</label>
                <Input
                  type="datetime-local"
                  value={form.send_at}
                  onChange={(e) => setForm({ ...form, send_at: e.target.value })}
                  data-testid="push-schedule-send-at"
                  className="h-10 border-border/70 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Audience Scope</label>
                <Select value={form.audienceType} onValueChange={(v) => setForm({ ...form, audienceType: v, audienceValue: '' })}>
                  <SelectTrigger data-testid="push-schedule-audience-type" className="h-10 border-border/70 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All users</SelectItem>
                    <SelectItem value="role">By role</SelectItem>
                    <SelectItem value="sector">By sector</SelectItem>
                    <SelectItem value="user">Single user (id)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {form.audienceType !== 'all' && (
              <div>
                <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                  {form.audienceType === 'role' ? 'Role Name'
                    : form.audienceType === 'sector' ? 'Sector Slug'
                    : 'User ID'}
                </label>
                <Input
                  value={form.audienceValue}
                  onChange={(e) => setForm({ ...form, audienceValue: e.target.value })}
                  data-testid="push-schedule-audience-value"
                  placeholder={form.audienceType === 'role' ? 'e.g. moderator' : form.audienceType === 'sector' ? 'e.g. business' : 'e.g. user_id'}
                  className="h-10 border-border/70 text-sm"
                />
              </div>
            )}
            <div className="pt-2">
              <Button type="submit" data-testid="push-schedule-submit" className="bg-primary text-primary-foreground hover:bg-primary/90 h-10 text-xs px-5">
                <PaperPlaneTilt size={16} className="mr-1.5 inline" /> Schedule Broadcast
              </Button>
            </div>
          </form>
        </Card>

        {/* List of Broadcasts */}
        <Card className="p-6 border-border/60 bg-card rounded-lg">
          <div className="flex items-center justify-between border-b border-border/40 pb-4 mb-4">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2" style={{ fontFamily: "'Playfair Display', serif" }}>
              <ListBullets size={20} /> Scheduled & Past Broadcasts
            </h2>
            <Button variant="outline" size="sm" className="border-border/80 h-8 text-[11px] hover:bg-muted" onClick={fetchList} disabled={loading}>
              <ArrowClockwise size={12} className="mr-1.5 inline animate-none" /> Refresh List
            </Button>
          </div>

          <div className="space-y-3">
            {items.length === 0 && (
              <p className="text-xs text-muted-foreground py-6 text-center">No scheduled push notifications found.</p>
            )}
            {items.map((p) => (
              <div
                key={p.id}
                className="flex items-start justify-between gap-4 p-4 border border-border/60 hover:border-primary/20 rounded-lg bg-muted/10 transition-colors"
                data-testid={`push-schedule-row-${p.id}`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm text-foreground truncate">{p.title}</span>
                    <Badge className={`text-[9px] uppercase font-mono px-2 py-0.5 border ${
                      p.status === 'sent' ? 'bg-green-500/10 text-green-500 border-green-500/20'
                      : p.status === 'cancelled' ? 'bg-slate-500/10 text-slate-500 border-slate-500/20'
                      : p.status === 'failed' ? 'bg-red-500/10 text-red-500 border-red-500/20'
                      : p.status === 'sending' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                      : 'bg-blue-500/10 text-blue-500 border-blue-500/20'
                    }`}>
                      {p.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">{p.body}</p>
                  <div className="flex items-center gap-3 text-[10px] text-muted-foreground pt-1">
                    <span className="flex items-center gap-1"><Clock size={12} /> Send: {new Date(p.send_at).toLocaleString()}</span>
                    <span>•</span>
                    <span className="capitalize">Target: {p.audience?.type} {p.audience?.value ? `(${p.audience.value})` : ''}</span>
                  </div>
                  {p.status === 'sent' && (
                    <p className="text-[10px] text-emerald-600 font-medium">
                      Delivered to {p.delivered_count} devices • Failed: {p.failed_count}
                    </p>
                  )}
                </div>
                {p.status === 'scheduled' && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-red-200/50 hover:bg-red-50 hover:text-red-600 h-8 text-[11px]"
                    onClick={() => cancel(p.id)}
                    data-testid={`push-schedule-cancel-${p.id}`}
                  >
                    <Prohibit size={12} className="mr-1 inline" /> Cancel
                  </Button>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AdminPushSchedulerPage;
