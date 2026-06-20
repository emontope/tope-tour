'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';

interface User {
  id: string;
  ttid: string;
  name: string;
  username: string;
  email: string;
  phone?: string;
  balance: number;
  role: string;
  banned: boolean;
  banReason?: string;
  proStatus: string;
  joinedDate: string;
  totalMatches: number;
  totalScore: number;
}

export default function UserDetailPage() {
  const router = useRouter();
  const params = useParams();
  const userId = params.id as string;

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    balance: 0,
    role: 'player',
    banned: false,
    banReason: '',
    proStatus: 'free',
  });

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch(`/api/admin/users/${userId}`);
        if (!res.ok) throw new Error('Failed to fetch user');
        const data = await res.json();
        setUser(data);
        setFormData({
          balance: data.balance,
          role: data.role,
          banned: data.banned,
          banReason: data.banReason || '',
          proStatus: data.proStatus,
        });
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [userId]);

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!res.ok) throw new Error('Failed to update user');
      setSuccess('User updated successfully');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-4">
        <div className="max-w-2xl mx-auto">
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="mb-4 gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <div className="flex gap-3">
                <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-red-900">User Not Found</h3>
                  <p className="text-sm text-red-700 mt-1">{error}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-4">
      <div className="max-w-2xl mx-auto">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="mb-4 gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>

        <Card>
          <CardHeader>
            <CardTitle>Edit User: {user.name}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* User Info */}
            <div className="grid grid-cols-2 gap-4 p-4 bg-slate-100 rounded-lg">
              <div>
                <p className="text-xs text-slate-600 font-semibold">TTID</p>
                <p className="font-mono text-sm">{user.ttid}</p>
              </div>
              <div>
                <p className="text-xs text-slate-600 font-semibold">Username</p>
                <p className="text-sm">{user.username}</p>
              </div>
              <div>
                <p className="text-xs text-slate-600 font-semibold">Email</p>
                <p className="text-sm">{user.email}</p>
              </div>
              <div>
                <p className="text-xs text-slate-600 font-semibold">Joined</p>
                <p className="text-sm">
                  {new Date(user.joinedDate).toLocaleDateString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-600 font-semibold">
                  Total Matches
                </p>
                <p className="text-sm">{user.totalMatches}</p>
              </div>
              <div>
                <p className="text-xs text-slate-600 font-semibold">
                  Total Score
                </p>
                <p className="text-sm">{user.totalScore}</p>
              </div>
            </div>

            {/* Editable Fields */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="balance">Balance (৳)</Label>
                <Input
                  id="balance"
                  type="number"
                  value={formData.balance}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      balance: parseInt(e.target.value) || 0,
                    })
                  }
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="role">Role</Label>
                <Select value={formData.role} onValueChange={(value) =>
                  setFormData({ ...formData, role: value })
                }>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="player">Player</SelectItem>
                    <SelectItem value="moderator">Moderator</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="superadmin">Super Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="proStatus">Pro Status</Label>
                <Select value={formData.proStatus} onValueChange={(value) =>
                  setFormData({ ...formData, proStatus: value })
                }>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="free">Free</SelectItem>
                    <SelectItem value="pro">Pro</SelectItem>
                    <SelectItem value="max">Max</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-3 p-3 bg-slate-100 rounded-lg">
                <input
                  type="checkbox"
                  id="banned"
                  checked={formData.banned}
                  onChange={(e) =>
                    setFormData({ ...formData, banned: e.target.checked })
                  }
                  className="w-4 h-4"
                />
                <Label htmlFor="banned" className="cursor-pointer">
                  Ban User
                </Label>
              </div>

              {formData.banned && (
                <div>
                  <Label htmlFor="banReason">Ban Reason</Label>
                  <Input
                    id="banReason"
                    value={formData.banReason}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        banReason: e.target.value,
                      })
                    }
                    placeholder="Reason for banning this user"
                    className="mt-1"
                  />
                </div>
              )}
            </div>

            {/* Messages */}
            {error && (
              <div className="p-3 bg-red-100 border border-red-300 rounded-lg text-red-700 text-sm">
                {error}
              </div>
            )}
            {success && (
              <div className="p-3 bg-green-100 border border-green-300 rounded-lg text-green-700 text-sm">
                {success}
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <Button
                onClick={handleSave}
                disabled={saving}
                className="gap-2"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
              <Button
                variant="outline"
                onClick={() => router.back()}
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

