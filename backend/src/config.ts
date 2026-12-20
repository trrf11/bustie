import { dirname, join } from 'path';

const dbPath = process.env.DB_PATH || './data/bus80.db';

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),

  // OVapi REST API
  // OVapi doesn't support HTTPS (invalid cert), must use HTTP
  ovpiBaseUrl: 'http://v0.ovapi.nl',

  // GTFS-RT feeds
  gtfsRtVehiclePositionsUrl: 'https://gtfs.ovapi.nl/nl/vehiclePositions.pb',
  gtfsRtTripUpdatesUrl: 'https://gtfs.ovapi.nl/nl/tripUpdates.pb',
  gtfsStaticUrl: 'https://gtfs.ovapi.nl/nl/gtfs-nl.zip',

  // Bus 80 identifiers (used for OVapi REST filtering)
  operatorCode: 'CXX',
  linePublicNumber: '80',
  linePlanningNumber: 'N080',

  // Default stop: Halfweg, Station Halfweg-Zwanenburg (direction → Amsterdam)
  defaultTpc: '55230110',
  defaultDirection: 1,

  // Polling intervals (ms)
  vehiclePollInterval: 60_000,
  departurePollInterval: 60_000,
  gtfsUpdateCheckInterval: 24 * 60 * 60 * 1000, // 24 hours
  stalenessThreshold: 5, // consecutive zero-vehicle polls before triggering GTFS refresh

  // Data paths
  dbPath,
  // Runtime-refreshed route data lives next to the DB so it survives redeploys
  routeDataPath: process.env.ROUTE_DATA_PATH || join(dirname(dbPath), 'route.json'),

  // User-Agent for API requests
  userAgent: 'Bus80Tracker/1.0 (community project)',
} as const;

export const pushConfig = {
  vapidPublicKey: process.env.VAPID_PUBLIC_KEY || '',
  vapidPrivateKey: process.env.VAPID_PRIVATE_KEY || '',
  vapidSubject: process.env.VAPID_SUBJECT || '',
};
