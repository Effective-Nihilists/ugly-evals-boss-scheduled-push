import React, { useEffect, useState } from 'react';
import { Button, Card, Input, PageLayout, useApp } from 'ugly-app/client';

interface ScheduledPush {
  _id: string;
  targetUserId: string;
  sendAt: number;
  title: string;
  body: string;
  status: 'pending' | 'sent' | 'failed';
}

function formatTs(ms: number): string {
  return new Date(ms).toLocaleString();
}

export default function ScheduledPushPage(): React.ReactElement {
  const { socket, userId } = useApp();

  const [pushes, setPushes] = useState<ScheduledPush[]>([]);
  const [loading, setLoading] = useState(false);
  const [targetUserId, setTargetUserId] = useState(userId ?? '');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [timeStr, setTimeStr] = useState('12:00');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function loadPushes() {
    setLoading(true);
    setError(null);
    try {
      const result = await socket.request('listScheduledPushes', { status: 'pending' }) as { pushes: ScheduledPush[] };
      setPushes(result.pushes);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadPushes();
  }, []);

  async function handleSchedule() {
    if (!targetUserId.trim() || !title.trim() || !dateStr || !timeStr) return;
    setError(null);
    setSuccess(null);
    const sendAt = new Date(`${dateStr}T${timeStr}`).getTime();
    if (isNaN(sendAt) || sendAt <= Date.now()) {
      setError('Please select a future date and time.');
      return;
    }
    setLoading(true);
    try {
      await socket.request('schedulePush', {
        targetUserId: targetUserId.trim(),
        sendAt,
        title: title.trim(),
        body: body.trim(),
      });
      setSuccess('Push scheduled!');
      setTitle('');
      setBody('');
      setDateStr('');
      setTimeStr('12:00');
      await loadPushes();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  async function handleCancel(pushId: string) {
    setError(null);
    setLoading(true);
    try {
      await socket.request('cancelScheduledPush', { pushId });
      await loadPushes();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageLayout header={<div><a href="/test">← Tests</a></div>}>
      <div>
        <h1>Scheduled Push Notifications</h1>

        <Card>
          <h2>Schedule a New Push</h2>
          <Input label="Target User ID" value={targetUserId} onChange={setTargetUserId} placeholder="user ID to notify" />
          <Input label="Title" value={title} onChange={setTitle} placeholder="Notification title" />
          <Input label="Body" value={body} onChange={setBody} placeholder="Notification body" />
          <div style={{ display: 'flex', gap: 8 }}>
            <Input label="Date (YYYY-MM-DD)" value={dateStr} onChange={setDateStr} placeholder="2025-01-01" />
            <Input label="Time (HH:MM)" value={timeStr} onChange={setTimeStr} placeholder="12:00" />
          </div>
          {error && <p style={{ color: 'red' }}>{error}</p>}
          {success && <p style={{ color: 'green' }}>{success}</p>}
          <Button
            onClick={() => { void handleSchedule(); }}
            disabled={loading || !targetUserId.trim() || !title.trim() || !dateStr}
          >
            {loading ? 'Scheduling...' : 'Schedule Push'}
          </Button>
        </Card>

        <Card>
          <h2>Pending Scheduled Pushes</h2>
          {pushes.length === 0 ? (
            <p style={{ opacity: 0.6 }}>No pending scheduled pushes.</p>
          ) : (
            pushes.map(p => (
              <div key={p._id} style={{ borderBottom: '1px solid #eee', padding: '8px 0' }} data-id={`push-item-${p._id}`}>
                <strong>{p.title}</strong> → {p.targetUserId}
                <br />
                <small>Send at: {formatTs(p.sendAt)}</small>
                <br />
                <Button onClick={() => { void handleCancel(p._id); }} disabled={loading} data-id={`cancel-${p._id}`}>
                  Cancel
                </Button>
              </div>
            ))
          )}
          <Button onClick={() => { void loadPushes(); }} data-id="refresh-pushes">Refresh</Button>
        </Card>
      </div>
    </PageLayout>
  );
}
