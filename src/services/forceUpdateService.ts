import {Platform} from 'react-native';
import axiosClient from '../api/AxiosClient';
import {API_ENDPOINT} from '../api/ApiUrls';
import {APP_VERSION, compareVersions} from '../utils/appVersion';

type VersionPayload = {
  app_version?: string | number | null;
  android_version?: string | number | null;
  ios_version?: string | number | null;
};

export const getRequiredAppVersion = async (): Promise<string | null> => {
  const response = await axiosClient.get(API_ENDPOINT.GET_APP_VERSION, {timeout: 5000});
  const payload: VersionPayload = response.data?.data ?? {};
  const platformVersion = Platform.OS === 'ios'
    ? payload.ios_version
    : payload.android_version;
  const requiredVersion = platformVersion ?? payload.app_version;
  const normalized = String(requiredVersion ?? '').trim();
  return normalized || null;
};

export const isForceUpdateRequired = async (): Promise<boolean> => {
  const requiredVersion = await getRequiredAppVersion();
  return requiredVersion !== null && compareVersions(requiredVersion, APP_VERSION) > 0;
};
