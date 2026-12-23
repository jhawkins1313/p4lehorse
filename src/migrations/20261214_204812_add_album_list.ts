import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`posts_list_sections_entries\` (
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
  await db.run(sql`CREATE INDEX \`posts_list_sections_entries_order_idx\` ON \`posts_list_sections_entries\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`posts_list_sections_entries_parent_id_idx\` ON \`posts_list_sections_entries\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`posts_list_sections_entries_review_idx\` ON \`posts_list_sections_entries\` (\`review_id\`);`)
  await db.run(sql`CREATE INDEX \`posts_list_sections_entries_cover_idx\` ON \`posts_list_sections_entries\` (\`cover_id\`);`)
  await db.run(sql`CREATE TABLE \`posts_list_sections\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`heading\` text,
  	\`intro\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`posts\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`posts_list_sections_order_idx\` ON \`posts_list_sections\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`posts_list_sections_parent_id_idx\` ON \`posts_list_sections\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_posts_v_version_list_sections_entries\` (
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
  await db.run(sql`CREATE INDEX \`_posts_v_version_list_sections_entries_order_idx\` ON \`_posts_v_version_list_sections_entries\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_posts_v_version_list_sections_entries_parent_id_idx\` ON \`_posts_v_version_list_sections_entries\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_posts_v_version_list_sections_entries_review_idx\` ON \`_posts_v_version_list_sections_entries\` (\`review_id\`);`)
  await db.run(sql`CREATE INDEX \`_posts_v_version_list_sections_entries_cover_idx\` ON \`_posts_v_version_list_sections_entries\` (\`cover_id\`);`)
  await db.run(sql`CREATE TABLE \`_posts_v_version_list_sections\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`heading\` text,
  	\`intro\` text,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_posts_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_posts_v_version_list_sections_order_idx\` ON \`_posts_v_version_list_sections\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_posts_v_version_list_sections_parent_id_idx\` ON \`_posts_v_version_list_sections\` (\`_parent_id\`);`)
  await db.run(sql`ALTER TABLE \`posts\` ADD \`list_order\` text DEFAULT 'countdown';`)
  await db.run(sql`ALTER TABLE \`posts\` ADD \`list_recap\` integer DEFAULT true;`)
  await db.run(sql`ALTER TABLE \`_posts_v\` ADD \`version_list_order\` text DEFAULT 'countdown';`)
  await db.run(sql`ALTER TABLE \`_posts_v\` ADD \`version_list_recap\` integer DEFAULT true;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`posts_list_sections_entries\`;`)
  await db.run(sql`DROP TABLE \`posts_list_sections\`;`)
  await db.run(sql`DROP TABLE \`_posts_v_version_list_sections_entries\`;`)
  await db.run(sql`DROP TABLE \`_posts_v_version_list_sections\`;`)
  await db.run(sql`ALTER TABLE \`posts\` DROP COLUMN \`list_order\`;`)
  await db.run(sql`ALTER TABLE \`posts\` DROP COLUMN \`list_recap\`;`)
  await db.run(sql`ALTER TABLE \`_posts_v\` DROP COLUMN \`version_list_order\`;`)
  await db.run(sql`ALTER TABLE \`_posts_v\` DROP COLUMN \`version_list_recap\`;`)
}
