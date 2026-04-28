import React, { useCallback, useEffect, useState } from 'react';
import { Button, Card, Input, PageLayout, Text, useApp } from 'ugly-app/client';

interface ScheduledPushItem {
  _id: string;
  targetUserId: string;
  sendAt: number;
  title: string;
  body: string;
  status: string;
}

export default function ScheduledPushPage(): React.ReactElement {
  const { socket, userId } = useApp();
  const [pushes, setPushes] = useState<ScheduledPushItem[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [sendAt, setSendAt] = useState('');
  const [targetUserId, setTargetUserId] = useState(userId ?? '');
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const result = await socket.request('listMyScheduledPushes', {});
      setPushes((result as { pushes: ScheduledPushItem[] }).pushes);
    } catch {
      /* ignore */
    }
  }, [socket]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function handleSchedule(): Promise<void> {
    if (!title.trim() || !sendAt) return;
    setLoading(true);
    try {
      await socket.request('schedulePush', {
        targetUserId: targetUserId.trim() || userId,
        sendAt: new Date(sendAt).getTime(),
        title: title.trim(),
        body: body.trim(),
      });
      setTitle('');
      setBody('');
      setSendAt('');
      await refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleCancel(pushId: string): Promise<void> {
    await socket.request('cancelScheduledPush', { pushId });
    await refresh();
  }

  return (
    <PageLayout
      header={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text weight="bold">Scheduled Pushes</Text>
          <a href="/" style={{ textDecoration: 'none' }}>
            <Button variant="secondary">← Home</Button>
          </a>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Card>
          <Text size="xl" weight="bold">Schedule a Push</Text>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
            <Input label="Target User ID" value={targetUserId} onChange={setTargetUserId} placeholder="user ID" />
            <div>
              <label style={{ display: 'block', fontSize: 14, marginBottom: 4 }}>Send At</label>
              <input
                type="datetime-local"
                value={sendAt}
                onChange={(e) => { setSendAt(e.target.value); }}
                style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid #ccc', fontSize: 14 }}
                data-id="scheduled-send-at"
              />
            </div>
            <Input label="Title" value={title} onChange={setTitle} placeholder="Notification title" />
            <Input label="Body" value={body} onChange={setBody} placeholder="Notification body" />
            <Button
              onClick={() => { void handleSchedule(); }}
              disabled={loading || !title.trim() || !sendAt}
              data-id="scheduled-submit"
            >
              {loading ? 'Scheduling...' : 'Schedule Push'}
            </Button>
          </div>
        </Card>

        <Card>
          <Text weight="medium">Pending Scheduled Pushes ({pushes.length})</Text>
          {pushes.length === 0 && (
            <Text size="sm" style={{ marginTop: 8 }}>No pending scheduled pushes.</Text>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
            {pushes.map((push) => (
              <div
                key={push._id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '8px 10px',
                  borderRadius: 6,
                  border: '1px solid #eee',
                }}
              >
                <div style={{ flex: 1 }}>
                  <Text weight="medium">{push.title}</Text>
                  <Text size="sm" style={{ opacity: 0.7 }}>{push.body}</Text>
                  <Text size="sm" style={{ opacity: 0.5 }}>
                    {new Date(push.sendAt).toLocaleString()} → {push.targetUserId}
                  </Text>
                </div>
                <Button
                  size="sm"
                  variant="error"
                  onClick={() => { void handleCancel(push._id); }}
                  data-id={`cancel-${push._id}`}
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
