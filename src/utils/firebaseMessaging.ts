import {PermissionsAndroid, Platform} from 'react-native';
import {
  AuthorizationStatus, getAPNSToken, getInitialNotification, getMessaging,
  getToken, onMessage, onNotificationOpenedApp, onTokenRefresh, registerDeviceForRemoteMessages,
  setBackgroundMessageHandler,
  requestPermission, type FirebaseMessagingTypes,
} from '@react-native-firebase/messaging';
import notifee, {AndroidImportance, AndroidStyle, EventType} from '@notifee/react-native';

const CHANNEL_ID = 'field-connect-notifications';
const APNS_TOKEN_ATTEMPTS = 10;
const APNS_TOKEN_RETRY_DELAY = 300;

const delay = (milliseconds: number) =>
  new Promise<void>(resolve => setTimeout(resolve, milliseconds));

const asRemoteImageUrl = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined;
  const candidate = value.trim();
  return /^https?:\/\//i.test(candidate) ? candidate : undefined;
};

const requestNotificationPermission = async () => {
  if (Platform.OS === 'android') {
    if (Platform.Version < 33) return true;
    return (await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS)) === PermissionsAndroid.RESULTS.GRANTED;
  }
  const status = await requestPermission(getMessaging());
  return status === AuthorizationStatus.AUTHORIZED || status === AuthorizationStatus.PROVISIONAL;
};

export const getFcmToken = async (): Promise<string | null> => {
  try {
    const messaging = getMessaging();
    if (Platform.OS === 'ios') {
      await registerDeviceForRemoteMessages(messaging);
    }
    const permissionGranted = await requestNotificationPermission();
    if (!permissionGranted) return null;
    if (Platform.OS === 'ios') {
      let apnsToken = await getAPNSToken(messaging);
      for (let attempt = 1; !apnsToken && attempt < APNS_TOKEN_ATTEMPTS; attempt += 1) {
        await delay(APNS_TOKEN_RETRY_DELAY);
        apnsToken = await getAPNSToken(messaging);
      }
      if (!apnsToken) {
        console.warn('Unable to retrieve FCM token: APNs registration did not return a token.');
        return null;
      }
    }
    return (await getToken(messaging)) || null;
  } catch (error) {
    console.warn('Unable to retrieve FCM token:', error);
    return null;
  }
};

const displayForegroundNotification = async (message: FirebaseMessagingTypes.RemoteMessage) => {
  const title = message.notification?.title || String(message.data?.title || 'FieldKonnect IndicSolar');
  const body = message.notification?.body || String(message.data?.body || 'You have a new notification.');
  // The current backend uses data.image for the notification model (for
  // example "lead" or "task"), not necessarily for a remote image URL.
  const image = asRemoteImageUrl(message.notification?.android?.imageUrl)
    || asRemoteImageUrl(message.data?.image);
  const channelId = await notifee.createChannel({id: CHANNEL_ID, name: 'FieldConnect Notifications', importance: AndroidImportance.HIGH});
  await notifee.displayNotification({
    title, body, data: message.data,
    android: {
      channelId,
      importance: AndroidImportance.HIGH,
      style: image
        ? {type: AndroidStyle.BIGPICTURE, picture: image}
        : {type: AndroidStyle.BIGTEXT, text: body},
      pressAction: {id: 'default'},
    },
    ios: image ? {attachments: [{url: image}]} : undefined,
  });
};

export const subscribeToForegroundNotifications = () =>
  onMessage(getMessaging(), message => displayForegroundNotification(message).catch(error => console.warn('Unable to display notification:', error)));

export const registerBackgroundNotificationHandler = () =>
  setBackgroundMessageHandler(getMessaging(), async message => {
    // Notification payloads are displayed by the OS. Data-only payloads need
    // an explicit local notification while the app is backgrounded or killed.
    if (!message.notification) await displayForegroundNotification(message);
  });

export const subscribeToFcmTokenRefresh = (onRefresh: (token: string) => void) =>
  onTokenRefresh(getMessaging(), onRefresh);

export const subscribeToNotificationPresses = (onPress: () => void) => {
  const messaging = getMessaging();
  const unsubscribeFirebase = onNotificationOpenedApp(messaging, onPress);
  const unsubscribeNotifee = notifee.onForegroundEvent(({type}) => {
    if (type === EventType.PRESS) onPress();
  });
  getInitialNotification(messaging).then(message => { if (message) onPress(); }).catch(() => undefined);
  notifee.getInitialNotification().then(message => { if (message) onPress(); }).catch(() => undefined);
  return () => { unsubscribeFirebase(); unsubscribeNotifee(); };
};
