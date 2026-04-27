import React, { useCallback, useEffect, useState } from 'react';
import { Button, Card, Input, PageLayout, useApp } from 'ugly-app/client';

interface ScheduledPushItem {
  _id: string;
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
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [targetUserId, setTargetUserId] = useState(userId ?? '');
  const [sendAt, setSendAt] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  const fetchPushes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await socket.request('listMyScheduledPushes', {});
      setPushes((result as { pushes: ScheduledPushItem[] }).pushes);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load scheduled pushes');
    } finally {
      setLoading(false);
    }
  }, [socket]);

  useEffect(() => {
    void fetchPushes();
  }, [fetchPushes]);

  async function handleSchedule() {
    if (!targetUserId.trim() || !sendAt || !title.trim()) return;
    const sendAtMs = new Date(sendAt).getTime();
    if (isNaN(sendAtMs) || sendAtMs <= Date.now()) {
      setError('Send time must be in the future');
      return;
    }
    setSubmitting(true);
    setError(null);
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
      await fetchPushes();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to schedule push');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel(pushId: string) {
    try {
      await socket.request('cancelScheduledPush', { pushId });
      await fetchPushes();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to cancel push');
    }
  }

  function formatTime(ms: number): string {
    return new Date(ms).toLocaleString();
  }

  return (
    <PageLayout>
      <div style={{ maxWidth: 600, margin: '0 auto', padding: 16 }}>
        <h1>Scheduled Push Notifications</h1>

        <Card>
          <h2>Schedule a Push</h2>
          <Input
            label="Target User ID"
            value={targetUserId}
            onChange={setTargetUserId}
            placeholder="user ID to notify"
            data-id="scheduled-push-target"
          />
          <Input
            label="Send At"
            value={sendAt}
            onChange={setSendAt}
            placeholder="datetime-local"
            data-id="scheduled-push-send-at"
          />
          <div style={{ fontSize: '0.8em', opacity: 0.6, marginBottom: 8 }}>
            Enter date/time in your local timezone (e.g. 2026-04-27T15:30)
          </div>
          <Input
            label="Title"
            value={title}
            onChange={setTitle}
            placeholder="Notification title"
            data-id="scheduled-push-title"
          />
          <Input
            label="Body"
            value={body}
            onChange={setBody}
            placeholder="Notification body"
            data-id="scheduled-push-body"
          />
          {error && (
            <div style={{ color: 'red', marginBottom: 8, fontSize: '0.9em' }}>{error}</div>
          )}
          <Button
            onClick={() => { void handleSchedule(); }}
            disabled={submitting || !targetUserId.trim() || !sendAt || !title.trim()}
            data-id="scheduled-push-submit"
          >
            {submitting ? 'Scheduling...' : 'Schedule Push'}
          </Button>
        </Card>

        <Card>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <h2 style={{ margin: 0 }}>Pending Scheduled Pushes</h2>
            <Button onClick={() => { void fetchPushes(); }} disabled={loading} data-id="scheduled-push-refresh">
              {loading ? 'Loading...' : 'Refresh'}
            </Button>
          </div>

          {pushes.length === 0 ? (
            <div style={{ opacity: 0.6 }}>No pending scheduled pushes.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {pushes.map((push) => (
                <div
                  key={push._id}
                  style={{
                    border: '1px solid rgba(128,128,128,0.3)',
                    borderRadius: 8,
                    padding: 12,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 12,
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600 }}>{push.title}</div>
                    {push.body && (
                      <div style={{ opacity: 0.7, fontSize: '0.9em', marginTop: 2 }}>{push.body}</div>
                    )}
                    <div style={{ fontSize: '0.8em', opacity: 0.5, marginTop: 4 }}>
                      To: {push.targetUserId} · Send at: {formatTime(push.sendAt)}
                    </div>
                  </div>
                  <Button
                    onClick={() => { void handleCancel(push._id); }}
                    data-id={`cancel-push-${push._id}`}
                    aria-label="Cancel scheduled push"
                  >
                    Cancel
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </PageLayout>
  );
}
