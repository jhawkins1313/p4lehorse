import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

// The generator leaves ON DELETE off a column added to an existing table, though
// the schema asks for it. Without it, deleting a genre or an image that a list
// points at fails outright instead of clearing the field.
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`posts_list_sections_entries\` ADD \`interview_id\` integer REFERENCES posts(id) ON DELETE set null;`)
  await db.run(sql`ALTER TABLE \`posts_list_sections_entries\` ADD \`label\` text;`)
  await db.run(sql`ALTER TABLE \`posts_list_sections_entries\` ADD \`release_date\` text;`)
  await db.run(sql`ALTER TABLE \`posts_list_sections_entries\` ADD \`date_line\` text;`)
  await db.run(sql`ALTER TABLE \`posts_list_sections_entries\` ADD \`genre_id\` integer REFERENCES genres(id) ON DELETE set null;`)
  await db.run(sql`ALTER TABLE \`posts_list_sections_entries\` ADD \`genre_text\` text;`)
  await db.run(sql`ALTER TABLE \`posts_list_sections_entries\` ADD \`spotify_url\` text;`)
  await db.run(sql`ALTER TABLE \`posts_list_sections_entries\` ADD \`anchor\` text;`)
  await db.run(sql`CREATE INDEX \`posts_list_sections_entries_interview_idx\` ON \`posts_list_sections_entries\` (\`interview_id\`);`)
  await db.run(sql`CREATE INDEX \`posts_list_sections_entries_genre_idx\` ON \`posts_list_sections_entries\` (\`genre_id\`);`)
  await db.run(sql`ALTER TABLE \`posts_list_sections\` ADD \`unranked\` integer DEFAULT false;`)
  await db.run(sql`ALTER TABLE \`posts\` ADD \`list_outro\` text;`)
  await db.run(sql`ALTER TABLE \`posts\` ADD \`seo_title\` text;`)
  await db.run(sql`ALTER TABLE \`posts\` ADD \`seo_description\` text;`)
  await db.run(sql`ALTER TABLE \`posts\` ADD \`seo_image_id\` integer REFERENCES media(id) ON DELETE set null;`)
  await db.run(sql`CREATE INDEX \`posts_seo_seo_image_idx\` ON \`posts\` (\`seo_image_id\`);`)
  await db.run(sql`ALTER TABLE \`_posts_v_version_list_sections_entries\` ADD \`interview_id\` integer REFERENCES posts(id) ON DELETE set null;`)
  await db.run(sql`ALTER TABLE \`_posts_v_version_list_sections_entries\` ADD \`label\` text;`)
  await db.run(sql`ALTER TABLE \`_posts_v_version_list_sections_entries\` ADD \`release_date\` text;`)
  await db.run(sql`ALTER TABLE \`_posts_v_version_list_sections_entries\` ADD \`date_line\` text;`)
  await db.run(sql`ALTER TABLE \`_posts_v_version_list_sections_entries\` ADD \`genre_id\` integer REFERENCES genres(id) ON DELETE set null;`)
  await db.run(sql`ALTER TABLE \`_posts_v_version_list_sections_entries\` ADD \`genre_text\` text;`)
  await db.run(sql`ALTER TABLE \`_posts_v_version_list_sections_entries\` ADD \`spotify_url\` text;`)
  await db.run(sql`ALTER TABLE \`_posts_v_version_list_sections_entries\` ADD \`anchor\` text;`)
  await db.run(sql`CREATE INDEX \`_posts_v_version_list_sections_entries_interview_idx\` ON \`_posts_v_version_list_sections_entries\` (\`interview_id\`);`)
  await db.run(sql`CREATE INDEX \`_posts_v_version_list_sections_entries_genre_idx\` ON \`_posts_v_version_list_sections_entries\` (\`genre_id\`);`)
  await db.run(sql`ALTER TABLE \`_posts_v_version_list_sections\` ADD \`unranked\` integer DEFAULT false;`)
  await db.run(sql`ALTER TABLE \`_posts_v\` ADD \`version_list_outro\` text;`)
  await db.run(sql`ALTER TABLE \`_posts_v\` ADD \`version_seo_title\` text;`)
  await db.run(sql`ALTER TABLE \`_posts_v\` ADD \`version_seo_description\` text;`)
  await db.run(sql`ALTER TABLE \`_posts_v\` ADD \`version_seo_image_id\` integer REFERENCES media(id) ON DELETE set null;`)
  await db.run(sql`CREATE INDEX \`_posts_v_version_seo_version_seo_image_idx\` ON \`_posts_v\` (\`version_seo_image_id\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_posts_list_sections_entries\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` text NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`review_id\` integer,
  	\`blurb\` text,
  	\`album_title\` text,
  	\`artist_name\` text,
  	\`cover_id\` integer,
  	\`platform\` text DEFAULT 'bandcamp',
  	\`album_id\` text,
  	\`track_id\` text,
  	\`url\` text,
  	\`youtube_url\` text,
  	FOREIGN KEY (\`review_id\`) REFERENCES \`posts\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`cover_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`posts_list_sections\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new_posts_list_sections_entries\`("_order", "_parent_id", "id", "review_id", "blurb", "album_title", "artist_name", "cover_id", "platform", "album_id", "track_id", "url", "youtube_url") SELECT "_order", "_parent_id", "id", "review_id", "blurb", "album_title", "artist_name", "cover_id", "platform", "album_id", "track_id", "url", "youtube_url" FROM \`posts_list_sections_entries\`;`)
  await db.run(sql`DROP TABLE \`posts_list_sections_entries\`;`)
  await db.run(sql`ALTER TABLE \`__new_posts_list_sections_entries\` RENAME TO \`posts_list_sections_entries\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`posts_list_sections_entries_order_idx\` ON \`posts_list_sections_entries\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`posts_list_sections_entries_parent_id_idx\` ON \`posts_list_sections_entries\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`posts_list_sections_entries_review_idx\` ON \`posts_list_sections_entries\` (\`review_id\`);`)
  await db.run(sql`CREATE INDEX \`posts_list_sections_entries_cover_idx\` ON \`posts_list_sections_entries\` (\`cover_id\`);`)
  await db.run(sql`CREATE TABLE \`__new_posts\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`title\` text,
  	\`slug\` text,
  	\`slug_lock\` integer DEFAULT false,
  	\`excerpt\` text,
  	\`content\` text,
  	\`list_order\` text DEFAULT 'countdown',
  	\`list_recap\` integer DEFAULT true,
  	\`artist_id\` integer,
  	\`album_title\` text,
  	\`release_date\` text,
  	\`label\` text,
  	\`cover_art_id\` integer,
  	\`bandcamp_platform\` text DEFAULT 'bandcamp',
  	\`bandcamp_album_id\` text,
  	\`bandcamp_track_id\` text,
  	\`bandcamp_youtube_url\` text,
  	\`bandcamp_url\` text,
  	\`bandcamp_quote\` text,
  	\`format\` text DEFAULT 'review',
  	\`author_id\` integer,
  	\`published_at\` text,
  	\`featured\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`_status\` text DEFAULT 'draft',
  	FOREIGN KEY (\`artist_id\`) REFERENCES \`artists\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`cover_art_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`author_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new_posts\`("id", "title", "slug", "slug_lock", "excerpt", "content", "list_order", "list_recap", "artist_id", "album_title", "release_date", "label", "cover_art_id", "bandcamp_platform", "bandcamp_album_id", "bandcamp_track_id", "bandcamp_youtube_url", "bandcamp_url", "bandcamp_quote", "format", "author_id", "published_at", "featured", "updated_at", "created_at", "_status") SELECT "id", "title", "slug", "slug_lock", "excerpt", "content", "list_order", "list_recap", "artist_id", "album_title", "release_date", "label", "cover_art_id", "bandcamp_platform", "bandcamp_album_id", "bandcamp_track_id", "bandcamp_youtube_url", "bandcamp_url", "bandcamp_quote", "format", "author_id", "published_at", "featured", "updated_at", "created_at", "_status" FROM \`posts\`;`)
  await db.run(sql`DROP TABLE \`posts\`;`)
  await db.run(sql`ALTER TABLE \`__new_posts\` RENAME TO \`posts\`;`)
  await db.run(sql`CREATE UNIQUE INDEX \`posts_slug_idx\` ON \`posts\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`posts_artist_idx\` ON \`posts\` (\`artist_id\`);`)
  await db.run(sql`CREATE INDEX \`posts_cover_art_idx\` ON \`posts\` (\`cover_art_id\`);`)
  await db.run(sql`CREATE INDEX \`posts_author_idx\` ON \`posts\` (\`author_id\`);`)
  await db.run(sql`CREATE INDEX \`posts_updated_at_idx\` ON \`posts\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`posts_created_at_idx\` ON \`posts\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`posts__status_idx\` ON \`posts\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`__new__posts_v_version_list_sections_entries\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`review_id\` integer,
  	\`blurb\` text,
  	\`album_title\` text,
  	\`artist_name\` text,
  	\`cover_id\` integer,
  	\`platform\` text DEFAULT 'bandcamp',
  	\`album_id\` text,
  	\`track_id\` text,
  	\`url\` text,
  	\`youtube_url\` text,
  	\`_uuid\` text,
  	FOREIGN KEY (\`review_id\`) REFERENCES \`posts\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`cover_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_posts_v_version_list_sections\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new__posts_v_version_list_sections_entries\`("_order", "_parent_id", "id", "review_id", "blurb", "album_title", "artist_name", "cover_id", "platform", "album_id", "track_id", "url", "youtube_url", "_uuid") SELECT "_order", "_parent_id", "id", "review_id", "blurb", "album_title", "artist_name", "cover_id", "platform", "album_id", "track_id", "url", "youtube_url", "_uuid" FROM \`_posts_v_version_list_sections_entries\`;`)
  await db.run(sql`DROP TABLE \`_posts_v_version_list_sections_entries\`;`)
  await db.run(sql`ALTER TABLE \`__new__posts_v_version_list_sections_entries\` RENAME TO \`_posts_v_version_list_sections_entries\`;`)
  await db.run(sql`CREATE INDEX \`_posts_v_version_list_sections_entries_order_idx\` ON \`_posts_v_version_list_sections_entries\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_posts_v_version_list_sections_entries_parent_id_idx\` ON \`_posts_v_version_list_sections_entries\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_posts_v_version_list_sections_entries_review_idx\` ON \`_posts_v_version_list_sections_entries\` (\`review_id\`);`)
  await db.run(sql`CREATE INDEX \`_posts_v_version_list_sections_entries_cover_idx\` ON \`_posts_v_version_list_sections_entries\` (\`cover_id\`);`)
  await db.run(sql`CREATE TABLE \`__new__posts_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_title\` text,
  	\`version_slug\` text,
  	\`version_slug_lock\` integer DEFAULT false,
  	\`version_excerpt\` text,
  	\`version_content\` text,
  	\`version_list_order\` text DEFAULT 'countdown',
  	\`version_list_recap\` integer DEFAULT true,
  	\`version_artist_id\` integer,
  	\`version_album_title\` text,
  	\`version_release_date\` text,
  	\`version_label\` text,
  	\`version_cover_art_id\` integer,
  	\`version_bandcamp_platform\` text DEFAULT 'bandcamp',
  	\`version_bandcamp_album_id\` text,
  	\`version_bandcamp_track_id\` text,
  	\`version_bandcamp_youtube_url\` text,
  	\`version_bandcamp_url\` text,
  	\`version_bandcamp_quote\` text,
  	\`version_format\` text DEFAULT 'review',
  	\`version_author_id\` integer,
  	\`version_published_at\` text,
  	\`version_featured\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version__status\` text DEFAULT 'draft',
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`latest\` integer,
  	\`autosave\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`posts\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_artist_id\`) REFERENCES \`artists\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_cover_art_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_author_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new__posts_v\`("id", "parent_id", "version_title", "version_slug", "version_slug_lock", "version_excerpt", "version_content", "version_list_order", "version_list_recap", "version_artist_id", "version_album_title", "version_release_date", "version_label", "version_cover_art_id", "version_bandcamp_platform", "version_bandcamp_album_id", "version_bandcamp_track_id", "version_bandcamp_youtube_url", "version_bandcamp_url", "version_bandcamp_quote", "version_format", "version_author_id", "version_published_at", "version_featured", "version_updated_at", "version_created_at", "version__status", "created_at", "updated_at", "latest", "autosave") SELECT "id", "parent_id", "version_title", "version_slug", "version_slug_lock", "version_excerpt", "version_content", "version_list_order", "version_list_recap", "version_artist_id", "version_album_title", "version_release_date", "version_label", "version_cover_art_id", "version_bandcamp_platform", "version_bandcamp_album_id", "version_bandcamp_track_id", "version_bandcamp_youtube_url", "version_bandcamp_url", "version_bandcamp_quote", "version_format", "version_author_id", "version_published_at", "version_featured", "version_updated_at", "version_created_at", "version__status", "created_at", "updated_at", "latest", "autosave" FROM \`_posts_v\`;`)
  await db.run(sql`DROP TABLE \`_posts_v\`;`)
  await db.run(sql`ALTER TABLE \`__new__posts_v\` RENAME TO \`_posts_v\`;`)
  await db.run(sql`CREATE INDEX \`_posts_v_parent_idx\` ON \`_posts_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_posts_v_version_version_slug_idx\` ON \`_posts_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_posts_v_version_version_artist_idx\` ON \`_posts_v\` (\`version_artist_id\`);`)
  await db.run(sql`CREATE INDEX \`_posts_v_version_version_cover_art_idx\` ON \`_posts_v\` (\`version_cover_art_id\`);`)
  await db.run(sql`CREATE INDEX \`_posts_v_version_version_author_idx\` ON \`_posts_v\` (\`version_author_id\`);`)
  await db.run(sql`CREATE INDEX \`_posts_v_version_version_updated_at_idx\` ON \`_posts_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_posts_v_version_version_created_at_idx\` ON \`_posts_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_posts_v_version_version__status_idx\` ON \`_posts_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_posts_v_created_at_idx\` ON \`_posts_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_posts_v_updated_at_idx\` ON \`_posts_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_posts_v_latest_idx\` ON \`_posts_v\` (\`latest\`);`)
  await db.run(sql`CREATE INDEX \`_posts_v_autosave_idx\` ON \`_posts_v\` (\`autosave\`);`)
  await db.run(sql`ALTER TABLE \`posts_list_sections\` DROP COLUMN \`unranked\`;`)
  await db.run(sql`ALTER TABLE \`_posts_v_version_list_sections\` DROP COLUMN \`unranked\`;`)
}
