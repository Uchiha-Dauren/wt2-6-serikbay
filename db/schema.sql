CREATE EXTENSION IF NOT EXISTS pg_trgm;

DROP TABLE IF EXISTS trip_destinations;
DROP TABLE IF EXISTS destinations;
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

CREATE TABLE destinations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(100) NOT NULL,
  country char(2) NOT NULL,
  latitude numeric(8, 5) NOT NULL,
  longitude numeric(8, 5) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT destinations_name_country_unique UNIQUE (name, country),
  CONSTRAINT destinations_country_check CHECK (country ~ '^[A-Z]{2}$'),
  CONSTRAINT destinations_latitude_check CHECK (latitude BETWEEN -90 AND 90),
  CONSTRAINT destinations_longitude_check CHECK (longitude BETWEEN -180 AND 180)
);

CREATE TABLE trip_destinations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id uuid NOT NULL,
  destination_id uuid NOT NULL,
  visit_order integer NOT NULL,
  nights integer NOT NULL DEFAULT 1,
  cost numeric(12, 2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT trip_destinations_trip_fk FOREIGN KEY (trip_id) REFERENCES trips (id) ON DELETE RESTRICT,
  CONSTRAINT trip_destinations_destination_fk FOREIGN KEY (destination_id) REFERENCES destinations (id) ON DELETE RESTRICT,
  CONSTRAINT trip_destinations_trip_destination_unique UNIQUE (trip_id, destination_id),
  CONSTRAINT trip_destinations_visit_order_unique UNIQUE (trip_id, visit_order),
  CONSTRAINT trip_destinations_visit_order_check CHECK (visit_order > 0),
  CONSTRAINT trip_destinations_nights_check CHECK (nights >= 0),
  CONSTRAINT trip_destinations_cost_check CHECK (cost >= 0)
);

CREATE INDEX trips_title_trgm_idx ON trips USING gin (title gin_trgm_ops);
CREATE INDEX trips_country_idx ON trips (country);
CREATE INDEX trips_start_date_idx ON trips (start_date);
CREATE INDEX trip_destinations_trip_id_idx ON trip_destinations (trip_id);
CREATE INDEX trip_destinations_destination_id_idx ON trip_destinations (destination_id);
