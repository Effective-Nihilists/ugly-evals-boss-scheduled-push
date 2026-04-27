import React, { useEffect, useState } from 'react';
import { Button, Card, Input, PageLayout, Text, useApp } from 'ugly-app/client';

interface ScheduledPushItem {
  id: string;
  targetUserId: string;
  sendAt: number;
  title: string;
  body: string;
  status: 'pending' | 'sent' | 'failed';
}

export default function ScheduledPushPage(): React.ReactElement {
  const { socket, userId } = useApp();
  const [pushes, setPushes] = useState<ScheduledPushItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [targetUserId, setTargetUserId] = useState(userId ?? '');
  const [sendAt, setSendAt] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function loadPushes(): Promise<void> {
    const result = await socket.request('listScheduledPushes', {});
    setPushes((result as { pushes: ScheduledPushItem[] }).pushes);
  }

  useEffect(() => {
    void loadPushes();
  }, [socket]);

  async function handleSchedule(): Promise<void> {
    if (!targetUserId.trim() || !sendAt || !title.trim()) return;
    const sendAtMs = new Date(sendAt).getTime();
    if (isNaN(sendAtMs) || sendAtMs <= Date.now()) {
      setError('Send-at time must be in the future.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await socket.request('schedulePush', {
        targetUserId: targetUserId.trim(),
        sendAt: sendAtMs,
        title: title.trim(),
        body: body.trim(),
      });
      setTitle('');
      setBody('');
      setSendAt('');
      await loadPushes();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to schedule push');
    } finally {
      setLoading(false);
    }
  }

  async function handleCancel(id: string): Promise<void> {
    setLoading(true);
    try {
      await socket.request('cancelScheduledPush', { id });
      await loadPushes();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to cancel');
    } finally {
      setLoading(false);
    }
  }

  function formatTime(ms: number): string {
    return new Date(ms).toLocaleString();
  }

  const minDatetime = new Date(Date.now() + 60_000).toISOString().slice(0, 16);

  return (
    <PageLayout
      header={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text weight="bold">Scheduled Pushes</Text>
          <a href="/" style={{ textDecoration: 'none' }}>
            <Button variant="secondary" data-id="nav-home">← Home</Button>
          </a>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

        <Card>
          <Text size="xl" weight="bold">Schedule a Push Notification</Text>
          <Text size="sm" style={{ marginTop: 4, marginBottom: 12, opacity: 0.7 }}>
            Push will be delivered at the specified time.
          </Text>

          <Input
            label="Target User ID"
            value={targetUserId}
            onChange={setTargetUserId}
            placeholder="User ID to send to"
          />

          <div style={{ marginBottom: 12 }}>
            <Text size="sm" weight="medium" style={{ marginBottom: 4 }}>Send At</Text>
            <input
              type="datetime-local"
              min={minDatetime}
              value={sendAt}
              onChange={(e) => { setSendAt(e.target.value); }}
              data-id="send-at-input"
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: 6,
                border: '1px solid #ccc',
                fontSize: 14,
                boxSizing: 'border-box',
              }}
            />
          </div>

          <Input
            label="Title"
            value={title}
            onChange={setTitle}
            placeholder="Notification title"
          />
          <Input
            label="Body"
            value={body}
            onChange={setBody}
            placeholder="Notification body (optional)"
          />

          {error && (
            <Text size="sm" style={{ color: 'red', marginBottom: 8 }}>{error}</Text>
          )}

          <Button
            onClick={() => { void handleSchedule(); }}
            disabled={loading || !targetUserId.trim() || !sendAt || !title.trim()}
            data-id="schedule-push-button"
          >
            {loading ? 'Scheduling...' : 'Schedule Push'}
          </Button>
        </Card>

        <Card>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <Text weight="medium">Pending Scheduled Pushes ({pushes.length})</Text>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => { void loadPushes(); }}
              disabled={loading}
              data-id="refresh-pushes"
            >
              Refresh
            </Button>
          </div>

          {pushes.length === 0 && (
            <Text size="sm" style={{ opacity: 0.6 }}>No pending scheduled pushes.</Text>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {pushes.map((push) => (
              <div
                key={push.id}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: 'rgba(0,0,0,0.03)',
                  border: '1px solid rgba(0,0,0,0.07)',
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Text weight="medium" style={{ marginBottom: 2 }}>{push.title}</Text>
                  {push.body && (
                    <Text size="sm" style={{ opacity: 0.7, marginBottom: 4 }}>{push.body}</Text>
                  )}
                  <Text size="sm" style={{ opacity: 0.55 }}>
                    To: {push.targetUserId} · Send at: {formatTime(push.sendAt)}
                  </Text>
                </div>
                <Button
                  size="sm"
                  variant="error"
                  onClick={() => { void handleCancel(push.id); }}
                  disabled={loading}
                  data-id={`cancel-push-${push.id}`}
                  aria-label="Cancel scheduled push"
                >
                  Cancel
                </Button>
              </div>
            ))}
          </div>
        </Card>

      </div>
    </PageLayout>
  );
}
