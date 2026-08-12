import {Platform} from 'react-native';
import axiosClient from '../api/AxiosClient';
import {API_ENDPOINT} from '../api/ApiUrls';
import {APP_BUILD_NUMBER, APP_VERSION, compareVersions} from '../utils/appVersion';

type VersionPayload = {
  app_version?: string | number | null;
  android_version?: string | number | null;
  ios_version?: string | number | null;
  android_build?: string | number | null;
  ios_build?: string | number | null;
  android_force_update?: boolean | number | string | null;
  ios_force_update?: boolean | number | string | null;
  android_store_url?: string | null;
  ios_store_url?: string | null;
};

export type ForceUpdateInfo = {
  required: boolean;
  storeUrl: string | null;
  requiredVersion: string | null;
};

const asBoolean = (value: unknown, fallback = true) => {
  if (value === null || value === undefined || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  return ['1', 'true', 'yes'].includes(String(value).toLowerCase());
};

export const getForceUpdateInfo = async (): Promise<ForceUpdateInfo> => {
  const response = await axiosClient.get(API_ENDPOINT.GET_APP_VERSION, {timeout: 5000});
  const payload: VersionPayload = response.data?.data ?? {};
  const isIos = Platform.OS === 'ios';
  const version = (isIos ? payload.ios_version : payload.android_version) ?? payload.app_version;
  const build = isIos ? payload.ios_build : payload.android_build;
  const force = asBoolean(isIos ? payload.ios_force_update : payload.android_force_update);
  const storeUrl = String(isIos ? payload.ios_store_url ?? '' : payload.android_store_url ?? '').trim() || null;
  const requiredVersion = String(version ?? '').trim() || null;
  const versionBehind = requiredVersion !== null && compareVersions(requiredVersion, APP_VERSION) > 0;
  const requiredBuild = Number.parseInt(String(build ?? ''), 10);
  const installedBuild = Number.parseInt(APP_BUILD_NUMBER, 10);
  const buildBehind = Number.isFinite(requiredBuild) && Number.isFinite(installedBuild) && requiredBuild > installedBuild;

  return {required: force && (versionBehind || buildBehind), storeUrl, requiredVersion};
};

export const isForceUpdateRequired = async (): Promise<boolean> => {
  return (await getForceUpdateInfo()).required;
};
