import React, { useEffect, useState } from 'react';
import { Button, Card, Input, PageLayout, useApp } from 'ugly-app/client';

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
  const [targetUserId, setTargetUserId] = useState(userId ?? '');
  const [sendAt, setSendAt] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadPushes() {
    try {
      const result = await socket.request('listScheduledPushes', {});
      setPushes((result as { pushes: ScheduledPushItem[] }).pushes);
    } catch (err) {
      console.error('Failed to load scheduled pushes', err);
    }
  }

  useEffect(() => {
    void loadPushes();
  }, []);

  async function handleSchedule() {
    if (!targetUserId.trim() || !title.trim() || !sendAt) return;
    const sendAtMs = new Date(sendAt).getTime();
    if (Number.isNaN(sendAtMs) || sendAtMs <= Date.now()) {
      setError('Please choose a future date/time');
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
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleCancel(pushId: string) {
    try {
      await socket.request('cancelScheduledPush', { pushId });
      await loadPushes();
    } catch (err) {
      console.error('Failed to cancel push', err);
    }
  }

  function fmtDate(ts: number): string {
    return new Date(ts).toLocaleString();
  }

  return (
    <PageLayout
      header={
        <div>
          <a href="/">← Home</a>
        </div>
      }
    >
      <div>
        <h1>Scheduled Push Notifications</h1>

        <Card>
          <h2>Schedule New Push</h2>
          <Input
            label="Target User ID"
            value={targetUserId}
            onChange={setTargetUserId}
            placeholder="user ID to send to"
          />
          <Input
            label="Send At"
            value={sendAt}
            onChange={setSendAt}
          />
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
            placeholder="Notification body"
          />
          {error && <div style={{ color: 'red', marginTop: 8 }}>{error}</div>}
          <Button
            data-id="schedule-push-submit"
            onClick={() => { void handleSchedule(); }}
            disabled={loading || !targetUserId.trim() || !title.trim() || !sendAt}
          >
            {loading ? 'Scheduling...' : 'Schedule Push'}
          </Button>
        </Card>

        <Card>
          <h2>Pending Pushes</h2>
          {pushes.length === 0 ? (
            <p style={{ opacity: 0.7 }}>No pending scheduled pushes.</p>
          ) : (
            <div>
              {pushes.map((push) => (
                <div
                  key={push.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 0',
                    borderBottom: '1px solid rgba(0,0,0,0.1)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{push.title}</div>
                    <div style={{ fontSize: '0.85em', opacity: 0.7 }}>
                      To: {push.targetUserId} · {fmtDate(push.sendAt)}
                    </div>
                    {push.body && (
                      <div style={{ fontSize: '0.85em', opacity: 0.7 }}>{push.body}</div>
                    )}
                  </div>
                  <Button
                    data-id={`cancel-push-${push.id}`}
                    onClick={() => { void handleCancel(push.id); }}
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
