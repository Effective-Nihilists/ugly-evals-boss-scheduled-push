import React, { useCallback, useEffect, useState } from 'react';
import { Button, Card, Input, PageLayout, Text, useApp } from 'ugly-app/client';

interface ScheduledItem {
  id: string;
  targetUserId: string;
  sendAt: number;
  title: string;
  body: string;
  status: string;
}

function toLocalInputValue(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function ScheduledPushPage(): React.ReactElement {
  const { socket, userId } = useApp();
  const [items, setItems] = useState<ScheduledItem[]>([]);
  const [targetUserId, setTargetUserId] = useState(userId ?? '');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [sendAtLocal, setSendAtLocal] = useState(toLocalInputValue(Date.now() + 5 * 60 * 1000));
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async (): Promise<void> => {
    const res = await socket.request('listMyScheduled', {});
    setItems((res as { items: ScheduledItem[] }).items);
  }, [socket]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function handleCreate(): Promise<void> {
    if (!targetUserId.trim() || !title.trim() || !sendAtLocal) return;
    const ms = new Date(sendAtLocal).getTime();
    if (Number.isNaN(ms)) return;
    setBusy(true);
    try {
      await socket.request('schedulePush', {
        targetUserId: targetUserId.trim(),
        sendAt: ms,
        title: title.trim(),
        body: body.trim(),
      });
      setTitle('');
      setBody('');
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleCancel(id: string): Promise<void> {
    await socket.request('cancelScheduled', { id });
    await refresh();
  }

  return (
    <PageLayout header={<div><a href="/">← Home</a></div>}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Card>
          <Text size="xl" weight="bold">Scheduled Push Notifications</Text>
          <Text size="sm">Schedule a push to be delivered later. A cron task delivers due pushes every minute.</Text>
        </Card>

        <Card>
          <Text weight="medium">Schedule a new push</Text>
          <Input label="Target User ID" value={targetUserId} onChange={setTargetUserId} placeholder="user id" />
          <Input label="Title" value={title} onChange={setTitle} />
          <Input label="Body" value={body} onChange={setBody} />
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 8 }}>
            <span>Send at</span>
            <input
              data-id="scheduled-sendat"
              type="datetime-local"
              value={sendAtLocal}
              onChange={(e) => { setSendAtLocal(e.target.value); }}
              style={{ padding: '8px 12px', borderRadius: 6, border: '1px solid #ccc' }}
            />
          </label>
          <div style={{ marginTop: 8 }}>
            <Button
              data-id="schedule-push"
              onClick={() => { void handleCreate(); }}
              disabled={busy || !targetUserId.trim() || !title.trim()}
            >
              {busy ? 'Scheduling…' : 'Schedule Push'}
            </Button>
          </div>
        </Card>

        <Card>
          <Text weight="medium">Pending ({items.length})</Text>
          {items.length === 0 && <Text size="sm">No pending scheduled pushes.</Text>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
            {items.map((item) => (
              <div
                key={item.id}
                data-id={`scheduled-item-${item.id}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  padding: '8px 10px',
                  borderRadius: 6,
                  border: '1px solid rgba(0,0,0,0.08)',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <Text weight="medium">{item.title}</Text>
                  <Text size="sm">to {item.targetUserId}</Text>
                  <Text size="sm">at {new Date(item.sendAt).toLocaleString()}</Text>
                  {item.body && <Text size="sm">{item.body}</Text>}
                </div>
                <Button
                  data-id={`cancel-scheduled-${item.id}`}
                  variant="error"
                  size="sm"
                  onClick={() => { void handleCancel(item.id); }}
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
