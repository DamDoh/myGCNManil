import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { adminAPI } from '../../../lib/api';
import { Button } from '../../ui/button';
import { Card } from '../../ui/card';
import { Textarea } from '../../ui/textarea';
import { Badge } from '../../ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import {
  ArrowLeft,
  ShieldWarning,
  Info,
  Clock,
  User,
  PaperPlaneTilt,
  ChatText
} from '@phosphor-icons/react';

const ReportDetail = () => {
  const { reportId } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchReport();
  }, [reportId]);

  const fetchReport = async () => {
    try {
      const data = await adminAPI.getReportDetail(reportId);
      setReport(data);
    } catch (error) {
      console.error('Failed to fetch report:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!action) {
      alert('Please select an action');
      return;
    }

    setSubmitting(true);
    try {
      await adminAPI.reviewReport(reportId, {
        action,
        moderator_notes: notes,
        status: action === 'dismiss' ? 'dismissed' : 'actioned'
      });
      alert('Report actioned successfully');
      navigate('/admin/moderation');
    } catch (error) {
      console.error('Failed to action report:', error);
      alert('Failed to action report');
    } finally {
      setSubmitting(false);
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

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-background space-y-4">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
        <p className="text-muted-foreground text-sm">Fetching report details...</p>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="max-w-md mx-auto text-center py-20 space-y-4">
        <p className="font-semibold text-lg text-foreground">Incident report not found</p>
        <p className="text-muted-foreground text-sm">The requested report ID may not exist or has been archived.</p>
        <Button asChild variant="outline" className="border-border/80 mt-2">
          <Link to="/admin/moderation">
            <ArrowLeft className="mr-1.5 inline" /> Back to Queue
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8" data-testid="report-detail-page">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-border/40 pb-6">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon" className="h-9 w-9 rounded-lg hover:bg-muted text-muted-foreground">
            <Link to="/admin/moderation" title="Back to Moderation Queue">
              <ArrowLeft size={18} />
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground" style={{ fontFamily: "'Playfair Display', serif" }}>
                Review Incident #{report.id}
              </h1>
              <Badge className={`uppercase text-[9px] font-mono tracking-wider px-2 py-0.5 border ${getSeverityBadge(report.severity)}`}>
                {report.severity || 'medium'}
              </Badge>
            </div>
            <p className="text-muted-foreground mt-1 text-sm">
              Reported Type: <span className="font-semibold text-foreground uppercase">{report.content_type}</span> • Reason: <span className="font-semibold text-foreground">{report.reason}</span>
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Columns - Details & Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Metadata Card */}
          <Card className="p-6 border-border/60 bg-card rounded-lg space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <Info size={16} /> Incident Metadata
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs leading-normal">
              <div className="flex justify-between py-1 border-b border-border/40">
                <span className="text-muted-foreground">Reporter Profile</span>
                <span className="font-medium text-foreground flex items-center gap-1">
                  <User size={12} /> {report.reporter_name}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/40">
                <span className="text-muted-foreground">Logged Timestamp</span>
                <span className="font-medium text-foreground flex items-center gap-1">
                  <Clock size={12} /> {new Date(report.created_at).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/40">
                <span className="text-muted-foreground">Report Reason</span>
                <span className="font-medium text-foreground">{report.reason}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/40">
                <span className="text-muted-foreground">Report Category</span>
                <span className="font-medium text-foreground uppercase">{report.content_type}</span>
              </div>
            </div>
            {report.description && (
              <div className="pt-3 text-xs leading-relaxed text-foreground border-t border-border/40">
                <span className="font-semibold text-muted-foreground block mb-1">Reporter Rationale:</span>
                <div className="p-3 bg-muted/40 border border-border/50 rounded-lg whitespace-pre-wrap">{report.description}</div>
              </div>
            )}
          </Card>

          {/* Content Snapshot Card */}
          <Card className="p-6 border-border/60 bg-card rounded-lg space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <ChatText size={16} /> Flagged Content Snapshot
            </h3>

            {report.content_type === 'post' && report.content && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Author: <span className="font-medium text-foreground">{report.content_author_details?.full_name || 'GCN Member'}</span></span>
                  <span className="text-muted-foreground">Email: <span className="font-mono">{report.content_author_details?.email}</span></span>
                </div>
                <div className="p-4 bg-muted/30 border border-border/50 rounded-lg text-sm leading-relaxed whitespace-pre-wrap max-h-72 overflow-y-auto">
                  {report.content.content}
                </div>
              </div>
            )}

            {report.content_type === 'user' && report.content && (
              <div className="space-y-3">
                <div className="p-4 bg-muted/30 border border-border/50 rounded-lg text-sm space-y-2">
                  <div><span className="text-muted-foreground">Account Name:</span> <strong className="text-foreground">{report.content.full_name}</strong></div>
                  <div><span className="text-muted-foreground">Account Email:</span> <span className="font-mono text-foreground">{report.content.email}</span></div>
                  <div><span className="text-muted-foreground">Professional Sector:</span> <span className="font-medium text-foreground">{report.content.sector || 'Not specified'}</span></div>
                  <div><span className="text-muted-foreground">Account Status:</span> <Badge variant="outline" className="capitalize text-[10px] ml-1">{report.content.status || 'active'}</Badge></div>
                </div>
              </div>
            )}

            {report.content_type === 'solution' && report.content && (
              <div className="space-y-3">
                <div className="p-4 bg-muted/30 border border-border/50 rounded-lg text-sm space-y-1">
                  <div><span className="text-muted-foreground">Solution Proposal Title:</span></div>
                  <div className="font-bold text-foreground text-base">{report.content.title}</div>
                  {report.content.description && (
                    <div className="pt-2 text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap">
                      {report.content.description}
                    </div>
                  )}
                </div>
              </div>
            )}

            {!report.content && (
              <div className="p-8 text-center text-muted-foreground text-xs bg-muted/20 border border-dashed rounded-lg">
                Target content snapshot is unavailable or has already been deleted.
              </div>
            )}
          </Card>
        </div>

        {/* Right Column - Take Action Form */}
        <div className="space-y-6">
          <Card className="p-6 border-border/60 bg-card rounded-lg flex flex-col justify-between min-h-[360px]">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2 mb-4">
                <ShieldWarning size={16} /> Decision Action Center
              </h3>
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Resolution Action</label>
                  <Select value={action} onValueChange={setAction}>
                    <SelectTrigger className="border-border/70 h-10 text-sm bg-background text-foreground">
                      <SelectValue placeholder="Choose resolution path..." />
                    </SelectTrigger>
                    <SelectContent className="border-border bg-popover text-popover-foreground">
                      {report.content_type === 'post' && (
                        <>
                          <SelectItem value="delete_post" className="text-xs">Delete Flagged Post</SelectItem>
                          <SelectItem value="hide_post" className="text-xs">Soft-Hide Post</SelectItem>
                        </>
                      )}
                      {report.content_type === 'user' && (
                        <>
                          <SelectItem value="ban_user" className="text-xs">Ban User Account</SelectItem>
                          <SelectItem value="warn_user" className="text-xs">Issue Formal Warning</SelectItem>
                          <SelectItem value="suspend_user" className="text-xs">Suspend Account (7 Days)</SelectItem>
                        </>
                      )}
                      {report.content_type === 'solution' && (
                        <>
                          <SelectItem value="delete_solution" className="text-xs">Delete Solution</SelectItem>
                          <SelectItem value="hide_solution" className="text-xs">Soft-Hide Solution</SelectItem>
                        </>
                      )}
                      <SelectItem value="dismiss" className="text-xs">Dismiss Report (No Action)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Internal Auditor Notes</label>
                  <Textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Provide rationale for compliance audit trail..."
                    rows={5}
                    className="border-border/70 text-sm bg-background text-foreground"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <Button type="submit" disabled={submitting || !action} className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90 h-10 text-xs">
                    {submitting ? 'Recording...' : <><PaperPlaneTilt size={14} className="mr-1.5 inline animate-pulse" /> Submit Decision</>}
                  </Button>
                  <Button asChild variant="outline" type="button" className="border-border/80 h-10 text-xs">
                    <Link to="/admin/moderation">Cancel</Link>
                  </Button>
                </div>
              </form>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ReportDetail;
