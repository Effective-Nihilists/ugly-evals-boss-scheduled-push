import React, { useCallback, useEffect, useState } from 'react';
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
  const [targetUserId, setTargetUserId] = useState(userId ?? '');
  const [sendAt, setSendAt] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPushes = useCallback(async (): Promise<void> => {
    const result = await socket.request('listScheduledPushes', {});
    setPushes((result as { pushes: ScheduledPushItem[] }).pushes);
  }, [socket]);

  useEffect(() => {
    void loadPushes();
  }, [loadPushes]);

  async function handleSchedule(): Promise<void> {
    if (!title.trim() || !sendAt) return;
    setLoading(true);
    setError(null);
    try {
      const sendAtMs = new Date(sendAt).getTime();
      if (isNaN(sendAtMs) || sendAtMs <= Date.now()) {
        setError('Send-at time must be in the future.');
        return;
      }
      await socket.request('schedulePush', {
        targetUserId: targetUserId.trim() || (userId ?? ''),
        sendAt: sendAtMs,
        title: title.trim(),
        body: body.trim(),
      });
      setTitle('');
      setBody('');
      setSendAt('');
      await loadPushes();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to schedule push.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCancel(pushId: string): Promise<void> {
    await socket.request('cancelScheduledPush', { pushId });
    await loadPushes();
  }

  return (
    <PageLayout header={<Text weight="bold">Scheduled Push Notifications</Text>}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

        <Card>
          <Text size="xl" weight="bold">Schedule a Push</Text>
          <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Input
              label="Target User ID"
              value={targetUserId}
              onChange={setTargetUserId}
              placeholder="User ID to notify"
              data-id="target-user-id"
            />
            <div>
              <Text size="sm" style={{ marginBottom: 4 }}>Send At</Text>
              <input
                type="datetime-local"
                value={sendAt}
                onChange={(e) => { setSendAt(e.target.value); }}
                data-id="send-at"
                style={{
                  padding: '8px 12px',
                  borderRadius: 6,
                  border: '1px solid #ccc',
                  fontSize: 14,
                  width: '100%',
                  boxSizing: 'border-box',
                }}
              />
            </div>
            <Input
              label="Title"
              value={title}
              onChange={setTitle}
              placeholder="Notification title"
              data-id="push-title"
            />
            <Input
              label="Body"
              value={body}
              onChange={setBody}
              placeholder="Notification body"
              data-id="push-body"
            />
            {error && (
              <Text size="sm" style={{ color: 'red' }}>{error}</Text>
            )}
            <Button
              onClick={() => { void handleSchedule(); }}
              disabled={loading || !title.trim() || !sendAt}
              data-id="schedule-push"
            >
              {loading ? 'Scheduling…' : 'Schedule Push'}
            </Button>
          </div>
        </Card>

        <Card>
          <Text weight="medium">Pending Scheduled Pushes ({pushes.length})</Text>
          {pushes.length === 0 ? (
            <Text size="sm" style={{ marginTop: 8 }}>No pending pushes.</Text>
          ) : (
            <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {pushes.map((push) => (
                <div
                  key={push.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: 6,
                    background: 'rgba(0,0,0,0.04)',
                    gap: 12,
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Text weight="medium">{push.title}</Text>
                    {push.body && <Text size="sm">{push.body}</Text>}
                    <Text size="sm" style={{ opacity: 0.6 }}>
                      To: {push.targetUserId} · {new Date(push.sendAt).toLocaleString()}
                    </Text>
                  </div>
                  <Button
                    size="sm"
                    variant="error"
                    onClick={() => { void handleCancel(push.id); }}
                    data-id="cancel-push"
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
