/**
 * Migration index. Payload runs these itself on init in production, because the
 * adapter is given `prodMigrations` in payload.config.ts. Regenerate after any
 * schema change:
 *
 *   npm run migrate:create <name>
 *
 * then check the import and the entry below. The generator rewrites this file,
 * dropping this comment and adding semicolons, so put it back when it does.
 */
import * as migration_20260821_183527_initial from './20260821_183527_initial'
import * as migration_20260824_142002_drop_sections from './20260824_142002_drop_sections'
import * as migration_20261028_153701_picks_playlist from './20261028_153701_picks_playlist'
import * as migration_20261029_002118_drop_playlist_blurb_and_cover from './20261029_002118_drop_playlist_blurb_and_cover'
import * as migration_20261107_001130_add_youtube_pick from './20261107_001130_add_youtube_pick'
import * as migration_20261116_184119_add_slug_lock from './20261116_184119_add_slug_lock'
import * as migration_20261214_204812_add_album_list from './20261214_204812_add_album_list'
import * as migration_20261223_161622_aoty_list_details from './20261223_161622_aoty_list_details'

export const migrations = [
  {
    up: migration_20260821_183527_initial.up,
    down: migration_20260821_183527_initial.down,
    name: '20260821_183527_initial',
  },
  {
    up: migration_20260824_142002_drop_sections.up,
    down: migration_20260824_142002_drop_sections.down,
    name: '20260824_142002_drop_sections',
  },
  {
    up: migration_20261028_153701_picks_playlist.up,
    down: migration_20261028_153701_picks_playlist.down,
    name: '20261028_153701_picks_playlist',
  },
  {
    up: migration_20261029_002118_drop_playlist_blurb_and_cover.up,
    down: migration_20261029_002118_drop_playlist_blurb_and_cover.down,
    name: '20261029_002118_drop_playlist_blurb_and_cover',
  },
  {
    up: migration_20261107_001130_add_youtube_pick.up,
    down: migration_20261107_001130_add_youtube_pick.down,
    name: '20261107_001130_add_youtube_pick',
  },
  {
    up: migration_20261116_184119_add_slug_lock.up,
    down: migration_20261116_184119_add_slug_lock.down,
    name: '20261116_184119_add_slug_lock',
  },
  {
    up: migration_20261214_204812_add_album_list.up,
    down: migration_20261214_204812_add_album_list.down,
    name: '20261214_204812_add_album_list',
  },
  {
    up: migration_20261223_161622_aoty_list_details.up,
    down: migration_20261223_161622_aoty_list_details.down,
    name: '20261223_161622_aoty_list_details',
  },
]
