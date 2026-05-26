import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { crisisAPI } from '../../lib/api';
import CrisisResourceModal from './CrisisResourceModal';
import CrisisPlaybookPanel from './CrisisPlaybookPanel';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Skeleton } from '../ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '../ui/dialog';
import { Textarea } from '../ui/textarea';
import {
  ShieldWarning,
  ArrowClockwise,
  Warning,
  CheckCircle,
  XCircle,
  User,
  Clock,
  Eye,
  Megaphone
} from '@phosphor-icons/react';

const ModeratorCrisisDashboard = () => {
  const { user } = useAuth();
  const [flags, setFlags] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ status: 'all', severity: 'all', reason: 'all' });
  const [selectedFlag, setSelectedFlag] = useState(null);
  const [showResources, setShowResources] = useState(false);
  const [showPlaybook, setShowPlaybook] = useState(false);

  // Custom Action Dialog State
  const [actionDialog, setActionDialog] = useState({ open: false, type: null, flagId: null });
  const [dialogText, setDialogText] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // Normalize 'all' values to empty strings for API compatibility
      const apiFilter = {
        status: filter.status === 'all' ? '' : filter.status,
        severity: filter.severity === 'all' ? '' : filter.severity,
        reason: filter.reason === 'all' ? '' : filter.reason,
      };

      const [flagsRes, statsRes] = await Promise.all([
        crisisAPI.getFlags(apiFilter),
        crisisAPI.getDashboardStats()
      ]);
      setFlags(flagsRes.data || []);
      setStats(statsRes);
    } catch (err) {
      console.error('Failed to fetch crisis data:', err);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleUpdateFlag = async (flagId, updateData) => {
    try {
      await crisisAPI.updateFlag(flagId, updateData);
      fetchData();
      setSelectedFlag(null);
    } catch (err) {
      console.error('Failed to update flag:', err);
    }
  };

  const handleEscalate = async (flagId, reason) => {
    try {
      await crisisAPI.escalateFlag(flagId, reason);
      fetchData();
      setSelectedFlag(null);
    } catch (err) {
      console.error('Failed to escalate flag:', err);
    }
  };

  const openActionDialog = (type, flagId) => {
    setDialogText('');
    setActionDialog({ open: true, type, flagId });
  };

  const handleActionSubmit = async () => {
    if (!actionDialog.flagId) return;
    setSubmittingAction(true);
    try {
      if (actionDialog.type === 'escalate') {
        await handleEscalate(actionDialog.flagId, dialogText);
      } else if (actionDialog.type === 'resolve') {
        await handleUpdateFlag(actionDialog.flagId, {
          status: 'resolved',
          notes: dialogText
        });
      } else if (actionDialog.type === 'dismiss') {
        await handleUpdateFlag(actionDialog.flagId, { status: 'dismissed' });
      }
      setActionDialog({ open: false, type: null, flagId: null });
    } catch (err) {
      console.error('Failed to run action:', err);
    } finally {
      setSubmittingAction(false);
    }
  };

  const getSeverityBadge = (severity) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-500/10 text-red-500 border-red-500/20';
      case 'high':
        return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
      case 'medium':
        return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      default:
        return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'reviewing':
        return 'bg-purple-500/10 text-purple-500 border-purple-500/20';
      case 'resolved':
        return 'bg-green-500/10 text-green-500 border-green-500/20';
      default:
        return 'bg-slate-500/10 text-slate-500 border-slate-500/20';
    }
  };

  return (
    <div className="space-y-8" data-testid="crisis-dashboard-page">
      {/* Header & Metrics */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 border-b border-border/40 pb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20">
            <ShieldWarning size={28} className="text-red-500 animate-pulse" weight="duotone" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground" style={{ fontFamily: "'Playfair Display', serif" }}>Crisis Incident Center</h1>
            <p className="text-muted-foreground mt-1 text-sm">Real-time alert dispatching, playbooks, and threat mitigation logs</p>
          </div>
        </div>

        {stats && (
          <div className="grid grid-cols-3 gap-3">
            <Card className="px-4 py-2.5 border-border/60 bg-card rounded-lg text-center min-w-[100px]">
              <div className="text-xl font-bold text-blue-500 tabular-nums">{stats.pending_flags}</div>
              <div className="text-[9px] text-muted-foreground font-semibold uppercase tracking-wider mt-0.5">Pending</div>
            </Card>
            <Card className="px-4 py-2.5 border-border/60 bg-card rounded-lg text-center min-w-[100px]">
              <div className="text-xl font-bold text-red-500 tabular-nums">{stats.high_severity_count}</div>
              <div className="text-[9px] text-muted-foreground font-semibold uppercase tracking-wider mt-0.5">Critical</div>
            </Card>
            <Card className="px-4 py-2.5 border-border/60 bg-card rounded-lg text-center min-w-[100px]">
              <div className="text-xl font-bold text-green-500 tabular-nums">{stats.resolved_today}</div>
              <div className="text-[9px] text-muted-foreground font-semibold uppercase tracking-wider mt-0.5">Resolved</div>
            </Card>
          </div>
        )}
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-card border border-border/60 p-4 rounded-lg">
        <div className="flex flex-wrap gap-3 flex-1">
          <div className="w-[160px]">
            <Select value={filter.status} onValueChange={(v) => setFilter({ ...filter, status: v })}>
              <SelectTrigger className="border-border/70 h-9 text-xs bg-background text-foreground">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent className="border-border bg-popover text-popover-foreground">
                <SelectItem value="all" className="text-xs">All Statuses</SelectItem>
                <SelectItem value="pending" className="text-xs">Pending</SelectItem>
                <SelectItem value="reviewing" className="text-xs">Reviewing</SelectItem>
                <SelectItem value="resolved" className="text-xs">Resolved</SelectItem>
                <SelectItem value="dismissed" className="text-xs">Dismissed</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="w-[160px]">
            <Select value={filter.severity} onValueChange={(v) => setFilter({ ...filter, severity: v })}>
              <SelectTrigger className="border-border/70 h-9 text-xs bg-background text-foreground">
                <SelectValue placeholder="All Severities" />
              </SelectTrigger>
              <SelectContent className="border-border bg-popover text-popover-foreground">
                <SelectItem value="all" className="text-xs">All Severities</SelectItem>
                <SelectItem value="low" className="text-xs">Low</SelectItem>
                <SelectItem value="medium" className="text-xs">Medium</SelectItem>
                <SelectItem value="high" className="text-xs">High</SelectItem>
                <SelectItem value="critical" className="text-xs">Critical</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="w-[160px]">
            <Select value={filter.reason} onValueChange={(v) => setFilter({ ...filter, reason: v })}>
              <SelectTrigger className="border-border/70 h-9 text-xs bg-background text-foreground">
                <SelectValue placeholder="All Reasons" />
              </SelectTrigger>
              <SelectContent className="border-border bg-popover text-popover-foreground">
                <SelectItem value="all" className="text-xs">All Reasons</SelectItem>
                <SelectItem value="self_harm" className="text-xs">Self Harm</SelectItem>
                <SelectItem value="suicide" className="text-xs">Suicide</SelectItem>
                <SelectItem value="abuse" className="text-xs">Abuse</SelectItem>
                <SelectItem value="trafficking" className="text-xs">Human Trafficking</SelectItem>
                <SelectItem value="other" className="text-xs">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="border-border/80 h-9 text-xs hover:bg-muted" onClick={fetchData}>
            <ArrowClockwise size={13} className="mr-1.5 inline" /> Refresh
          </Button>
          <Button size="sm" className="bg-red-600 text-white hover:bg-red-700 h-9 text-xs" onClick={() => setShowResources(true)}>
            <Megaphone size={13} className="mr-1.5 inline" /> Action Resources
          </Button>
        </div>
      </div>

      {/* Incidents Table */}
      <Card className="overflow-hidden border-border/60 bg-card rounded-lg">
        {loading ? (
          <div className="p-8 space-y-4">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
          </div>
        ) : flags.length === 0 ? (
          <div className="p-16 text-center text-muted-foreground text-sm">No matching crisis incidents logged. Security status optimal.</div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/30 border-b border-border/60">
                <TableRow>
                  <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground py-4">Severity</TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground py-4">Reason</TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground py-4">Content Type</TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground py-4">Flagged By</TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground py-4">Created At</TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground py-4">Status</TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground py-4 text-right pr-6">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-border/60">
                {flags.map((flag) => (
                  <TableRow key={flag.id} className="hover:bg-muted/20 transition-colors">
                    <TableCell className="py-3.5">
                      <Badge className={`uppercase text-[9px] font-mono tracking-wider px-2 py-0.5 border ${getSeverityBadge(flag.severity)}`}>
                        {flag.severity}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-3.5 font-medium text-foreground capitalize">{flag.reason.replace('_', ' ')}</TableCell>
                    <TableCell className="py-3.5">
                      <Badge variant="outline" className="uppercase text-[9px] font-mono tracking-wider px-1.5 py-0.5 border-border/80">
                        {flag.content_type}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-3.5 text-muted-foreground">{flag.flagged_by}</TableCell>
                    <TableCell className="py-3.5 tabular-nums text-muted-foreground">{new Date(flag.created_at).toLocaleString()}</TableCell>
                    <TableCell className="py-3.5">
                      <Badge className={`capitalize text-[9px] font-mono px-1.5 py-0.5 border ${getStatusBadge(flag.status)}`}>
                        {flag.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-3.5 text-right pr-6">
                      <Button size="sm" variant="secondary" className="hover:bg-muted/85 h-8 text-xs px-3" onClick={() => setSelectedFlag(flag)}>
                        <Eye size={12} className="mr-1 inline" /> Review
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      {/* Flag Details Dialog Overlay */}
      {selectedFlag && (
        <Dialog open={!!selectedFlag} onOpenChange={() => setSelectedFlag(null)}>
          <DialogContent className="max-w-xl border-border bg-card text-foreground rounded-lg p-6">
            <DialogHeader className="border-b border-border/40 pb-4 mb-4">
              <DialogTitle className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
                <ShieldWarning size={20} className="text-red-500" /> Review Incident Flag #{selectedFlag.id}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Audit crisis flag metrics and dispatcher options below.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 text-xs leading-normal">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-muted/30 border rounded-lg space-y-1.5">
                  <div className="text-muted-foreground font-semibold">Incident Details</div>
                  <div><span className="text-muted-foreground">Type:</span> <span className="font-medium text-foreground uppercase">{selectedFlag.content_type}</span></div>
                  <div><span className="text-muted-foreground">Content ID:</span> <span className="font-mono text-foreground">{selectedFlag.content_id}</span></div>
                  <div><span className="text-muted-foreground">Reason:</span> <span className="font-medium text-foreground capitalize">{selectedFlag.reason.replace('_', ' ')}</span></div>
                </div>

                <div className="p-3 bg-muted/30 border rounded-lg space-y-1.5">
                  <div className="text-muted-foreground font-semibold">Dispatch Metadata</div>
                  <div><span className="text-muted-foreground">Flagged By:</span> <span className="font-medium text-foreground">{selectedFlag.flagged_by}</span></div>
                  <div><span className="text-muted-foreground">Created:</span> <span className="font-medium text-foreground">{new Date(selectedFlag.created_at).toLocaleString()}</span></div>
                  <div><span className="text-muted-foreground">Severity:</span> <Badge className={`uppercase text-[9px] ml-1 font-mono border ${getSeverityBadge(selectedFlag.severity)}`}>{selectedFlag.severity}</Badge></div>
                </div>
              </div>

              {selectedFlag.notes && (
                <div className="p-3 bg-red-500/5 border border-red-500/10 rounded-lg">
                  <span className="font-semibold text-red-500 block mb-1">Incident Reporter Note:</span>
                  <p className="text-foreground leading-relaxed italic">"{selectedFlag.notes}"</p>
                </div>
              )}

              {selectedFlag.moderator_id && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <User size={14} /> Assigned to Moderator ID: <span className="font-mono text-foreground font-semibold">{selectedFlag.moderator_id}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="border-t border-border/40 pt-4 flex flex-wrap gap-2 justify-end">
                {selectedFlag.status === 'pending' && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-border/80 h-9 text-xs"
                      onClick={() => handleUpdateFlag(selectedFlag.id, updateAssignee())}
                    >
                      Assign to Me
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-orange-200/50 hover:bg-orange-50 hover:text-orange-600 h-9 text-xs"
                      onClick={() => openActionDialog('escalate', selectedFlag.id)}
                    >
                      Escalate
                    </Button>
                    <Button
                      size="sm"
                      className="bg-green-600 text-white hover:bg-green-700 h-9 text-xs"
                      onClick={() => openActionDialog('resolve', selectedFlag.id)}
                    >
                      Mark Resolved
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-red-200/50 hover:bg-red-50 hover:text-red-600 h-9 text-xs"
                      onClick={() => openActionDialog('dismiss', selectedFlag.id)}
                    >
                      Dismiss
                    </Button>
                  </>
                )}
                <Button
                  size="sm"
                  variant="secondary"
                  className="h-9 text-xs hover:bg-muted"
                  onClick={() => setShowResources(true)}
                >
                  View Resources
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  className="h-9 text-xs hover:bg-muted"
                  onClick={() => setShowPlaybook(true)}
                >
                  View Playbook
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Custom Action Dialogue (Resolution/Escalation/Dismiss notes) */}
      <Dialog open={actionDialog.open} onOpenChange={() => setActionDialog({ open: false, type: null, flagId: null })}>
        <DialogContent className="max-w-md border-border bg-card text-foreground rounded-lg p-6">
          <DialogHeader>
            <DialogTitle className="text-base font-bold capitalize text-foreground flex items-center gap-2">
              <ShieldWarning size={18} className="text-red-500" />
              {actionDialog.type === 'escalate' ? 'Escalate Incident Flag'
                : actionDialog.type === 'resolve' ? 'Resolve Incident Flag'
                : 'Dismiss Incident Flag'}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {actionDialog.type === 'escalate' ? 'Provide the reason for escalating this threat incident to regional teams.'
                : actionDialog.type === 'resolve' ? 'Explain what steps were taken to resolve this crisis incident.'
                : 'Confirm if you want to dismiss this incident flag without action.'}
            </DialogDescription>
          </DialogHeader>

          {actionDialog.type !== 'dismiss' && (
            <div className="mt-4">
              <Textarea
                value={dialogText}
                onChange={(e) => setDialogText(e.target.value)}
                placeholder={actionDialog.type === 'escalate' ? 'Provide escalation details...' : 'Describe resolution actions taken...'}
                rows={4}
                className="border-border/70 text-xs bg-background text-foreground"
              />
            </div>
          )}

          <DialogFooter className="mt-4 flex gap-2">
            <Button
              onClick={handleActionSubmit}
              disabled={submittingAction || (actionDialog.type !== 'dismiss' && !dialogText.trim())}
              className="bg-primary text-primary-foreground hover:bg-primary/90 h-9 text-xs"
            >
              {submittingAction ? 'Processing...' : 'Confirm'}
            </Button>
            <Button
              onClick={() => setActionDialog({ open: false, type: null, flagId: null })}
              variant="outline"
              className="border-border/80 h-9 text-xs"
            >
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Resources Modal */}
      {showResources && (
        <CrisisResourceModal
          resources={crisisAPI.getResources()}
          onClose={() => setShowResources(false)}
        />
      )}

      {/* Playbook Panel */}
      {showPlaybook && selectedFlag && (
        <CrisisPlaybookPanel
          reason={selectedFlag.reason}
          severity={selectedFlag.severity}
          onClose={() => setShowPlaybook(false)}
        />
      )}
    </div>
  );

  function updateAssignee() {
    return {
      moderator_id: user?.id,
      status: 'reviewing'
    };
  }
};

export default ModeratorCrisisDashboard;
