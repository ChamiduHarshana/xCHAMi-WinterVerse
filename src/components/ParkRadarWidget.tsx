import React from 'react';
import { MapPin, Navigation, X } from 'lucide-react';
import {
  TELEPORT_SPOTS,
  type ParkRadarSnapshot,
  type TeleportSpot,
} from '../park/types';

interface ParkRadarWidgetProps {
  radar: ParkRadarSnapshot;
  lanternColor: string;
  onTeleport: (spot: TeleportSpot) => void;
  onClose: () => void;
}

const MAP_HALF_SPAN = 48;
const MAP_CENTER_Z = -18;

function toMapX(x: number): number {
  const clamped = Math.max(-MAP_HALF_SPAN, Math.min(MAP_HALF_SPAN, x));
  return 50 + (clamped / MAP_HALF_SPAN) * 44;
}

function toMapZ(z: number): number {
  const rel = z - MAP_CENTER_Z;
  const clamped = Math.max(-MAP_HALF_SPAN, Math.min(MAP_HALF_SPAN, rel));
  return 50 + (clamped / MAP_HALF_SPAN) * 44;
}

const STATIC_LANDMARKS = [
  { id: 'tree', label: 'Park Tree', x: 0, z: 0, color: '#fbbf24', size: 6.0 },
  { id: 'castle-tree', label: 'Castle Tree', x: 0, z: -35.4, color: '#fde047', size: 7.0 },
  { id: 'campfire', label: 'Fire', x: -9.5, z: -5.5, color: '#ff5a5f', size: 4.5 },
  { id: 'pond', label: 'Ice Rink', x: -14.5, z: 5.5, color: '#7dd3fc', size: 5.2 },
  { id: 'snowball', label: 'Snowball', x: -14.5, z: -9.5, color: '#93c5fd', size: 4.2 },
  { id: 'clock', label: 'Clock', x: 7.6, z: -10.8, color: '#fde047', size: 4.4 },
  { id: 'post-office', label: 'Post Office', x: -4.85, z: -21.5, color: '#ff5a5f', size: 4.4 },
  { id: 'wish-wall', label: 'Wish Wall', x: 4.85, z: -21.5, color: '#a78bfa', size: 4.4 },
  { id: 'telescope', label: 'Telescope', x: -7.4, z: -29.6, color: '#7dd3fc', size: 4.0 },
  { id: 'fireplace', label: 'Hearth', x: -8.8, z: -35.8, color: '#fb923c', size: 4.4 },
  { id: 'cocoa', label: 'Cocoa', x: 15.8, z: -5.0, color: '#f97316', size: 4.6 },
  { id: 'carol', label: 'Carol', x: -9.2, z: 15.2, color: '#34d399', size: 4.6 },
  { id: 'ferris', label: 'Wheel', x: 14.2, z: -17.2, color: '#c4b5fd', size: 4.8 },
  // Expanded 36m Perimeter Landmarks
  { id: 'bakery', label: 'Bakery', x: 19.5, z: 12.5, color: '#fb923c', size: 4.6 },
  { id: 'igloo', label: 'Igloo', x: -24.5, z: 14.5, color: '#67e8f9', size: 4.6 },
  { id: 'waterfall', label: 'Falls', x: -28.5, z: -4.5, color: '#38bdf8', size: 4.6 },
  { id: 'workshop', label: 'Toys', x: 23.5, z: -14.5, color: '#f87171', size: 4.6 },
  { id: 'lookout', label: 'Tower', x: 26.5, z: 2.5, color: '#fde047', size: 4.6 },
  { id: 'gazebo', label: 'Gazebo', x: -17.5, z: 17.8, color: '#a7f3d0', size: 4.4 },
];

