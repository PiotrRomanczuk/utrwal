CREATE TABLE "site_stats" (
	"day" date NOT NULL,
	"event" text NOT NULL,
	"detail" text DEFAULT '' NOT NULL,
	"utm_source" text DEFAULT '' NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "site_stats_day_event_detail_utm_source_pk" PRIMARY KEY("day","event","detail","utm_source")
);
