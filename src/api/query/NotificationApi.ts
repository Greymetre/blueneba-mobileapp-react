import axiosClient from '../AxiosClient';
import {API_ENDPOINT} from '../ApiUrls';

export type AppNotification = {
  id: number;
  type: string;
  data: string;
  image: string | null;
  read: boolean;
  model: string;
  model_id: number | null;
  from_date?: string | null;
  to_date?: string | null;
  delivery_status: string;
  sent_at: string | null;
  created_at: string;
};

export type NotificationPage = {
  data: AppNotification[];
  current_page: number;
  last_page: number;
  total: number;
};

type BackendLeadNotification = {
  id: number;
  model_id?: number | string | null;
  title?: string | null;
  body?: string | null;
  model?: string | null;
  read?: boolean | number | string | null;
  created_at?: string | null;
};

const normalizeLeadNotification = (item: BackendLeadNotification): AppNotification => ({
  id: Number(item.id),
  type: item.title || 'FieldKonnect',
  data: item.body || '',
  image: null,
  read: item.read === true || item.read === 1 || item.read === '1',
  model: item.model || 'lead',
  model_id: item.model_id === null || item.model_id === undefined
    ? null
    : Number(item.model_id),
  delivery_status: 'sent',
  sent_at: null,
  created_at: item.created_at || new Date().toISOString(),
});

export const getNotifications = async (page = 1, pageSize = 30, read?: boolean): Promise<NotificationPage> => {
  const response = await axiosClient.get(API_ENDPOINT.GET_LEAD_NOTIFICATIONS, {
    params: {page, pageSize, ...(typeof read === 'boolean' ? {read: read ? 1 : 0} : {})},
  });
  const payload = response.data?.data;
  const rows: BackendLeadNotification[] = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data) ? payload.data : [];
  const notifications = rows.map(normalizeLeadNotification);
  return {
    data: notifications,
    current_page: Number(payload?.current_page ?? page),
    last_page: Number(payload?.last_page ?? page),
    total: Number(payload?.total ?? notifications.length),
  };
};

export const getNews = async (
  page = 1,
  pageSize = 30,
  options: {read?: boolean; media?: boolean; search?: string} = {},
): Promise<NotificationPage> => {
  const response = await axiosClient.get(API_ENDPOINT.GET_NOTIFICATIONS, {
    params: {
      page,
      pageSize,
      model: 'general_notification',
      ...(typeof options.read === 'boolean' ? {read: options.read ? 1 : 0} : {}),
      ...(options.media ? {media: 1} : {}),
      ...(options.search?.trim() ? {search: options.search.trim()} : {}),
    },
  });
  const payload = response.data?.data;
  return {
    data: payload?.data ?? [],
    current_page: payload?.current_page ?? page,
    last_page: payload?.last_page ?? page,
    total: payload?.total ?? 0,
  };
};

export const markLeadNotificationRead = async (notification: AppNotification) => {
  await axiosClient.post(API_ENDPOINT.READ_LEAD_NOTIFICATION, {id: notification.id});
};

export const markNotificationRead = (id: number) =>
  axiosClient.post(API_ENDPOINT.READ_NOTIFICATION, {id});
