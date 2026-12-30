# HomeXMB

A self-hosted dashboard for homelab services, drawn as a PS3 XMB cross, based on [MaXMB](https://github.com/MaxiBono/MaXMB).

![HomeXMB](./_static/screencast.gif)

> [!NOTE]
> This project is fully managed by generative AI, as a test of local models' capabilities.

## Deploy

With the [docker-compose.yml](./docker-compose.yml): `docker compose up -d`, then open http://localhost:8000. Your config goes in `./config/config.toml`.

Optional: Drop a firmware 4.93 `lines.qrc` into `public/assets/wave/` (getting the file: [MaXMB Manual](https://github.com/MaxiBono/MaXMB/blob/main/MaXMB%20Manual.pdf)). It contains the original PS3 XMB wave.

## Configuration

See [config.example.toml](./config.example.toml). Copy it to `config/config.toml` and edit. One category with one service:

```toml
title = "My Home Lab"

[[categories]]
	name = "Media"

	[[categories.services]]
		name = "Plex"
		url = "https://plex.example.com"
		icon = "plex"
		description = "Media server"
```

Categories get a PS3 system icon automatically, matched by name: media/video/movie/tv, music/audio, photo/image, game/play, network/vpn/dns, home/iot, monitor/metrics, secur/auth, dev/code/git, stor/file/backup, productiv/doc/wiki, friend/social. Anything else gets the system-settings icon; a category's `icon` overrides the match.

## Development

```bash
docker compose -f docker-compose.dev.yml up --build
```

Hot-reloading dev environment at http://localhost:8000, serving `config.example.toml`.

## License

This project's own code is [CC0 1.0](./LICENSE), but it does not cover:

- **[MaXMB](https://github.com/MaxiBono/MaXMB)**: the XMB frontend this project derives from. MIT.
- **[moyou](https://github.com/sagemono/moyou)**: the Original wave engine in `public/js/ps3wave/` is a port of it. MIT.
- **XMB**: no firmware or binary files are included. The bundled system icons, sounds, backgrounds and the PS3's Rodin font **are** included, and they are Sony Interactive Entertainment's property. They are included for personal, non-commercial use only.

**Disclaimer:** not affiliated with or endorsed by Sony. Everything is provided "as is", without warranty of any kind. You are responsible for your use of the third-party materials above.