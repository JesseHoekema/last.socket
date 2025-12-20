import WebSocket, { WebSocketServer } from 'ws';
import fetch from 'node-fetch';
import http from 'http';

// im not dumb and i know this api key shouldnt be here but idc cuz yes
const LASTFM_API_KEY = 'c1797de6bf0b7e401b623118120cd9e1'; 
const LASTFM_API_URL = 'https://ws.audioscrobbler.com/2.0/';

interface LastFmTrack {
  name: string;
  artist: string;
  album: string;
  image: string;
  url: string;
  nowplaying?: boolean;
}

interface ClientConnection {
  ws: WebSocket;
  username: string;
  lastTrack: string | null;
  interval: NodeJS.Timeout | null;
}

const clients = new Map<WebSocket, ClientConnection>();

async function getNowPlaying(username: string): Promise<LastFmTrack | null> {
  try {
    const url = `${LASTFM_API_URL}?method=user.getrecenttracks&user=${username}&api_key=${LASTFM_API_KEY}&format=json&limit=1`;
    const response = await fetch(url);
    const data: any = await response.json();

    if (data.error) {
      throw new Error(data.message);
    }

    const tracks = data.recenttracks?.track;
    if (!tracks || tracks.length === 0) {
      return null;
    }

    const track = Array.isArray(tracks) ? tracks[0] : tracks;
    
    const isNowPlaying = track['@attr']?.nowplaying === 'true';

    return {
      name: track.name,
      artist: track.artist['#text'] || track.artist,
      album: track.album['#text'] || track.album || '',
      image: track.image?.[3]?.['#text'] || '',
      url: track.url,
      nowplaying: isNowPlaying
    };
  } catch (error) {
    return null;
  }
}

function startPolling(client: ClientConnection) {
  if (client.interval) {
    clearInterval(client.interval);
  }

  client.interval = setInterval(async () => {
    if (client.ws.readyState !== WebSocket.OPEN) {
      return;
    }

    const track = await getNowPlaying(client.username);
    
    if (!track) {
      return;
    }

    const trackId = `${track.artist}-${track.name}-${track.nowplaying}`;

    if (trackId !== client.lastTrack) {
      client.lastTrack = trackId;
      client.ws.send(JSON.stringify({
        type: 'track_update',
        data: track
      }));
    }
  }, 1000);
}

export function createWebSocketServer(server: http.Server): WebSocketServer {
  const wss = new WebSocketServer({ server });

  wss.on('connection', (ws: WebSocket) => {
    const client: ClientConnection = {
      ws,
      username: '',
      lastTrack: null,
      interval: null
    };

    clients.set(ws, client);

    ws.send(JSON.stringify({
      type: 'connected',
      message: 'Connected'
    }));

    ws.on('message', async (message: string) => {
      try {
        const data = JSON.parse(message.toString());

        if (data.type === 'set_username' && data.username) {
          client.username = data.username;

          ws.send(JSON.stringify({
            type: 'username_set',
            username: data.username
          }));

          startPolling(client);

          const track = await getNowPlaying(client.username);
          if (track) {
            const trackId = `${track.artist}-${track.name}-${track.nowplaying}`;
            client.lastTrack = trackId;
            ws.send(JSON.stringify({
              type: 'track_update',
              data: track
            }));
          }
        }
      } catch (error) {
        ws.send(JSON.stringify({
          type: 'error',
          message: 'Invalid message format'
        }));
      }
    });

    const pingInterval = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.ping();
      }
    }, 30000);

    ws.on('close', () => {
      const client = clients.get(ws);
      if (client?.interval) {
        clearInterval(client.interval);
      }
      clearInterval(pingInterval);
      clients.delete(ws);
    });

    ws.on('error', () => {
      console.log('Oops! WebSocket error occurred');
    });
  });

  return wss;
}

export function cleanup() {
  clients.forEach((client) => {
    if (client.interval) {
      clearInterval(client.interval);
    }
  });
}