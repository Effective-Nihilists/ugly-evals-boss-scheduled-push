import React, { useEffect, useState } from 'react';
import { Button, Card, Input, PageLayout, Text, useApp } from 'ugly-app/client';

interface ScheduledPush {
  _id: string;
  targetUserId: string;
  sendAt: number;
  title: string;
  body: string;
  status: 'pending' | 'sent' | 'failed';
  createdBy: string;
  created: string | number;
  updated: string | number;
}

export default function ScheduledPushPage(): React.ReactElement {
  const { socket, userId } = useApp();
  const [pushes, setPushes] = useState<ScheduledPush[]>([]);
  const [targetUserId, setTargetUserId] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [datetimeLocal, setDatetimeLocal] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void loadPushes();
  }, [socket, userId]);

  async function loadPushes(): Promise<void> {
    try {
      const result = await socket.request<{}, { pushes: ScheduledPush[] }>('listScheduledPushes', {});
      setPushes(result.pushes);
    } catch {
      // ignore
    }
  }

  async function handleSchedule(): Promise<void> {
    if (!title.trim() || !datetimeLocal || !targetUserId.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const sendAt = new Date(datetimeLocal).getTime();
      await socket.request('schedulePush', { targetUserId: targetUserId.trim(), sendAt, title: title.trim(), body: body.trim() });
      setTitle('');
      setBody('');
      setDatetimeLocal('');
      setTargetUserId('');
      await loadPushes();
    } catch (e) {
      setError('Failed to schedule push');
    } finally {
      setLoading(false);
    }
  }

  async function handleCancel(pushId: string): Promise<void> {
    await socket.request('cancelScheduledPush', { pushId });
    await loadPushes();
  }

  function formatTime(ts: number): string {
    return new Date(ts).toLocaleString();
  }

  function isPast(ts: number): boolean {
    return ts < Date.now();
  }

  return (
    <PageLayout
      header={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text weight="bold">Scheduled Pushes</Text>
          <a href="/test" style={{ textDecoration: 'none' }}>
            <Button variant="secondary">← Tests</Button>
          </a>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

        <Card>
          <Text weight="medium" style={{ marginBottom: 12 }}>Schedule a new push notification</Text>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Input
              placeholder="Target User ID (your own ID or another user)"
              value={targetUserId}
              onChange={(e) => { setTargetUserId(e.target.value); }}
              data-id="input-target-user-id"
            />
            <Input
              placeholder="Title"
              value={title}
              onChange={(e) => { setTitle(e.target.value); }}
              data-id="input-title"
            />
            <Input
              placeholder="Body"
              value={body}
              onChange={(e) => { setBody(e.target.value); }}
              data-id="input-body"
            />
            <input
              type="datetime-local"
              value={datetimeLocal}
              onChange={(e) => { setDatetimeLocal(e.target.value); }}
              style={{ padding: '8px 12px', borderRadius: 6, border: '1px solid #ccc', fontSize: 14 }}
              data-id="input-datetime"
            />
            {error && <Text size="sm" style={{ color: 'red' }}>{error}</Text>}
            <Button
              onClick={() => { void handleSchedule(); }}
              disabled={loading || !title.trim() || !datetimeLocal || !targetUserId.trim()}
              data-id="btn-schedule"
            >
              {loading ? 'Scheduling…' : 'Schedule Push'}
            </Button>
          </div>
        </Card>

        <Card>
          <Text weight="medium">
            Pending pushes ({pushes.length})
          </Text>
          <Text size="sm" style={{ marginBottom: 12 }}>
            Scheduled pushes are delivered automatically by the cron job when their time arrives.
          </Text>

          {pushes.length === 0 && (
            <Text size="sm">No pending scheduled pushes.</Text>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {pushes.map((push) => (
              <div
                key={push._id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  padding: '10px 12px',
                  borderRadius: 6,
                  background: isPast(push.sendAt) ? 'rgba(255,100,100,0.08)' : 'rgba(0,0,0,0.04)',
                  border: '1px solid rgba(0,0,0,0.1)',
                }}
                data-id={`push-item-${push._id}`}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Text weight="medium" size="sm">{push.title}</Text>
                  <Button
                    size="sm"
                    variant="error"
                    onClick={() => { void handleCancel(push._id); }}
                    data-id={`btn-cancel-${push._id}`}
                  >
                    Cancel
                  </Button>
                </div>
                <Text size="sm" style={{ color: '#666' }}>{push.body}</Text>
                <Text size="xs" style={{ color: '#999' }}>
                  To: {push.targetUserId} · Send at: {formatTime(push.sendAt)}
                  {isPast(push.sendAt) ? ' · OVERDUE (cron will deliver soon)' : ''}
                </Text>
              </div>
            ))}
          </div>
        </Card>

      </div>
    </PageLayout>
  );
}