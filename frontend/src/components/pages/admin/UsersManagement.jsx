import React, { useState, useEffect, useMemo } from 'react';
import { adminAPI } from '../../../lib/api';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Badge } from '../../ui/badge';
import { Card } from '../../ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '../../ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { Checkbox } from '../../ui/checkbox';
import { Skeleton } from '../../ui/skeleton';
import {
  Users,
  MagnifyingGlass,
  Prohibit,
  CheckCircle,
  ArrowsDownUp,
  Download,
  ArrowClockwise,
  UserCheck,
  Funnel,
  ShieldCheck
} from '@phosphor-icons/react';

const UsersManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 25;

  const [search, setSearch] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sectorFilter, setSectorFilter] = useState('all');
  const [sortConfig, setSortConfig] = useState({ key: 'created_at', direction: 'desc' });
  const [selected, setSelected] = useState([]);
  const [actionDialog, setActionDialog] = useState({ open: false, type: null, userId: null });
  const [bulkReason, setBulkReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await adminAPI.getUsers({
        page,
        limit,
        sort_by: sortConfig.key,
        sort_order: sortConfig.direction,
      });
      setUsers(response.users || []);
      setTotal(response.total || 0);
      setSelected([]);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [page, sortConfig]);

  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    setActiveSearch(search);
  };

  const filteredAndSortedUsers = useMemo(() => {
    let result = [...users];

    if (activeSearch) {
      const q = activeSearch.toLowerCase();
      result = result.filter(u =>
        (u.full_name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.sector || '').toLowerCase().includes(q)
      );
    }

    if (statusFilter !== 'all') {
      result = result.filter(u => {
        if (statusFilter === 'banned') return u.is_banned;
        if (statusFilter === 'verified') return u.is_verified && !u.is_banned;
        if (statusFilter === 'active') return !u.is_banned;
        return true;
      });
    }

    if (sectorFilter !== 'all') {
      result = result.filter(u => (u.sector || '').toLowerCase() === sectorFilter.toLowerCase());
    }

    return result;
  }, [users, activeSearch, statusFilter, sectorFilter]);

  const handleSort = (key) => {
    setSortConfig(current => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const toggleSelect = (id) => {
    setSelected(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selected.length === filteredAndSortedUsers.length) {
      setSelected([]);
    } else {
      setSelected(filteredAndSortedUsers.map(u => u.id));
    }
  };

  const openAction = (type, userId = null) => {
    setActionDialog({ open: true, type, userId });
    setBulkReason('');
  };

  const closeAction = () => {
    setActionDialog({ open: false, type: null, userId: null });
    setBulkReason('');
  };

  const performAction = async () => {
    setActionLoading(true);
    try {
      const ids = actionDialog.userId ? [actionDialog.userId] : selected;
      const reason = bulkReason || 'Admin action';

      if (actionDialog.type === 'ban') {
        await Promise.all(ids.map(id => adminAPI.banUser(id, { reason })));
      } else if (actionDialog.type === 'unban') {
        await Promise.all(ids.map(id => adminAPI.unbanUser(id, reason)));
      }
      await fetchUsers();
      closeAction();
    } catch (e) {
      alert('Action failed. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  const exportCSV = () => {
    const headers = ['Name', 'Email', 'Sector', 'Status', 'Joined'];
    const rows = filteredAndSortedUsers.map(u => [
      u.full_name || '',
      u.email || '',
      u.sector || '',
      u.is_banned ? 'Banned' : u.is_verified ? 'Verified' : 'Active',
      new Date(u.created_at).toLocaleDateString()
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `users-export-${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
  };

  const totalPages = Math.ceil(total / limit);

  const getStatusBadge = (u) => {
    if (u.is_banned) {
      return <Badge variant="destructive" data-testid="user-status" className="bg-red-500/10 text-red-500 border border-red-500/20 text-[10px] uppercase font-mono px-2 py-0.5">banned</Badge>;
    }
    if (u.is_verified) {
      return <Badge className="bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-[10px] uppercase font-mono px-2 py-0.5" data-testid="user-status">verified</Badge>;
    }
    return <Badge variant="secondary" className="bg-slate-500/10 text-slate-500 border border-slate-500/20 text-[10px] uppercase font-mono px-2 py-0.5" data-testid="user-status">active</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-end justify-between gap-4 flex-wrap border-b border-border/40 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-primary/10 border border-primary/20">
              <Users size={28} className="text-primary" weight="duotone" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-foreground" style={{ fontFamily: "'Playfair Display', serif" }}>User Directory</h1>
              <p className="text-muted-foreground mt-1 text-sm">Manage {total.toLocaleString()} participant profiles, trust scores, and security policies</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" className="border-border/80 h-9 text-xs" onClick={fetchUsers} disabled={loading}>
            <ArrowClockwise size={14} className="mr-1.5 inline" /> Refresh
          </Button>
          <Button variant="outline" className="border-border/80 h-9 text-xs" onClick={exportCSV} disabled={filteredAndSortedUsers.length === 0}>
            <Download size={14} className="mr-1.5 inline" /> Export CSV
          </Button>
        </div>
      </div>

      {/* Filters and Search Bar */}
      <Card className="p-4 border-border/60 bg-card rounded-lg">
        <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <MagnifyingGlass size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by name, email or sector..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                // Instant update for instant feedback, but E2E clicks search button
                setActiveSearch(e.target.value);
              }}
              data-testid="user-search"
              className="pl-9 h-10 border-border/70"
            />
          </div>
          <Button type="submit" data-testid="search-users-button" className="h-10 text-xs bg-primary text-primary-foreground px-4">
            Search
          </Button>
          <div className="flex gap-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-[150px] h-10 text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="verified">Verified</SelectItem>
                <SelectItem value="banned">Banned</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sectorFilter} onValueChange={setSectorFilter}>
              <SelectTrigger className="w-full md:w-[150px] h-10 text-xs">
                <SelectValue placeholder="Sector" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sectors</SelectItem>
                <SelectItem value="business">Business</SelectItem>
                <SelectItem value="arts">Arts</SelectItem>
                <SelectItem value="church">Church</SelectItem>
                <SelectItem value="doctors">Doctors</SelectItem>
                <SelectItem value="education">Education</SelectItem>
                <SelectItem value="family">Family</SelectItem>
                <SelectItem value="government">Government</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </form>
      </Card>

      {/* Floating Bulk Operations Drawer */}
      {selected.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-zinc-950 text-white px-6 py-3 rounded-full shadow-lg border border-white/10 flex items-center gap-6 animate-in slide-in-from-bottom duration-300">
          <div className="text-xs font-semibold tracking-wider uppercase font-mono">{selected.length} users selected</div>
          <div className="h-4 w-px bg-white/20" />
          <div className="flex gap-1.5">
            <Button size="sm" variant="destructive" onClick={() => openAction('ban')} className="bg-red-600 hover:bg-red-500 text-white rounded-full h-8 text-[11px] px-3.5">
              <Prohibit size={14} className="mr-1 inline" /> Ban Selected
            </Button>
            <Button size="sm" variant="outline" onClick={() => openAction('unban')} className="border-white/20 hover:bg-white/10 text-white rounded-full h-8 text-[11px] px-3.5">
              <CheckCircle size={14} className="mr-1 inline" /> Unban Selected
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected([])} className="hover:text-white text-zinc-400 h-8 text-[11px] px-2.5">
              Clear
            </Button>
          </div>
        </div>
      )}

      {/* Main Table */}
      <Card className="overflow-hidden border-border/60 bg-card rounded-lg">
        {loading ? (
          <div className="p-8 space-y-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton className="h-4 w-4 rounded" />
                <Skeleton className="h-5 flex-1" />
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-5 w-20" />
              </div>
            ))}
          </div>
        ) : filteredAndSortedUsers.length === 0 ? (
          <div className="py-20 text-center">
            <Users size={48} className="mx-auto text-muted-foreground mb-4 opacity-40" />
            <p className="font-semibold text-foreground text-sm">No profiles matched your filters</p>
            <p className="text-xs text-muted-foreground mt-1">Adjust search tags or try resetting filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/10 border-b border-border/60">
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={selected.length === filteredAndSortedUsers.length && filteredAndSortedUsers.length > 0}
                      onCheckedChange={toggleSelectAll}
                    />
                  </TableHead>
                  <TableHead onClick={() => handleSort('full_name')} className="cursor-pointer select-none font-semibold text-xs uppercase tracking-wider text-muted-foreground">
                    Participant Name <ArrowsDownUp size={12} className="inline ml-1 opacity-70" />
                  </TableHead>
                  <TableHead onClick={() => handleSort('email')} className="cursor-pointer select-none font-semibold text-xs uppercase tracking-wider text-muted-foreground">
                    Email
                  </TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground">Sector</TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground">Status</TableHead>
                  <TableHead onClick={() => handleSort('created_at')} className="cursor-pointer select-none font-semibold text-xs uppercase tracking-wider text-muted-foreground">
                    Registration Date
                  </TableHead>
                  <TableHead className="text-right w-28 font-semibold text-xs uppercase tracking-wider text-muted-foreground">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-border/60">
                {filteredAndSortedUsers.map((u) => (
                  <TableRow key={u.id} className="hover:bg-muted/20 transition-colors">
                    <TableCell>
                      <Checkbox
                        checked={selected.includes(u.id)}
                        onCheckedChange={() => toggleSelect(u.id)}
                      />
                    </TableCell>
                    <TableCell className="py-3.5">
                      <div className="flex items-center gap-3">
                        {u.avatar_url ? (
                          <img src={u.avatar_url} className="h-9 w-9 rounded-full object-cover border border-border/80 shadow-sm" alt="" />
                        ) : (
                          <div className="h-9 w-9 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-xs font-bold text-primary">
                            {u.full_name?.[0] || u.email?.[0]}
                          </div>
                        )}
                        <div>
                          <div className="font-semibold text-sm text-foreground">{u.full_name || '—'}</div>
                          <div className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider mt-0.5">{u.membership_tier || 'Participant'}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{u.email}</TableCell>
                    <TableCell><Badge variant="outline" className="text-[10px] uppercase font-mono bg-muted/10 border-border/80 text-muted-foreground px-2 py-0.5">{u.sector || '—'}</Badge></TableCell>
                    <TableCell>{getStatusBadge(u)}</TableCell>
                    <TableCell className="text-xs tabular-nums text-muted-foreground">
                      {new Date(u.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" className="h-8 text-xs hover:bg-muted/80">View</Button>
                        {u.is_banned ? (
                          <Button size="sm" variant="outline" onClick={() => openAction('unban', u.id)} className="h-8 text-xs hover:bg-muted/80">Unban</Button>
                        ) : (
                          <Button size="sm" variant="destructive" onClick={() => openAction('ban', u.id)} data-testid="ban-user-button" className="h-8 text-xs bg-red-600 hover:bg-red-500 text-white border-none">Ban</Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Pagination Controls */}
        <div className="flex items-center justify-between border-t border-border/60 px-6 py-4 text-xs text-muted-foreground bg-muted/5">
          <div>
            Showing page <span className="font-semibold text-foreground">{page}</span> of <span className="font-semibold text-foreground">{totalPages}</span> • <span className="font-semibold text-foreground">{total}</span> records total
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="border-border/80 h-8 text-[11px] hover:bg-muted" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
            <Button variant="outline" size="sm" className="border-border/80 h-8 text-[11px] hover:bg-muted" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
          </div>
        </div>
      </Card>

      {/* Confirmation Modal */}
      <Dialog open={actionDialog.open} onOpenChange={(o) => !o && closeAction()}>
        <DialogContent className="bg-card border-border/60 max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-foreground">
              {actionDialog.type === 'ban' ? 'Confirm Ban Enforcement' : 'Confirm Unban Authorization'}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-1.5">
              {actionDialog.userId
                ? 'This action will immediately modify this profile\'s accessibility permissions.'
                : `This action will immediately apply restrictions to ${selected.length} selected users.`}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5 py-4">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Action Reason (Internal Log)</label>
            <Input
              value={bulkReason}
              onChange={(e) => setBulkReason(e.target.value)}
              placeholder="e.g. Policy violation section 4.2, spam, offensive posts..."
              className="h-10 text-xs border-border/80 mt-1"
            />
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={closeAction} disabled={actionLoading} className="border-border/80 h-9 text-xs">Cancel</Button>
            <Button
              variant={actionDialog.type === 'ban' ? 'destructive' : 'default'}
              onClick={performAction}
              disabled={actionLoading}
              data-testid="confirm-ban"
              className={`h-9 text-xs border-none ${actionDialog.type === 'ban' ? 'bg-red-600 hover:bg-red-500 text-white' : 'bg-primary text-primary-foreground hover:bg-primary/90'}`}
            >
              {actionLoading ? 'Enforcing...' : actionDialog.type === 'ban' ? 'Confirm Ban' : 'Confirm Unban'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default UsersManagement;
