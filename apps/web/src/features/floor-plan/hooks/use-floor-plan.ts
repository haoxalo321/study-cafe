import { useQuery } from '@tanstack/react-query';
import { floorPlanApi, floorPlanKeys } from '../api/floor-plan.api';

/** Sơ đồ quán, dùng ở mọi trang có sơ đồ. */
export const useFloorPlan = () => useQuery({ queryKey: floorPlanKeys.all, queryFn: floorPlanApi.get });
