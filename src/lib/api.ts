import http from 'http';
import { parse } from 'url';
import fetch from 'node-fetch';

async function getNowPlaying(username: string): Promise<any> {
  try {
    // im not dumb and i know this api key shouldnt be here but idc cuz yes
    const LASTFM_API_KEY = 'c1797de6bf0b7e401b623118120cd9e1';
    const LASTFM_API_URL = 'https://ws.audioscrobbler.com/2.0/';
    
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

export async function handleApiRequest(req: http.IncomingMessage, res: http.ServerResponse) {
  const parsedUrl = parse(req.url || '', true);
  const path = parsedUrl.pathname;

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  const apiMatch = path?.match(/^\/api\/([^/]+)$/);
  if (apiMatch && req.method === 'GET') {
    const username = decodeURIComponent(apiMatch[1] || '');
    
    try {
      const track = await getNowPlaying(username);
      
      if (track) {
        res.writeHead(200);
        res.end(JSON.stringify({
          success: true,
          data: track
        }));
      } else {
        res.writeHead(404);
        res.end(JSON.stringify({
          success: false,
          error: 'no track found or no user found :('
        }));
      }
    } catch (error) {
      res.writeHead(500);
      res.end(JSON.stringify({
        success: false,
        error: 'internal server error :('
      }));
    }
    return;
  }
  res.writeHead(404);
  res.end(JSON.stringify({
    success: false,
    error: 'route not found :('
  }));
}