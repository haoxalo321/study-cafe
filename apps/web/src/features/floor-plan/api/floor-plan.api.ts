import {
  API_ROUTES,
  apiUrl,
  type FloorPlanData,
  type PauseSeatInput,
  type SaveFloorPlanInput,
  type SeatTypeInput,
  type ZoneInput,
} from '@cafe/shared';
import { apiRequest } from '@/lib/api/http-client';

export const floorPlanKeys = {
  all: ['floor-plan'] as const,
};

export const floorPlanApi = {
  get: () => apiRequest<FloorPlanData>(apiUrl(API_ROUTES.FLOOR_PLAN)),
  createSample: () => apiRequest<void>(apiUrl(API_ROUTES.FLOOR_PLAN_SAMPLE), { method: 'POST' }),
  save: (body: SaveFloorPlanInput) =>
    apiRequest<void>(apiUrl(API_ROUTES.FLOOR_PLAN_SEATS), { method: 'PUT', body }),
  createZone: (body: ZoneInput) => apiRequest<void>(apiUrl(API_ROUTES.ZONES), { method: 'POST', body }),
  updateZone: (id: string, body: ZoneInput, version: string) =>
    apiRequest<void>(apiUrl(API_ROUTES.ZONE, { id }), { method: 'PATCH', body, version }),
  createSeatType: (body: SeatTypeInput) =>
    apiRequest<void>(apiUrl(API_ROUTES.SEAT_TYPES), { method: 'POST', body }),
  updateSeatType: (id: string, body: SeatTypeInput, version: string) =>
    apiRequest<void>(apiUrl(API_ROUTES.SEAT_TYPE, { id }), { method: 'PATCH', body, version }),
  pause: (id: string, body: PauseSeatInput) =>
    apiRequest<void>(apiUrl(API_ROUTES.SEAT_PAUSE, { id }), { method: 'POST', body }),
  resume: (id: string) => apiRequest<void>(apiUrl(API_ROUTES.SEAT_RESUME, { id }), { method: 'POST' }),
};
