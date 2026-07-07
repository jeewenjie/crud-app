"use client";

import { useEffect, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface Asset {
  id: number;
  name: string;
  type: string;
  country: string;
  category: string;
  location: string;
  criticality: number;
  geojson: string | null;
}

const typeIcons: Record<string, string> = {
  airport: "✈️",
  seaport: "🚢",
  rail: "🚂",
  power: "⚡",
  water: "💧",
  telecom: "📡",
  hospital: "🏥",
  university: "🎓",
  landmark: "🏛️",
  industrial: "🏭",
  government: "🏢",
  technology: "💻",
  infrastructure: "🛣️",
  "military-base": "🎖️",
};

const typeColors: Record<string, string> = {
  airport: "#FF6B6B",
  seaport: "#4ECDC4",
  rail: "#95E1D3",
  power: "#FFE66D",
  water: "#95BDFF",
  telecom: "#C7CEEA",
  hospital: "#FF8B94",
  university: "#B5EAD7",
  landmark: "#FFB7B2",
  industrial: "#BAFFC9",
  government: "#DAD2E8",
  technology: "#A8D8EA",
  infrastructure: "#AA96DA",
  "military-base": "#FCBAD3",
};

function getMarkerColor(type: string): string {
  return typeColors[type] || "#999999";
}

function getMarkerIcon(type: string): string {
  return typeIcons[type] || "📍";
}

function createMarkerElement(asset: Asset): HTMLDivElement {
  const color = getMarkerColor(asset.type);

  const div = document.createElement("div");
  div.style.cssText = `
    display: flex;
    flex-direction: column;
    align-items: center;
    cursor: pointer;
  `;

  const marker = document.createElement("div");
  marker.style.cssText = `
    background: linear-gradient(135deg, ${color} 0%, ${adjustBrightness(color, -20)} 100%);
    width: 28px;
    height: 28px;
    border-radius: 50%;
    border: 2px solid white;
    box-shadow: 0 2px 6px rgba(0,0,0,0.3);
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    transition: all 0.2s;
  `;

  const criticalityDot = document.createElement("div");
  const critColor = getCriticalityColor(asset.criticality);
  criticalityDot.style.cssText = `
    width: 8px;
    height: 8px;
    background: ${critColor};
    border-radius: 50%;
    border: 1px solid white;
    position: absolute;
    bottom: -2px;
    right: -2px;
  `;

  marker.appendChild(criticalityDot);

  const label = document.createElement("div");
  label.style.cssText = `
    background: ${color};
    color: white;
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 11px;
    font-weight: 600;
    white-space: nowrap;
    margin-top: 4px;
    box-shadow: 0 2px 4px rgba(0,0,0,0.3);
    max-width: 140px;
    text-align: center;
    overflow: hidden;
    text-overflow: ellipsis;
  `;
  label.textContent = asset.name;

  div.appendChild(marker);
  div.appendChild(label);

  return div;
}

function getCriticalityColor(level: number): string {
  const colors = {
    1: "#6ee7b7",
    2: "#a3e635",
    3: "#fbbf24",
    4: "#fb923c",
    5: "#f87171",
  };
  return colors[level as keyof typeof colors] || "#999999";
}

function adjustBrightness(color: string, percent: number): string {
  const num = parseInt(color.replace("#", ""), 16);
  const amt = Math.round(2.55 * percent);
  const R = (num >> 16) + amt;
  const G = (num >> 8 & 0x00FF) + amt;
  const B = (num & 0x0000FF) + amt;
  return "#" + (
    0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
    (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
    (B < 255 ? B < 1 ? 0 : B : 255)
  ).toString(16).slice(1);
}

export default function MapView({ assets }: { assets: Asset[] }) {
  const [map, setMap] = useState<L.Map | null>(null);

  useEffect(() => {
    if (!map) return;

    // Clear existing layers
    map.eachLayer((layer) => {
      if (layer instanceof L.Marker || layer instanceof L.Polyline || layer instanceof L.Polygon) {
        map.removeLayer(layer);
      }
    });

    // Add markers and shapes for each asset
    const bounds = L.latLngBounds([]);
    let hasBounds = false;
    const color = (type: string) => getMarkerColor(type);

    for (const asset of assets) {
      if (!asset.geojson) continue;
      try {
        const geo = JSON.parse(asset.geojson);
        const critColor = getCriticalityColor(asset.criticality);
        const popupText = `
          <div style="font-size: 12px; min-width: 200px;">
            <div style="margin-bottom: 8px;">
              <strong style="display: block; font-size: 14px;">${asset.name}</strong>
              <small style="color: #666;">${asset.type}</small>
            </div>
            <div style="border-top: 1px solid #e0e0e0; padding-top: 8px;">
              <p style="margin: 4px 0;"><strong>Location:</strong> ${asset.location}</p>
              <p style="margin: 4px 0;"><strong>Country:</strong> ${asset.country}</p>
              <p style="margin: 4px 0;"><strong>Category:</strong> ${asset.category}</p>
              <p style="margin: 4px 0;">
                <strong>Criticality:</strong>
                <span style="color: ${critColor}; font-weight: bold;">
                  ${"●".repeat(asset.criticality)}${"○".repeat(5 - asset.criticality)}
                </span>
              </p>
            </div>
          </div>
        `;

        if (geo.type === "Point") {
          const [lon, lat] = geo.coordinates;
          bounds.extend([lat, lon]);
          hasBounds = true;

          const markerElement = createMarkerElement(asset);
          const customIcon = L.divIcon({
            html: markerElement.outerHTML,
            iconSize: [35, 50],
            iconAnchor: [17, 50],
            popupAnchor: [0, -50],
            className: "custom-div-icon",
          });

          const marker = L.marker([lat, lon], { icon: customIcon });
          marker.bindPopup(popupText, { maxWidth: 300 });
          marker.addTo(map);
        } else if (geo.type === "Polygon") {
          const rings = geo.coordinates.map((ring: [number, number][]) =>
            ring.map(([lon, lat]) => [lat, lon] as [number, number])
          );
          const polygon = L.polygon(rings, {
            color: color(asset.type),
            weight: 2,
            opacity: 0.7,
            fillOpacity: 0.3,
            fillColor: color(asset.type),
          });
          polygon.bindPopup(popupText, { maxWidth: 300 });
          polygon.addTo(map);

          // Add bounds from polygon
          rings[0].forEach(([lat, lon]) => {
            bounds.extend([lat, lon]);
            hasBounds = true;
          });
        } else if (geo.type === "LineString") {
          const coords = geo.coordinates.map(([lon, lat]: [number, number]) => [lat, lon] as [number, number]);
          const polyline = L.polyline(coords, {
            color: color(asset.type),
            weight: 3,
            opacity: 0.8,
          });
          polyline.bindPopup(popupText, { maxWidth: 300 });
          polyline.addTo(map);

          // Add bounds from polyline
          coords.forEach(([lat, lon]) => {
            bounds.extend([lat, lon]);
            hasBounds = true;
          });
        }
      } catch {
        // skip invalid geojson
      }
    }

    if (hasBounds) {
      map.fitBounds(bounds, { padding: [80, 80] });
    }
  }, [map, assets]);

  useEffect(() => {
    const container = document.getElementById("map");
    if (!container) return;

    const mapInstance = L.map(container).setView([3, 102], 5);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(mapInstance);

    setMap(mapInstance);

    return () => {
      mapInstance.remove();
    };
  }, []);

  return (
    <div>
      <div id="map" className="mapwrap" />
      <div className="map-legend">
        <div className="legend-title">Asset Types & Criticality</div>
        <div className="legend-grid">
          {Object.entries(typeColors).map(([type, color]) => (
            <div key={type} className="legend-item">
              <span className="legend-dot" style={{ backgroundColor: color }}></span>
              <span className="legend-label">{type}</span>
            </div>
          ))}
        </div>
        <div className="criticality-legend">
          <div style={{ marginTop: "12px", fontSize: "12px", color: "#999" }}>
            <strong>Criticality:</strong>
            <div style={{ marginTop: "4px", fontSize: "13px" }}>
              <span style={{ color: "#6ee7b7", marginRight: "8px" }}>●●●●●</span> Level 5
            </div>
            <div style={{ fontSize: "13px" }}>
              <span style={{ color: "#f87171", marginRight: "8px" }}>●○○○○</span> Level 1
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
