import { Request, Response } from 'express';

interface ConnectedClient {
  res: Response;
  ownerId: string;
}

class SyncBroadcaster {
  private clients: Set<ConnectedClient> = new Set();

  constructor() {
    setInterval(() => {
      for (const client of this.clients) {
        try {
          client.res.write(':heartbeat\n\n');
        } catch {
          this.clients.delete(client);
        }
      }
    }, 25000).unref();
  }

  public handleConnection(req: Request, res: Response): void {
    const ownerId = (req as any).user?.id || 'default';
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no'
    });

    res.write(
      'data: ' +
        JSON.stringify({ type: 'connected', payload: { owner_id: ownerId }, time: new Date().toISOString() }) +
        '\n\n'
    );

    const client: ConnectedClient = { res, ownerId };
    this.clients.add(client);

    req.on('close', () => {
      this.clients.delete(client);
    });
  }

  public broadcast(eventType: string, payload: any): void {
    const msg = 'data: ' + JSON.stringify({ type: eventType, payload, time: new Date().toISOString() }) + '\n\n';
    const targetOwner = payload?.owner_id;
    for (const client of this.clients) {
      if (targetOwner && client.ownerId !== targetOwner && targetOwner !== 'default') {
        continue;
      }
      try {
        client.res.write(msg);
      } catch {
        this.clients.delete(client);
      }
    }
  }

  public getActiveCount(): number {
    return this.clients.size;
  }
}

export const syncBroadcaster = new SyncBroadcaster();
