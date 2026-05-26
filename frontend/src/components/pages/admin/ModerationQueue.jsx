import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { adminAPI } from '../../../lib/api';
import { Button } from '../../ui/button';
import { Card } from '../../ui/card';
import { Badge } from '../../ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../ui/table';
import { Skeleton } from '../../ui/skeleton';
import {
  ShieldWarning,
  ArrowClockwise,
  Warning,
  CheckCircle,
  XCircle,
  Flag
} from '@phosphor-icons/react';

const ModerationQueue = () => {
  const [reports, setReports] = useState([]);
  const [filter, setFilter] = useState('pending');
  const [loading, setLoading] = useState(true);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const response = await adminAPI.getReports({ status: filter, limit: 50 });
      setReports(response.reports || []);
    } catch (error) {
      console.error('Failed to fetch reports:', error);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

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

  return (
    <div className="space-y-8" data-testid="moderation-queue-page">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 border-b border-border/40 pb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-primary/10 border border-primary/20">
            <ShieldWarning size={28} className="text-primary" weight="duotone" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground" style={{ fontFamily: "'Playfair Display', serif" }}>Moderation Queue</h1>
            <p className="text-muted-foreground mt-1 text-sm">Review, audit, and action user-flagged platform content</p>
          </div>
        </div>
        <Button variant="outline" size="sm" className="border-border/80 h-9 text-xs" onClick={fetchReports} disabled={loading}>
          <ArrowClockwise size={14} className="mr-1.5 inline" /> Refresh Queue
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-border/40 pb-4">
        {['pending', 'reviewed', 'actioned', 'dismissed'].map(status => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
              filter === status
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
            }`}
            type="button"
          >
            {status === 'pending' && <Warning size={14} />}
            {status === 'reviewed' && <CheckCircle size={14} />}
            {status === 'actioned' && <Flag size={14} />}
            {status === 'dismissed' && <XCircle size={14} />}
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </button>
        ))}
      </div>

      {/* Queue Table */}
      <Card className="overflow-hidden border-border/60 bg-card rounded-lg">
        {loading ? (
          <div className="p-8 space-y-4">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
          </div>
        ) : reports.length === 0 ? (
          <div className="p-16 text-center text-muted-foreground text-sm">No {filter} reports logged. Platform status is optimal.</div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/30 border-b border-border/60">
                <TableRow>
                  <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground py-4">Severity</TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground py-4">Content Type</TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground py-4">Reason</TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground py-4">Reporter</TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground py-4">Logged At</TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground py-4 text-right pr-6">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-border/60">
                {reports.map(report => (
                  <TableRow key={report.id} className="hover:bg-muted/20 transition-colors" data-testid="queue-item">
                    <TableCell className="py-3.5">
                      <Badge className={`uppercase text-[9px] font-mono tracking-wider px-2 py-0.5 border ${getSeverityBadge(report.severity)}`}>
                        {report.severity || 'medium'}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-3.5">
                      <Badge variant="outline" className="uppercase text-[9px] font-mono tracking-wider px-1.5 py-0.5 border-border/80">
                        {report.content_type}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-3.5 font-medium text-foreground max-w-xs truncate">{report.reason}</TableCell>
                    <TableCell className="py-3.5 text-muted-foreground">{report.reporter_name}</TableCell>
                    <TableCell className="py-3.5 tabular-nums text-muted-foreground">{new Date(report.created_at).toLocaleString()}</TableCell>
                    <TableCell className="py-3.5 text-right pr-6">
                      <Button asChild size="sm" variant="secondary" className="hover:bg-muted/80 h-8 text-xs px-3">
                        <Link to={`/admin/moderation/${report.id}`}>Review</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </div>
  );
};

export default ModerationQueue;