export const ParkRadarWidget: React.FC<ParkRadarWidgetProps> = ({
  radar,
  lanternColor,
  onTeleport,
  onClose,
}) => {
  const px = toMapX(radar.playerX);
  const pz = toMapZ(radar.playerZ);
  const dropX = toMapX(radar.santaDrop.x);
  const dropZ = toMapZ(radar.santaDrop.z);
  const santaX = toMapX(radar.santa.x);
  const santaZ = toMapZ(radar.santa.z);

  const mainCircleX = toMapX(0);
  const mainCircleZ = toMapZ(0);
  const mainCircleR = (36.0 / MAP_HALF_SPAN) * 44;
  const outerWalkR = (25.5 / MAP_HALF_SPAN) * 44;

  const boardX = toMapX(-8.35);
  const boardZ = toMapZ(-22.4);
  const boardAimAngle = (Math.atan2(0 - (-8.35), -(0 - (-22.4))) * 180) / Math.PI;
  const trainStartX = toMapX(-32);
  const trainPlazaY = toMapZ(22.8);
  const trainCurveX = toMapX(36);
  const hallTerminalX = 82;
  const hallTerminalY = 8.5;

  const castleX1 = toMapX(-11.8);
  const castleX2 = toMapX(11.8);
  const castleZ1 = toMapZ(-44.1);
  const castleZ2 = toMapZ(-26.5);

  const roomX1 = toMapX(-9.2);
  const roomX2 = toMapX(9.2);
  const roomZ1 = toMapZ(-64.4);
  const roomZ2 = toMapZ(-47.2);

  const doorX = toMapX(0);
  const doorZ = toMapZ(-42.65);
  const giantGiftX = toMapX(0);
  const giantGiftZ = toMapZ(-56.0);

  const padX = toMapX(6.8);
  const padZ = toMapZ(-31.6);

  return (
    <div
      className="pointer-events-auto rf-glass-panel rf-spatial-card rf-modal-enter w-[212px] sm:w-[236px] rounded-[24px] p-2.5 sm:p-3 text-[#f8fafc]"
      role="region"
      aria-label="Park Mini-Radar and Fast Travel"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Navigation className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
          <span className="font-mono-num text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#e0f2fe]">
            Radar · {radar.headingDeg}°
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Hide Park Map"
          className="rf-control-btn flex h-6 w-6 items-center justify-center rounded-full text-[#94a3b8] hover:text-[#f8fafc]"
        >
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      </div>

      {/* Spatial Gel Radar SVG spanning Main Park + Northern Winter Castle */}
      <div className="rf-gel-well relative mx-auto aspect-square w-full max-w-[166px] overflow-hidden rounded-2xl">
        <svg viewBox="0 0 100 100" className="h-full w-full block" aria-hidden="true">
          {/* Secret Castle Gift Room Footprint (North of Keep) */}
          <rect
            x={roomX1}
            y={roomZ1}
            width={roomX2 - roomX1}
            height={roomZ2 - roomZ1}
            rx="1.8"
            fill={radar.inGiftRoom ? 'rgba(251, 191, 36, 0.14)' : 'rgba(255, 255, 255, 0.03)'}
            stroke={radar.secretDoorUnlocked ? 'rgba(251, 191, 36, 0.58)' : 'rgba(255, 255, 255, 0.16)'}
            strokeDasharray={radar.secretDoorUnlocked ? undefined : '1.6 1.2'}
            strokeWidth="0.7"
          />

          {/* Castle Courtyard Footprint */}
          <rect
            x={castleX1}
            y={castleZ1}
            width={castleX2 - castleX1}
            height={castleZ2 - castleZ1}
            rx="2"
            fill="rgba(125, 211, 252, 0.08)"
            stroke="rgba(125, 211, 252, 0.42)"
            strokeWidth="0.8"
          />

          {/* Secret Door Notch & Giant Room Gift */}
          <rect
            x={doorX - 2.2}
            y={doorZ - 0.9}
            width="4.4"
            height="1.8"
            rx="0.6"
            fill={radar.secretDoorUnlocked ? '#34d399' : '#64748b'}
          />
          {radar.secretDoorUnlocked && (
            <circle cx={giantGiftX} cy={giantGiftZ} r="2.2" fill="#fbbf24" stroke="#ff5a5f" strokeWidth="0.6" />
          )}

          {/* Scenic Castle Pathway */}
          <line
            x1={mainCircleX}
            y1={toMapZ(-16.5)}
            x2={mainCircleX}
            y2={castleZ2}
            stroke="rgba(251, 191, 36, 0.55)"
            strokeWidth="2.4"
          />

          {/* Main Park Boundary, Outer 25.5m Stone Ring & Inner Ring */}
          <circle
            cx={mainCircleX}
            cy={mainCircleZ}
            r={mainCircleR}
            fill="rgba(125, 211, 252, 0.04)"
            stroke="rgba(255,255,255,0.2)"
            strokeWidth="0.7"
          />
          <circle
            cx={mainCircleX}
            cy={mainCircleZ}
            r={outerWalkR}
            fill="none"
            stroke="rgba(148, 163, 184, 0.24)"
            strokeDasharray="1.8 1.4"
            strokeWidth="0.6"
          />
          <circle
            cx={mainCircleX}
            cy={mainCircleZ}
            r={mainCircleR * 0.34}
            fill="none"
            stroke="rgba(255,255,255,0.12)"
            strokeDasharray="2 2"
            strokeWidth="0.6"
          />

          {/* Dotted North Pole Express Track -> Northern Movie Hall Terminal */}
          <path
            d={`M ${trainStartX} ${trainPlazaY} L ${mainCircleX + 20} ${trainPlazaY} Q ${trainCurveX} ${trainPlazaY} ${trainCurveX} ${mainCircleZ} L ${hallTerminalX + 4} ${hallTerminalY + 6}`}
            fill="none"
            stroke="rgba(251, 191, 36, 0.58)"
            strokeDasharray="1.8 1.5"
            strokeWidth="0.85"
          />
          <g transform={`translate(${hallTerminalX}, ${hallTerminalY})`}>
            <rect
              x="-12"
              y="-5.5"
              width="24"
              height="11"
              rx="2.5"
              fill="rgba(15, 41, 74, 0.9)"
              stroke="#7dd3fc"
              strokeWidth="0.65"
            />
            <text
              x="0"
              y="1.2"
              textAnchor="middle"
              fontSize="3.4"
              fontWeight="bold"
              fill="#fde68a"
            >
              HALL · N
            </text>
          </g>

          {/* Directional Tree-Facing North Pole Postal Board */}
          <g transform={`translate(${boardX}, ${boardZ}) rotate(${boardAimAngle})`}>
            <rect x="-2.1" y="-0.7" width="4.2" height="1.4" rx="0.5" fill="#fde047" stroke="#030610" strokeWidth="0.35" />
            <polygon points="0,-2.4 1.3,-0.8 -1.3,-0.8" fill="#fbbf24" />
          </g>
          {/* Cross axes */}
          <line
            x1={mainCircleX}
            y1={castleZ1}
            x2={mainCircleX}
            y2={mainCircleZ + mainCircleR}
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="0.5"
          />
          <line
            x1={mainCircleX - mainCircleR}
            y1={mainCircleZ}
            x2={mainCircleX + mainCircleR}
            y2={mainCircleZ}
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="0.5"
          />

          {/* Santa Landing Pad Ring inside Castle Courtyard */}
          <circle
            cx={padX}
            cy={padZ}
            r="3.2"
            fill="rgba(251, 191, 36, 0.16)"
            stroke="#fbbf24"
            strokeOpacity="0.6"
            strokeWidth="0.6"
            strokeDasharray="1.4 1"
          />

          {/* Static Landmarks */}
          {STATIC_LANDMARKS.map((lm) => {
            const lx = toMapX(lm.x);
            const lz = toMapZ(lm.z);
            const isTree = lm.id === 'tree' || lm.id === 'castle-tree';
            return (
              <g key={lm.id}>
                <circle
                  cx={lx}
                  cy={lz}
                  r={lm.size * 0.42}
                  fill={lm.color}
                  fillOpacity={isTree ? 0.95 : 0.72}
                />
                {isTree && (
                  <circle
                    cx={lx}
                    cy={lz}
                    r={lm.id === 'castle-tree' ? 5.6 : 4.5}
                    fill="none"
                    stroke="#fbbf24"
                    strokeOpacity="0.35"
                    strokeWidth="0.6"
                  />
                )}
              </g>
            );
          })}

          {/* SANTA Letter Gift Drops */}
          {radar.letterDrops.map((ld) => {
            const lx = toMapX(ld.x);
            const lz = toMapZ(ld.z);
            return (
              <g key={ld.id}>
                <circle cx={lx} cy={lz} r="3.6" fill="#7dd3fc" fillOpacity="0.24" />
                <rect
                  x={lx - 2.2}
                  y={lz - 2.2}
                  width="4.4"
                  height="4.4"
                  rx="1"
                  fill="#0f294a"
                  stroke="#7dd3fc"
                  strokeWidth="0.6"
                />
                <text
                  x={lx}
                  y={lz + 1.1}
                  textAnchor="middle"
                  fontSize="3.2"
                  fontWeight="bold"
                  fill="#fef08a"
                >
                  {ld.letter}
                </text>
              </g>
            );
          })}

          {/* Golden Gift Markers */}
          {radar.gifts.map((gift) => {
            const gx = toMapX(gift.x);
            const gz = toMapZ(gift.z);
            return (
              <g key={gift.id} opacity={gift.collected ? 0.2 : 0.95}>
                {!gift.collected && (
                  <circle cx={gx} cy={gz} r="3.1" fill="#fbbf24" fillOpacity="0.26" />
                )}
                <rect
                  x={gx - 1.3}
                  y={gz - 1.3}
                  width="2.6"
                  height="2.6"
                  rx="0.6"
                  fill="#fde047"
                  stroke="#030610"
                  strokeWidth="0.4"
                />
              </g>
            );
          })}

          {/* Santa Parachute Gift Drop Beacon */}
          {radar.santaDrop.active && (
            <g>
              <circle
                cx={dropX}
                cy={dropZ}
                r="4.2"
                fill="none"
                stroke="#ff5a5f"
                strokeWidth="0.85"
              />
              <circle cx={dropX} cy={dropZ} r="2.0" fill="#ff5a5f" />
            </g>
          )}

          {/* Live Santa Sleigh Marker */}
          <g>
            <circle
              cx={santaX}
              cy={santaZ}
              r={radar.santa.phase === 'landed' ? 3.8 : 2.8}
              fill="none"
              stroke={radar.santa.phase === 'landed' ? '#34d399' : '#ff5a5f'}
              strokeWidth="0.7"
            />
            <circle cx={santaX} cy={santaZ} r="1.7" fill="#ff5a5f" stroke="#fef08a" strokeWidth="0.5" />
          </g>

          {/* Player Position + Heading Cone */}
          <g transform={`translate(${px}, ${pz}) rotate(${radar.headingDeg})`}>
            <path d="M 0 -2 L -6 -12 L 6 -12 Z" fill={lanternColor} fillOpacity="0.24" />
            <polygon
              points="0,-4.8 3.0,3.2 0,1.5 -3.0,3.2"
              fill="#f8fafc"
              stroke={lanternColor}
              strokeWidth="0.85"
            />
          </g>
        </svg>

        <span className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 font-mono-num text-[8.5px] tracking-[0.14em] text-[#7dd3fc]">
          CASTLE · N
        </span>
      </div>

      {/* Legend */}
      <div className="mt-2 flex items-center justify-between px-0.5 font-mono-num text-[10px] text-[#94a3b8]">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-[2px] bg-[#fde047]" />
          Gifts
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#f8fafc]" />
          You
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#ff5a5f]" />
          Santa
        </span>
      </div>

      {/* Fast-Travel Teleport Buttons */}
      <div className="mt-2 border-t border-white/10 pt-2">
        <div className="mb-1.5 flex items-center gap-1 font-mono-num text-[9.5px] uppercase tracking-[0.14em] text-[#94a3b8]">
          <MapPin className="h-3 w-3 text-[#fbbf24]" aria-hidden="true" />
          <span>Fast Travel</span>
        </div>
        <div className="flex flex-wrap gap-1">
          {TELEPORT_SPOTS.map((spot) => (
            <button
              key={spot.id}
              type="button"
              onClick={() => onTeleport(spot)}
              title={`Jump to ${spot.label}`}
              className="rf-control-btn inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-medium text-[#e0f2fe] hover:border-[#fbbf24]/55"
            >
              <span
                className="h-1.5 w-1.5 rounded-full shrink-0"
                style={{ backgroundColor: spot.accentColor }}
                aria-hidden="true"
              />
              <span>{spot.shortLabel}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
