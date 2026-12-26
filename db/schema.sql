CREATE EXTENSION IF NOT EXISTS pg_trgm;

DROP TABLE IF EXISTS trip_stops;
DROP TABLE IF EXISTS places;
DROP TABLE IF EXISTS trips;

CREATE TABLE trips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title varchar(120) NOT NULL,
  country char(2) NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  budget numeric(12, 2) NOT NULL,
  planned_cost numeric(12, 2) NOT NULL DEFAULT 0,
  status varchar(10) NOT NULL DEFAULT 'planned',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT trips_title_start_unique UNIQUE (title, start_date),
  CONSTRAINT trips_country_check CHECK (country ~ '^[A-Z]{2}$'),
  CONSTRAINT trips_dates_check CHECK (end_date >= start_date),
  CONSTRAINT trips_budget_check CHECK (budget >= 0),
  CONSTRAINT trips_planned_cost_check CHECK (planned_cost >= 0 AND planned_cost <= budget),
  CONSTRAINT trips_status_check CHECK (status IN ('planned', 'ongoing', 'done'))
);

CREATE TABLE places (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(100) NOT NULL,
  country char(2) NOT NULL,
  latitude numeric(8, 5) NOT NULL,
  longitude numeric(8, 5) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT places_name_country_unique UNIQUE (name, country),
  CONSTRAINT places_country_check CHECK (country ~ '^[A-Z]{2}$'),
  CONSTRAINT places_latitude_check CHECK (latitude BETWEEN -90 AND 90),
  CONSTRAINT places_longitude_check CHECK (longitude BETWEEN -180 AND 180)
);

CREATE TABLE trip_stops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id uuid NOT NULL,
  place_id uuid NOT NULL,
  position integer NOT NULL,
  nights integer NOT NULL DEFAULT 1,
  cost numeric(12, 2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT trip_stops_trip_fk FOREIGN KEY (trip_id) REFERENCES trips (id) ON DELETE RESTRICT,
  CONSTRAINT trip_stops_place_fk FOREIGN KEY (place_id) REFERENCES places (id) ON DELETE RESTRICT,
  CONSTRAINT trip_stops_trip_place_unique UNIQUE (trip_id, place_id),
  CONSTRAINT trip_stops_position_check CHECK (position > 0),
  CONSTRAINT trip_stops_nights_check CHECK (nights >= 0),
  CONSTRAINT trip_stops_cost_check CHECK (cost >= 0)
);

CREATE INDEX trips_title_trgm_idx ON trips USING gin (title gin_trgm_ops);
CREATE INDEX trips_country_idx ON trips (country);
CREATE INDEX trips_start_date_idx ON trips (start_date);
CREATE INDEX trip_stops_trip_id_idx ON trip_stops (trip_id);
CREATE INDEX trip_stops_place_id_idx ON trip_stops (place_id);
