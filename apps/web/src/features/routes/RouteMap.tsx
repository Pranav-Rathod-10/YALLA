import 'leaflet/dist/leaflet.css';

import type { Place } from '@yalla/api-client';
import L from 'leaflet';
import { useEffect, useRef } from 'react';

import { decodePolyline } from '@/lib/polyline';

export type RouteMapProps = { polyline: string; stops: Pick<Place, 'name' | 'lat' | 'lng'>[] };

/** The road route with its start, checkpoints and destination, on OpenStreetMap. */
export default function RouteMap({ polyline, stops }: RouteMapProps) {
  const box = useRef<HTMLDivElement>(null);
  const key = JSON.stringify(stops.map((s) => [s.name, s.lat, s.lng]));
  useEffect(() => {
    const map = L.map(box.current!, { scrollWheelZoom: false, zoomControl: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      // OpenStreetMap requires this one on the map itself; the rest is on the About page.
      attribution: '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>',
    }).addTo(map);
    map.attributionControl.setPrefix(false);
    const css = getComputedStyle(document.documentElement);
    const brand = css.getPropertyValue('--color-brand').trim() || '#2f9e5f';
    const line = L.polyline(decodePolyline(polyline), { color: brand, weight: 5 }).addTo(map);
    const places = JSON.parse(key) as [string, number, number][];
    places.forEach(([name, lat, lng], i) => {
      const end = i === 0 || i === places.length - 1;
      const label = document.createElement('span');
      label.textContent = name; // place names come from users and maps, so never as HTML
      L.circleMarker([lat, lng], {
        radius: end ? 8 : 6,
        color: brand,
        fillColor: end ? brand : '#fff',
        fillOpacity: 1,
        weight: 3,
      })
        .bindTooltip(label)
        .addTo(map);
    });
    map.fitBounds(line.getBounds(), { padding: [24, 24] });
    return () => {
      map.remove();
    };
  }, [polyline, key]);
  // `isolate` keeps Leaflet's own z-indexes below our sheets and bars.
  return (
    <div ref={box} role="img" aria-label="Route map" className="route-map isolate h-48 w-full" />
  );
}
