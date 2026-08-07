import { useMutation } from "@tanstack/react-query";
import axiosClient from "../AxiosClient";
import { API_ENDPOINT } from "../ApiUrls";

export type TourPlanListItem = {
  id: number | string;
  userId?: number | string;
  date: string;
  district: string;
  town: string;
  objectives: string;
  status: string;
  statusCode: number;
  remark: string;
  raw: any;
};

const firstText = (...values: any[]): string => {
  const value = values.find(item =>
    item !== undefined && item !== null && String(item).trim() !== '',
  );
  return value === undefined ? '' : String(value).trim();
};

const relationName = (value: any, ...keys: string[]): string => {
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  return firstText(...keys.map(key => value?.[key]));
};

const normalizeStatus = (value: any) => {
  const normalized = String(value ?? '').trim().toLowerCase();
  const statusCode = normalized === '1' || normalized === 'approved' || normalized === 'approve'
    ? 1
    : normalized === '2' || normalized === 'rejected' || normalized === 'reject'
      ? 2
      : 0;

  return {
    statusCode,
    status: statusCode === 1 ? 'Approved' : statusCode === 2 ? 'Rejected' : 'Pending',
  };
};

const normalizeObjectives = (item: any): string => {
  const value = item?.objectives ?? item?.objective ?? item?.tour_objective ?? item?.purpose;
  if (!Array.isArray(value)) return firstText(value);

  return value
    .map(objective => relationName(objective, 'name', 'label', 'objective', 'title'))
    .filter(Boolean)
    .join(', ');
};

export const normalizeTourPlanItem = (item: any, index = 0): TourPlanListItem => {
  const status = normalizeStatus(item?.status ?? item?.status_id ?? item?.approval_status);
  const district = relationName(item?.district, 'district_name', 'name', 'label');
  const town = relationName(item?.town ?? item?.city, 'town_name', 'city_name', 'name', 'label');

  return {
    id: item?.id ?? item?.tour_id ?? item?.tour_plan_id ?? `tour-plan-${index}`,
    userId: item?.user_id ?? item?.userid ?? item?.user?.id,
    date: firstText(item?.date, item?.tour_date, item?.plan_date, item?.visit_date),
    district: firstText(item?.district_name, district),
    town: firstText(item?.town_name, item?.city_name, town),
    objectives: normalizeObjectives(item),
    ...status,
    remark: firstText(item?.remark, item?.remarks, item?.rejection_remark, item?.reject_remark),
    raw: item,
  };
};

export const normalizeTourPlanResponse = (payload: any) => {
  const body = payload?.data ?? payload ?? {};
  const container = body?.data ?? body;
  const candidates = [
    container?.data,
    container?.tour_plans,
    container?.tourPlans,
    container?.plans,
    container?.items,
    container,
  ];
  const list = candidates.find(Array.isArray) || [];
  const successValue = body?.status ?? body?.success;
  const successful = successValue === undefined || successValue === true ||
    ['success', 'true', '1'].includes(String(successValue).toLowerCase());

  return {
    successful,
    items: list.map(normalizeTourPlanItem),
    hierarchyLevel: Number(
      body?.hierarchy_level ?? container?.hierarchy_level ?? body?.meta?.hierarchy_level ?? 0,
    ),
    message: firstText(body?.message, body?.error, container?.message),
  };
};


export const useMutateTourPlanApi = () => {
    return useMutation({
        mutationFn: () =>
            axiosClient.get(
                API_ENDPOINT.TOUR_PLAN_GET
            ),
    });
};

export const getTourObjectivesApi = () =>
  axiosClient.get(API_ENDPOINT.TOUR_OBJECTIVES);

export const normalizeTourObjectives = (payload: any) => {
  const list =
    payload?.data?.data?.objective_options ??
    payload?.data?.objective_options ??
    payload?.objective_options ??
    payload?.data?.data ??
    payload?.data?.objectives ??
    payload?.objectives ??
    payload?.data ??
    [];

  const seenLabels = new Set<string>();

  return (Array.isArray(list) ? list : []).reduce((options: any[], item: any) => {
    const rawLabel = typeof item === 'string'
      ? item
      : item?.label || item?.name || item?.objective || item?.title || item?.objective_name;
    const label = typeof rawLabel === 'string' ? rawLabel.trim() : '';
    const normalizedLabel = label.toLowerCase();

    if (!label || seenLabels.has(normalizedLabel)) return options;

    seenLabels.add(normalizedLabel);
    options.push({ label, value: label });
    return options;
  }, []);
};


export const useMutateTourPlanSelectApi = () => {
    return useMutation({
        mutationFn: (payload: any) =>
            axiosClient.get(
                API_ENDPOINT.TOUR_PLAN_GET + `?user_id=${payload}`
            ),
    });
};

// api/query/TourPlanApi.ts  (or wherever this hook lives)

export const useMutateTourPlanSelectUserApi = () => {
  return useMutation({
    mutationFn: (payload: { user_id: any; start_date?: string; end_date?: string }) => {
      let url = `${API_ENDPOINT.TOUR_GET_SHOW}?user_id=${payload.user_id}`;

      if (payload.start_date) {
        url += `&start_date=${payload.start_date}`;
      }
      if (payload.end_date) {
        url += `&end_date=${payload.end_date}`;
      }

      return axiosClient.get(url);
    },
  });
};


export const useMutateChangeTourStatusApi = () => {
  return useMutation({
    mutationFn: (payload: {
      tour_id: number;
      status: number;
      remark?: string;
    }) =>
      axiosClient.post(API_ENDPOINT.TOUR_PLAN_CHANGE_STATUS, payload),
  });
};
