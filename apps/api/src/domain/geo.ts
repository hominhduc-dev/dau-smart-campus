/**
 * Tính khoảng cách đường chim bay (mét) giữa hai toạ độ WGS84 theo công thức Haversine.
 * Dùng cho xác minh vị trí GPS khi điểm danh (attendance).
 */
const EARTH_RADIUS_M = 6_371_000;

export const DEFAULT_CAMPUS_LAT = 16.032;
export const DEFAULT_CAMPUS_LNG = 108.2215;
export const DEFAULT_GPS_RADIUS_M = 50;

export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}
