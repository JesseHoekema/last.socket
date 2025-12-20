# last.socket 
A little messy Last.FM websocket that is simple, fast, secure, open-source and easy to use. And all this for free!

## How to use?
The default port of the server is: 8080. U can use the [hosted version](#hosted-version) or self host it.

## Endpoints
### Api endpoints:
- /api/{lastfm_username}

### Websocket:

**1. Connect**

* Open a WebSocket connection to the server (e.g., `ws://localhost:8080`).
* **Server Response:**

  ```json
  {
    "type": "connected",
    "message": "Connected"
  }
  ```

**2. Set Last.fm Username**

* Send a message to register the Last.fm username:

  ```json
  {
    "type": "set_username",
    "username": "YOUR_LASTFM_USERNAME"
  }
  ```
* **Server Response:**

  ```json
  {
    "type": "username_set",
    "username": "YOUR_LASTFM_USERNAME"
  }
  ```

**3. Track Updates**

* After setting the username, the server will send a `track_update` whenever the user plays a new track:

  ```json
  {
    "type": "track_update",
    "data": {
      "name": "Track Name",
      "artist": "Artist Name",
      "album": "Album Name",
      "image": "Album Image URL",
      "url": "Last.fm Track URL",
      "nowplaying": true
    }
  }
  ```


**4. Errors**

* If the client sends a malformed message:

  ```json
  {
    "type": "error",
    "message": "Invalid message format"
  }
  ```


**5. Heartbeat**

* The server automatically pings the client every 30 seconds to keep the connection alive.

## Hosted Version
U can find the hosted version at: https://lastfm.jessehoekema.com this includes the websocket and api endpoints
