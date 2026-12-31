# Documentation

## Index

- [Configuration](#configuration)
  - [Structure](#structure)
  - [Icons](#icons)
- [Navigation](#navigation)

## Configuration

The config is a TOML file at `config/config.toml` (see [config.example.toml](./config.example.toml) for a full template). It is read fresh on every request — edit it and reload the page, no restart needed.

### Structure

```toml
title = "My Home Lab"          # browser page title (optional)

[[categories]]
	name = "Media"              # category name; also drives the automatic icon
	[[categories.services]]
		name = "Plex"           # service name (shown as the XMB entry)
		url = "https://plex.example.com"   # where the entry opens
		icon = "plex"           # Simple Icons slug or "xmb:..." (see below)
		description = "Media server"       # sub-text under the name (optional)
```

Categories appear left to right across the XMB cross; services stack inside their category. The indentation in the example files is cosmetic — TOML ignores leading whitespace.

### Icons

Services can show a logo from [Simple Icons](https://simpleicons.org): put the slug in the `icon` field (`icon = "plex"`, `icon = "homeassistant"`). The logo is fetched, shaded into the PS3's glossy style and tinted to match the background. An empty or missing `icon` gets a default PS3 icon.

Alternatively, `icon = "xmb:<name>"` uses one of the PS3's own system icons. `<name>` is shorthand for `icon_<name>.png` — e.g. `icon = "xmb:music"` loads `icon_music.png`. The name may contain letters, digits and underscores; anything else falls back to the default icon.

Every usable system icon:

| Name | Icon | Name | Icon | Name | Icon |
| --- | --- | --- | --- | --- | --- |
| `accessory` | <img src="./public/assets/icons/system/icon_accessory.png" width="64" alt="accessory"> | `mbox` | <img src="./public/assets/icons/system/icon_mbox.png" width="64" alt="mbox"> | `remoteplay_setting` | <img src="./public/assets/icons/system/icon_remoteplay_setting.png" width="64" alt="remoteplay_setting"> |
| `accountmanage` | <img src="./public/assets/icons/system/icon_accountmanage.png" width="64" alt="accountmanage"> | `mediaserver_search` | <img src="./public/assets/icons/system/icon_mediaserver_search.png" width="64" alt="mediaserver_search"> | `savedata` | <img src="./public/assets/icons/system/icon_savedata.png" width="64" alt="savedata"> |
| `addfriend` | <img src="./public/assets/icons/system/icon_addfriend.png" width="64" alt="addfriend"> | `music` | <img src="./public/assets/icons/system/icon_music.png" width="64" alt="music"> | `savedata_minis` | <img src="./public/assets/icons/system/icon_savedata_minis.png" width="64" alt="savedata_minis"> |
| `bdvd_setting` | <img src="./public/assets/icons/system/icon_bdvd_setting.png" width="64" alt="bdvd_setting"> | `music_album_default` | <img src="./public/assets/icons/system/icon_music_album_default.png" width="64" alt="music_album_default"> | `security_setting` | <img src="./public/assets/icons/system/icon_security_setting.png" width="64" alt="security_setting"> |
| `blocklist` | <img src="./public/assets/icons/system/icon_blocklist.png" width="64" alt="blocklist"> | `music_setting` | <img src="./public/assets/icons/system/icon_music_setting.png" width="64" alt="music_setting"> | `setting` | <img src="./public/assets/icons/system/icon_setting.png" width="64" alt="setting"> |
| `browser` | <img src="./public/assets/icons/system/icon_browser.png" width="64" alt="browser"> | `network` | <img src="./public/assets/icons/system/icon_network.png" width="64" alt="network"> | `setting_item` | <img src="./public/assets/icons/system/icon_setting_item.png" width="64" alt="setting_item"> |
| `chat` | <img src="./public/assets/icons/system/icon_chat.png" width="64" alt="chat"> | `network_setting` | <img src="./public/assets/icons/system/icon_network_setting.png" width="64" alt="network_setting"> | `sound_setting` | <img src="./public/assets/icons/system/icon_sound_setting.png" width="64" alt="sound_setting"> |
| `chatroom_text` | <img src="./public/assets/icons/system/icon_chatroom_text.png" width="64" alt="chatroom_text"> | `newuser` | <img src="./public/assets/icons/system/icon_newuser.png" width="64" alt="newuser"> | `system_setting` | <img src="./public/assets/icons/system/icon_system_setting.png" width="64" alt="system_setting"> |
| `chat_setting` | <img src="./public/assets/icons/system/icon_chat_setting.png" width="64" alt="chat_setting"> | `onlinemanual` | <img src="./public/assets/icons/system/icon_onlinemanual.png" width="64" alt="onlinemanual"> | `theme_setting` | <img src="./public/assets/icons/system/icon_theme_setting.png" width="64" alt="theme_setting"> |
| `datetime_setting` | <img src="./public/assets/icons/system/icon_datetime_setting.png" width="64" alt="datetime_setting"> | `photo` | <img src="./public/assets/icons/system/icon_photo.png" width="64" alt="photo"> | `trophy` | <img src="./public/assets/icons/system/icon_trophy.png" width="64" alt="trophy"> |
| `display_setting` | <img src="./public/assets/icons/system/icon_display_setting.png" width="64" alt="display_setting"> | `photo_album_default` | <img src="./public/assets/icons/system/icon_photo_album_default.png" width="64" alt="photo_album_default"> | `tv` | <img src="./public/assets/icons/system/icon_tv.png" width="64" alt="tv"> |
| `download` | <img src="./public/assets/icons/system/icon_download.png" width="64" alt="download"> | `playermet` | <img src="./public/assets/icons/system/icon_playermet.png" width="64" alt="playermet"> | `update` | <img src="./public/assets/icons/system/icon_update.png" width="64" alt="update"> |
| `friend` | <img src="./public/assets/icons/system/icon_friend.png" width="64" alt="friend"> | `playlist` | <img src="./public/assets/icons/system/icon_playlist.png" width="64" alt="playlist"> | `user` | <img src="./public/assets/icons/system/icon_user.png" width="64" alt="user"> |
| `game` | <img src="./public/assets/icons/system/icon_game.png" width="64" alt="game"> | `playlist_add` | <img src="./public/assets/icons/system/icon_playlist_add.png" width="64" alt="playlist_add"> | `video` | <img src="./public/assets/icons/system/icon_video.png" width="64" alt="video"> |
| `game_album_default` | <img src="./public/assets/icons/system/icon_game_album_default.png" width="64" alt="game_album_default"> | `poweroff` | <img src="./public/assets/icons/system/icon_poweroff.png" width="64" alt="poweroff"> | `video_album_default` | <img src="./public/assets/icons/system/icon_video_album_default.png" width="64" alt="video_album_default"> |
| `gamedata` | <img src="./public/assets/icons/system/icon_gamedata.png" width="64" alt="gamedata"> | `powersave_setting` | <img src="./public/assets/icons/system/icon_powersave_setting.png" width="64" alt="powersave_setting"> | `video_upload` | <img src="./public/assets/icons/system/icon_video_upload.png" width="64" alt="video_upload"> |
| `game_setting` | <img src="./public/assets/icons/system/icon_game_setting.png" width="64" alt="game_setting"> | `printer_setting` | <img src="./public/assets/icons/system/icon_printer_setting.png" width="64" alt="printer_setting"> | `vmc` | <img src="./public/assets/icons/system/icon_vmc.png" width="64" alt="vmc"> |
| `inet_search` | <img src="./public/assets/icons/system/icon_inet_search.png" width="64" alt="inet_search"> | `remoteplay` | <img src="./public/assets/icons/system/icon_remoteplay.png" width="64" alt="remoteplay"> | | |

Categories don't use Simple Icons — they take a PS3 system icon matched from their name automatically (media/video/movie/tv, music/audio, photo/image, game/play, network/vpn/dns, home/iot, monitor/metrics, secur/auth, dev/code/git, stor/file/backup, productiv/doc/wiki, friend/social; anything else gets `tex_sysconf.png`). A category's `icon` field overrides the match with a bare system filename (`icon = "icon_network.png"`), or a `url:` / `cust:` picture like MaXMB's custom section pictures.

## Navigation

The XMB cross works with keyboard, mouse, or a gamepad. Left/right moves between categories (the top row) and items within the selected column; up/down scrolls the services. Opening a service launches its URL in a new browser tab.

| Action | Keyboard | Mouse | Gamepad |
| --- | --- | --- | --- |
| Move up / down / left / right | Arrow keys or WASD (hold to keep moving) | Scroll wheel — Shift+wheel for left/right | D-pad or left stick |
| Open the selected entry | Enter or X | Click the entry | ✕ Cross |
| Back / previous column | Esc or Backspace | — | ○ Circle |
| Jump to a category | ← / → | Click its icon | ← / → |
| Hide the HUD (background only) | F10 (press again to bring it back) | — | — |
| Screenshot | F12 | — | R3 |

A standard gamepad (DualShock 4, DualSense, Xbox) works out of the box via the Web Gamepad API. To customize the bindings, edit the `DEFAULT_BINDS` table in `public/js/keybinds.js`.
