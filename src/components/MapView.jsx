import React from "react";
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";

const ORG_COLOR = { orgA: "#16a34a", orgB: "#2563eb" };
const STATUS_COLOR = { approved: "#16a34a", reviewed: "#2563eb", pending: "#d97706" };

export default function MapView({ submissions, onSelect }) {
  const pts = submissions.filter(s => s.location?.latitude && s.location?.longitude);

  const center = pts.length > 0
    ? [
        pts.reduce((sum, s) => sum + s.location.latitude, 0) / pts.length,
        pts.reduce((sum, s) => sum + s.location.longitude, 0) / pts.length,
      ]
    : [7.8731, 80.7718]; // default: Sri Lanka

  return pts.length === 0 ? (
    <div className="h-full flex flex-col items-center justify-center text-gray-400 gap-2">
      <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
          d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 13l4.553 2.276A1 1 0 0021 21.382V10.618a1 1 0 00-.553-.894L15 7m0 13V7m0 0L9 4" />
      </svg>
      <p className="text-sm">No submissions with GPS location</p>
    </div>
  ) : (
    <MapContainer center={center} zoom={12} style={{ height: "100%", width: "100%" }}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {pts.map(sub => (
        <CircleMarker
          key={sub.id}
          center={[sub.location.latitude, sub.location.longitude]}
          radius={9}
          fillColor={ORG_COLOR[sub.organizationId] || "#6b7280"}
          color="white"
          weight={2}
          fillOpacity={0.9}
          eventHandlers={{ click: () => onSelect(sub) }}
        >
          <Popup>
            <div style={{ minWidth: 160, fontFamily: "inherit" }}>
              <p style={{ fontWeight: 600, marginBottom: 4, fontSize: 13 }}>
                {sub.formData?.name || sub.userName || "Unknown"}
              </p>
              <p style={{ fontSize: 11, color: "#888", marginBottom: 4 }}>
                {sub.location?.address || `${sub.location.latitude?.toFixed(5)}, ${sub.location.longitude?.toFixed(5)}`}
              </p>
              <span style={{
                fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 12,
                background: sub.status === "approved" ? "#dcfce7" : sub.status === "reviewed" ? "#dbeafe" : "#fef3c7",
                color: STATUS_COLOR[sub.status] || "#374151",
              }}>
                {sub.status?.charAt(0).toUpperCase() + sub.status?.slice(1) || "Pending"}
              </span>
            </div>
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
